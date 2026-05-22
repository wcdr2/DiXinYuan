"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  config as maplibreConfig,
  Map,
  ScaleControl,
  NavigationControl,
  type IControl,
  type LngLatLike,
  type MapLibreMap,
} from "maplibre-gl";
import type { Locale } from "@/lib/types";

type TopicOneMapMode = "vector" | "terrain";

declare global {
  interface Window {
    __topicOneMap?: MapLibreMap;
  }
}

interface TopicOneMapProps {
  locale: Locale;
}

interface TopicOneMapConfig {
  label: string;
  shortLabel: string;
  styleUrl: string;
  pitch: number;
  bearing: number;
  terrainSource: string | null;
  minZoom: number;
  maxZoom: number;
  pixelRatio: number;
}

interface CameraSnapshot {
  center: LngLatLike;
  zoom: number;
  bearing: number;
  pitch: number;
}

const defaultCenter: LngLatLike = [113.5, 23.4];
const defaultZoom = 10;
const terrainExaggeration = 1;

const mapModes: Record<TopicOneMapMode, Omit<TopicOneMapConfig, "label" | "shortLabel">> = {
  vector: {
    styleUrl: "https://livablecitylab.hkust-gz.edu.cn/styles/OSM%20OpenMapTiles/style.json",
    pitch: 0,
    bearing: 0,
    terrainSource: null,
    minZoom: 1,
    maxZoom: 18,
    pixelRatio: Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, 1.5),
  },
  terrain: {
    styleUrl: "https://livablecitylab.hkust-gz.edu.cn/styles/demrender/style.json",
    pitch: 45,
    bearing: -17.6,
    terrainSource: "terrain0505",
    minZoom: 1,
    maxZoom: 16,
    pixelRatio: Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, 1.35),
  },
};

maplibreConfig.MAX_PARALLEL_IMAGE_REQUESTS = 12;
maplibreConfig.MAX_PARALLEL_IMAGE_REQUESTS_PER_FRAME = 8;

const copy = {
  zh: {
    title: "课题一",
    subtitle: "2D 矢量图 / 3D 地形图",
    vector: "2D 矢量图",
    vectorShort: "2D",
    terrain: "3D 地形图",
    terrainShort: "3D",
    loading: "地图加载中...",
    switching: "地图切换中...",
    ready: "地图已就绪",
    retry: "重试加载",
    errorTitle: "地图加载失败",
    errorBody: "请检查网络连接或远程 style.json、瓦片、字体与 sprite 服务是否可访问。",
  },
  en: {
    title: "Topic One",
    subtitle: "2D vector map / 3D terrain map",
    vector: "2D Vector",
    vectorShort: "2D",
    terrain: "3D Terrain",
    terrainShort: "3D",
    loading: "Loading map...",
    switching: "Switching map...",
    ready: "Map ready",
    retry: "Retry",
    errorTitle: "Map failed to load",
    errorBody: "Check the network connection and whether the remote style, tiles, glyphs, and sprites are reachable.",
  },
} as const;

function getModeConfig(locale: Locale, mode: TopicOneMapMode): TopicOneMapConfig {
  return {
    ...mapModes[mode],
    label: mode === "vector" ? copy[locale].vector : copy[locale].terrain,
    shortLabel: mode === "vector" ? copy[locale].vectorShort : copy[locale].terrainShort,
  };
}

function getCameraSnapshot(map: MapLibreMap): CameraSnapshot {
  return {
    center: map.getCenter(),
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
  };
}

function clampZoom(zoom: number, mode: TopicOneMapMode) {
  const config = mapModes[mode];
  return Math.max(config.minZoom, Math.min(config.maxZoom, zoom));
}

function applyModePerformance(map: MapLibreMap, mode: TopicOneMapMode) {
  const config = mapModes[mode];
  map.setMinZoom(config.minZoom);
  map.setMaxZoom(config.maxZoom);
  map.setPixelRatio(config.pixelRatio);
}

function applyModeTerrain(map: MapLibreMap, mode: TopicOneMapMode) {
  const config = mapModes[mode];
  if (mode === "vector") {
    map.setTerrain(null);
    return;
  }

  if (!config.terrainSource || !map.getSource(config.terrainSource)) {
    return;
  }

  try {
    map.setTerrain({ source: config.terrainSource, exaggeration: terrainExaggeration });
  } catch {
    // The remote style can emit render/styledata before terrain metadata is usable.
  }
}

function applyModeView(map: MapLibreMap, mode: TopicOneMapMode, snapshot?: CameraSnapshot) {
  const config = mapModes[mode];
  const center = mode === "terrain" ? defaultCenter : snapshot?.center ?? map.getCenter();
  const zoom = clampZoom(mode === "terrain" ? defaultZoom : snapshot?.zoom ?? map.getZoom(), mode);

  applyModePerformance(map, mode);
  applyModeTerrain(map, mode);

  map.easeTo({
    center,
    zoom,
    bearing: mode === "vector" ? 0 : config.bearing,
    pitch: config.pitch,
    duration: 520,
    essential: true,
  });
}

