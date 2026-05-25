/** OpenAI-compatible Chat Completions (DeepSeek). */

const DEFAULT_BASE = "https://api.deepseek.com/v1";

const DEFAULT_SYSTEM = `You are a coding assistant.
Be direct: prefer working code and minimal prose unless the user asks for explanation.
Use markdown code fences with a language tag when showing code.`;

export type StreamHandlers = {
  onTextDelta: (text: string) => void;
};

function chatCompletionsUrl(): string {
  const raw =
    typeof process !== "undefined" && process.env.DEEPSEEK_BASE_URL
      ? process.env.DEEPSEEK_BASE_URL
      : DEFAULT_BASE;
  const base = raw.replace(/\/$/, "");
  return `${base}/chat/completions`;
}

type ChatChunk = {
  error?: { message?: string };
  choices?: Array<{
    delta?: { content?: string | null; reasoning_content?: string | null };
  }>;
};

/** Stream chat completion; throws on HTTP or API error payload. */
export async function streamMessage(
  apiKey: string,
  model: string,
  userPrompt: string,
  handlers: StreamHandlers,
  systemPrompt: string = DEFAULT_SYSTEM,
): Promise<void> {
  const messages: { role: "system" | "user"; content: string }[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  const res = await fetch(chatCompletionsUrl(), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      max_tokens: 8192,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`DeepSeek HTTP ${res.status}: ${body}`);
  }

  const body = res.body;
  if (!body) throw new Error("Empty response body");

  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      let evt: ChatChunk;
      try {
        evt = JSON.parse(data) as ChatChunk;
      } catch {
        continue;
      }
      if (evt.error) {
        throw new Error(evt.error.message ?? JSON.stringify(evt.error));
      }
      const delta = evt.choices?.[0]?.delta;
      if (!delta) continue;
      const text =
        (typeof delta.content === "string" ? delta.content : "") ||
        (typeof delta.reasoning_content === "string"
          ? delta.reasoning_content
          : "");
      if (text) handlers.onTextDelta(text);
    }
  }

  const tail = buffer.trim();
  if (tail.startsWith("data:")) {
    const data = tail.slice(5).trim();
    if (data && data !== "[DONE]") {
      try {
        const evt = JSON.parse(data) as ChatChunk;
        if (evt.error) {
          throw new Error(evt.error.message ?? JSON.stringify(evt.error));
        }
        const delta = evt.choices?.[0]?.delta;
        if (delta) {
          const text =
            (typeof delta.content === "string" ? delta.content : "") ||
            (typeof delta.reasoning_content === "string"
              ? delta.reasoning_content
              : "");
          if (text) handlers.onTextDelta(text);
        }
      } catch (e) {
        if (e instanceof SyntaxError) return;
        throw e;
      }
    }
  }
}
