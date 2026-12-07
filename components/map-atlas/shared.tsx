import type { CSSProperties } from "react";
import { cityPhoto } from "@/lib/map-atlas";

const paths = {
  layers: "M3 7l9-5 9 5-9 5z M3 12l9 5 9-5 M3 17l9 5 9-5",
  flame: "M12 2c1 5-3 6-3 10-2-1-2-3-2-3-3 4-3 8 0 11a7 7 0 0 0 11-1c3-5 0-8-3-11 0-4 1-7-1-11z",
  building: "M3 21h18 M5 21V3h9v18 M14 9h5v12 M8 7h3 M8 11h3 M8 15h3 M16 13h1 M16 17h1",
  file: "M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h7",
  book: "M2 5c4-1 7 0 10 2 3-2 6-3 10-2v14c-4-1-7 0-10 2-3-2-6-3-10-2z M12 7v14",
  chart: "M3 20v-6h3v6z M10 20V9h3v11z M17 20V4h3v16z",
  search: "M15.5 15.5l6 6 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0z",
  tag: "M3 13l10-10h7v7L10 20z M16 7h.1",
};
export function AtlasIcon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="icon"><path d={paths[name]} /></svg>;
}
export const modeIcons = { all: "flame", enterprise: "building", technology: "layers", policy: "file" } as const;
export function photoStyle(id: string): CSSProperties {
  return { "--city-photo": `url("${cityPhoto(id)}")`, "--city-photo-wide": `url("${cityPhoto(id, true)}")` } as CSSProperties;
}
