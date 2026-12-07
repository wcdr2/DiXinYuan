"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Locale } from "@/lib/types";

export function AboutDialog({ title, kicker, locale, children, onClose }: {
  title: string; kicker: string; locale: Locale; children: ReactNode; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose();
      }}>
      <button type="button" className="dismiss" aria-label={locale === "zh" ? "关闭" : "Close"} onClick={onClose}>×</button>
      <div className="smallcap">{kicker}</div>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
