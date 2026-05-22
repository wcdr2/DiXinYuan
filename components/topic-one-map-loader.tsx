"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/lib/types";

const TopicOneMap = dynamic(
  () => import("@/components/topic-one-map").then((module) => module.TopicOneMap),
  {
    ssr: false,
    loading: () => <div className="topic-one-map topic-one-map--loading" aria-hidden="true" />,
  },
);

interface TopicOneMapLoaderProps {
  locale: Locale;
}

export function TopicOneMapLoader({ locale }: TopicOneMapLoaderProps) {
  return <TopicOneMap locale={locale} />;
}