function restoreModeView(map: MapLibreMap, mode: TopicOneMapMode) {
  const config = mapModes[mode];
  applyModePerformance(map, mode);
  applyModeTerrain(map, mode);

  map.easeTo({
    center: map.getCenter(),
    zoom: clampZoom(map.getZoom(), mode),
    bearing: config.bearing,
    pitch: config.pitch,
    duration: 520,
    essential: true,
  });
}

function createTopicOneMapControls(getMode: () => TopicOneMapMode, getResetLabel: () => string): IControl {
  return {
    onAdd(currentMap) {
      const container = document.createElement("div");
      container.className = "maplibregl-ctrl maplibregl-ctrl-group topic-one-map-controls topic-one-map-controls--view";

      const resetButton = document.createElement("button");
      resetButton.type = "button";
      resetButton.className = "topic-one-map-controls__button topic-one-view-control__button";
      resetButton.title = getResetLabel();
      resetButton.setAttribute("aria-label", getResetLabel());

      const icon = document.createElement("span");
      icon.className = "topic-one-view-control__icon";
      icon.setAttribute("aria-hidden", "true");
      resetButton.appendChild(icon);
      resetButton.addEventListener("click", () => restoreModeView(currentMap, getMode()));

      container.appendChild(resetButton);
      return container;
    },
    onRemove() {
      return undefined;
    },
  };
}

function isNonBlockingMapImageError(error: Error | undefined) {
  const message = error?.message ?? "";
  return /could not load image|supported image type|image type|svgs are not supported|sprite/i.test(message);
}

function applyWheelZoomFallback(map: MapLibreMap, modeRef: React.RefObject<TopicOneMapMode>) {
  const canvas = map.getCanvas();
  let frame = 0;
  let accumulatedDelta = 0;

  const handleWheel = (event: WheelEvent) => {
    if (modeRef.current !== "terrain") {
      return;
    }
    if (event.defaultPrevented) {
      return;
    }

    event.preventDefault();
    accumulatedDelta += event.deltaY;

    if (frame) {
      return;
    }

    frame = window.requestAnimationFrame(() => {
      const delta = accumulatedDelta;
      accumulatedDelta = 0;
      frame = 0;
      const zoomDelta = Math.max(-0.55, Math.min(0.55, -delta / 900));
      if (Math.abs(zoomDelta) < 0.01) {
        return;
      }
      map.zoomTo(clampZoom(map.getZoom() + zoomDelta, "terrain"), {
        duration: 120,
        easing: (value) => value,
      });
    });
  };

  canvas.addEventListener("wheel", handleWheel, { passive: false });

  return () => {
    if (frame) {
      window.cancelAnimationFrame(frame);
    }
    canvas.removeEventListener("wheel", handleWheel);
  };
}

function markMapReady(
  map: MapLibreMap,
  styleReadyRef: React.MutableRefObject<boolean>,
  pendingModeRef: React.MutableRefObject<TopicOneMapMode>,
  cameraSnapshotRef: React.MutableRefObject<CameraSnapshot | null>,
  setStatus: (status: "loading" | "switching" | "ready" | "error") => void,
  setErrorMessage: (message: string) => void,
) {
  if (styleReadyRef.current) {
    return;
  }

  // Remote sprites/images can remain pending after the map is already interactive.
  // Treat the first usable MapLibre lifecycle event as ready instead of waiting
  // for map.isStyleLoaded().
  styleReadyRef.current = true;
  applyModeView(map, pendingModeRef.current, cameraSnapshotRef.current ?? undefined);
  setStatus("ready");
  setErrorMessage("");
}

