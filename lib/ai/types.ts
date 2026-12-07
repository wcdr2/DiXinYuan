import type { Locale } from "@/lib/types";

export interface AIChatRequestMessage { role: "user" | "assistant"; content: string }
export interface AIChatRequestBody { locale: Locale; messages: AIChatRequestMessage[]; pathname: string; search: string }
export type Topic = "sources" | "local" | "logs" | "business" | "cities" | "city" | "graph" | "words" | "search" | "facts";
export interface ReferenceItem {
  id: string;
  type: "article" | "source" | "region" | "entity" | "topic" | "collection";
  label: string;
  detail: string;
  href: string;
  icon: number;
}
export interface AnswerMeta {
  topic: Topic;
  contextHitCount: number;
  asOf: string;
  dataset: string;
  revision?: string;
  resultsHref?: string;
}
export interface AIChatResponseBody {
  reply: string;
  references: ReferenceItem[];
  meta?: AnswerMeta;
  error?: string;
}
export type ChatEvent =
  | { type: "evidence"; references: ReferenceItem[]; meta: AnswerMeta }
  | { type: "text"; text: string }
  | { type: "done" }
  | { type: "error"; message: string };

export const questionLimit = 1000;
export const historyLimit = 9;
export const historyBudget = 9000;
export function boundedHistory(messages: AIChatRequestMessage[]) {
  const result: AIChatRequestMessage[] = [];
  let left = historyBudget;
  for (const m of messages.slice(-historyLimit).reverse()) {
    const content = m.content.trim().slice(0, m.role === "user" ? questionLimit : 2500);
    if (content.length > left) break;
    if (content) result.unshift({ role: m.role, content });
    left -= content.length;
  }
  if (result[0]?.role === "assistant") result.shift();
  return result;
}
