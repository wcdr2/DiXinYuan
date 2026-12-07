import "server-only";

type LLMRole = "system" | "user" | "assistant";

export interface DeepSeekMessage {
  role: LLMRole;
  content: string;
}

interface DeepSeekChatOptions {
  messages: DeepSeekMessage[];
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
  onText?: (text: string) => void;
}

export class DeepSeekError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "DeepSeekError";
    this.status = status;
  }
}

function getDeepSeekConfig() {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim() ?? "";
  const baseUrl = process.env.DEEPSEEK_BASE_URL?.trim() || "https://api.deepseek.com";
  const model = process.env.DEEPSEEK_MODEL?.trim() || "deepseek-v4-pro";

  return {
    apiKey,
    baseUrl: baseUrl.replace(/\/+$/, ""),
    model,
  };
}

function extractTextContent(content: unknown): string {
  if (typeof content === "string") {
    return content.trim();
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item === "object" && "text" in item) {
          const value = item.text;
          return typeof value === "string" ? value : "";
        }

        return "";
      })
      .join("\n")
      .trim();
  }

  return "";
}

export function hasDeepSeekConfig() {
  return Boolean(process.env.DEEPSEEK_API_KEY?.trim());
}

export async function requestDeepSeekChat({
  messages,
  temperature = 0.25,
  maxTokens = 900,
  signal,
  onText,
}: DeepSeekChatOptions) {
  const { apiKey, baseUrl, model } = getDeepSeekConfig();

  if (!apiKey) {
    throw new DeepSeekError("Missing DeepSeek API key.", 503);
  }

  const endpoint = new URL("chat/completions", `${baseUrl}/`);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: Boolean(onText),
    }),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(45000)]) : AbortSignal.timeout(30000),
  });

  if (response.ok && onText && response.body) {
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "", reply = "", finished = false;
    const consume = (line: string) => {
      if (!line.startsWith("data:")) return;
      const data = line.slice(5).trim();
      if (data === "[DONE]") { finished = true; return; }
      if (!data) return;
      const part = JSON.parse(data);
      if (part.error) throw new DeepSeekError("Incomplete model response.", 502);
      const chunk = part.choices?.[0]?.delta?.content;
      if (typeof chunk === "string" && chunk) { reply += chunk; onText(chunk); }
      if (part.choices?.[0]?.finish_reason === "stop") finished = true;
    };
    try {
      while (!finished) {
        const {value, done} = await reader.read();
        if (done) { consume(buffer); break; }
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop()!;
        lines.forEach(consume);
      }
    } finally { await reader.cancel().catch(() => undefined); }
    if (!finished || !reply.trim()) throw new DeepSeekError("Incomplete model response.", 502);
    return reply.trim();
  }
  const payload = (await response.json().catch(() => null)) as
    | {
        error?: { message?: string };
        choices?: Array<{
          message?: {
            content?: unknown;
          };
        }>;
      }
    | null;

  if (!response.ok) {
    throw new DeepSeekError(
      payload?.error?.message?.trim() || `DeepSeek request failed with status ${response.status}.`,
      response.status,
    );
  }

  const reply = extractTextContent(payload?.choices?.[0]?.message?.content);
  if (!reply) {
    throw new DeepSeekError("DeepSeek returned an empty response.", 502);
  }

  return reply;
}