export function TopicOneMap({ locale }: TopicOneMapProps) {
  const labels = copy[locale];
  const [mode, setMode] = useState<TopicOneMapMode>("vector");
  const [status, setStatus] = useState<"loading" | "switching" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [retryNonce, setRetryNonce] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const pendingModeRef = useRef<TopicOneMapMode>("vector");
  const modeRef = useRef<TopicOneMapMode>("vector");
  const cameraSnapshotRef = useRef<CameraSnapshot | null>(null);
  const styleReadyRef = useRef(false);
  const resetViewLabel = locale === "zh" ? "\u6062\u590d\u89c6\u89d2" : "Reset view";
  const resetViewLabelRef = useRef(resetViewLabel);

  useEffect(() => {
    resetViewLabelRef.current = resetViewLabel;
  }, [resetViewLabel]);

  const configs = useMemo(
    () =>
      (Object.keys(mapModes) as TopicOneMapMode[]).map((value) => ({
        key: value,
        ...getModeConfig(locale, value),
      })),
    [locale],
  );

  const activateMode = useCallback((nextMode: TopicOneMapMode, force = false) => {
    const map = mapRef.current;
    if (!map || (!force && modeRef.current === nextMode)) {
      return;
    }

    cameraSnapshotRef.current = getCameraSnapshot(map);
    pendingModeRef.current = nextMode;
    modeRef.current = nextMode;
    styleReadyRef.current = false;
    setMode(nextMode);
    setStatus("switching");
    setErrorMessage("");
    map.setStyle(mapModes[nextMode].styleUrl, { diff: false });
  }, []);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    let disposed = false;
    const initialMode = modeRef.current;
    const initialConfig = mapModes[initialMode];
    pendingModeRef.current = initialMode;
    styleReadyRef.current = false;

    const map = new Map({
      container: containerRef.current,
      style: initialConfig.styleUrl,
      center: defaultCenter,
      zoom: defaultZoom,
      pitch: initialConfig.pitch,
      bearing: initialConfig.bearing,
      maxPitch: 75,
      attributionControl: { compact: true },
      renderWorldCopies: false,
      refreshExpiredTiles: false,
      fadeDuration: 0,
      maxTileCacheZoomLevels: 4,
      cancelPendingTileRequestsWhileZooming: false,
      pixelRatio: initialConfig.pixelRatio,
      scrollZoom: true,
      dragPan: true,
      dragRotate: true,
      pitchWithRotate: true,
      doubleClickZoom: true,
      touchZoomRotate: true,
      touchPitch: true,
      keyboard: true,
      cooperativeGestures: false,
      locale: {
        "NavigationControl.ZoomIn": locale === "zh" ? "放大" : "Zoom in",
        "NavigationControl.ZoomOut": locale === "zh" ? "缩小" : "Zoom out",
        "NavigationControl.ResetBearing": locale === "zh" ? "重置方位" : "Reset bearing",
      },
    });

    mapRef.current = map;
    window.__topicOneMap = map;
    applyModePerformance(map, initialMode);
    map.scrollZoom.enable();
    map.dragPan.enable();
    map.dragRotate.enable();
    map.touchZoomRotate.enable();
    map.touchZoomRotate.enableRotation();
    map.doubleClickZoom.enable();
    map.keyboard.enable();
    map.resize();
    map.addControl(new NavigationControl({ visualizePitch: true }), "bottom-right");
    map.addControl(createTopicOneMapControls(() => modeRef.current, () => resetViewLabelRef.current), "bottom-right");
    map.addControl(new ScaleControl({ unit: "metric" }), "bottom-left");

    const handleLoad = () => {
      if (disposed) {
        return;
      }
      applyModeTerrain(map, pendingModeRef.current);
      markMapReady(map, styleReadyRef, pendingModeRef, cameraSnapshotRef, setStatus, setErrorMessage);
    };

    const handleStyleData = () => {
      if (disposed) {
        return;
      }
      applyModeTerrain(map, pendingModeRef.current);
      markMapReady(map, styleReadyRef, pendingModeRef, cameraSnapshotRef, setStatus, setErrorMessage);
    };

    const handleRender = () => {
      if (disposed) {
        return;
      }
      markMapReady(map, styleReadyRef, pendingModeRef, cameraSnapshotRef, setStatus, setErrorMessage);
    };

    const handleError = (event: { error?: Error }) => {
      if (disposed) {
        return;
      }
      if (isNonBlockingMapImageError(event.error)) {
        return;
      }
      if (styleReadyRef.current) {
        return;
      }
      setStatus("error");
      setErrorMessage(event.error?.message ?? labels.errorBody);
    };

    map.on("load", handleLoad);
    map.on("styledata", handleStyleData);
    map.on("render", handleRender);
    map.on("error", handleError);
    const removeWheelZoomFallback = applyWheelZoomFallback(map, modeRef);

    return () => {
      disposed = true;
      map.off("load", handleLoad);
      map.off("styledata", handleStyleData);
      map.off("render", handleRender);
      map.off("error", handleError);
      removeWheelZoomFallback();
      map.remove();
      if (window.__topicOneMap === map) {
        delete window.__topicOneMap;
      }
      mapRef.current = null;
    };
  }, [labels.errorBody, locale, retryNonce]);

  return (
    <section className="topic-one-page" aria-label={labels.title}>
      <div ref={containerRef} className="topic-one-map" />

      <div className="topic-one-panel" aria-live="polite">
        <div className="topic-one-panel__heading">
          <p>{labels.title}</p>
          <strong>{labels.subtitle}</strong>
        </div>
        <div className="topic-one-switcher" role="group" aria-label={labels.subtitle}>
          {configs.map((item) => (
            <button
              key={item.key}
              type="button"
              className={mode === item.key ? "topic-one-switcher__button is-active" : "topic-one-switcher__button"}
              aria-pressed={mode === item.key}
              onClick={() => activateMode(item.key)}
            >
              <span>{item.shortLabel}</span>
              {item.label}
            </button>
          ))}
        </div>
        {status !== "ready" ? (
          <span className={`topic-one-status topic-one-status--${status}`}>
            {status === "error" ? labels.errorTitle : status === "switching" ? labels.switching : labels.loading}
          </span>
        ) : null}
      </div>

      {status === "error" ? (
        <div className="topic-one-error" role="alert">
          <strong>{labels.errorTitle}</strong>
          <p>{errorMessage || labels.errorBody}</p>
          <button
            type="button"
            className="topic-one-error__button"
            onClick={() => {
              setStatus("loading");
              setErrorMessage("");
              setRetryNonce((value) => value + 1);
            }}
          >
            {labels.retry}
          </button>
        </div>
      ) : null}
    </section>
  );
}
