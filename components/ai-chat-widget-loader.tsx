"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/lib/types";

const AIChatWidget = dynamic(
  () => import("@/components/ai-chat-widget").then((module) => module.AIChatWidget),
  { ssr: false, loading: () => null },
);

interface AIChatWidgetLoaderProps {
  locale: Locale;
}

export function AIChatWidgetLoader({ locale }: AIChatWidgetLoaderProps) {
  return <AIChatWidget key={locale} locale={locale} />;
}
