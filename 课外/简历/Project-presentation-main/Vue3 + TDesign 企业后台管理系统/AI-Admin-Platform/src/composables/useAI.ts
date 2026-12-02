// src/composables/useAI.ts
import { ref } from "vue";
import { chatCompletion } from "@/api/ai";

export interface BatchDescItem {
  description: string;
  sellingPoints: string[];
  tags: string[];
}

export type AIErrorLevel =
  | "network" // 网络层失败（断网 / 超时 / 连接拒绝）
  | "http" // HTTP 4xx / 5xx
  | "parse" // 模型输出不是合法 JSON
  | "schema" // JSON 合法但结构不符
  | "unknown";

export interface AICallResult<T = unknown> {
  data: T | null;
  raw: string;
  mocked: boolean;
  errorLevel: AIErrorLevel | null;
  errorMessage: string | null;
}

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const MOCK_DELAY = 800;

export function useAI() {
  const loading = ref(false);
  const error = ref("");

  /** 纯文本调用：网络 / HTTP 失败会抛错，由调用方 catch */
  async function call(
    prompt: string,
    context: unknown,
    feature = "chat",
  ): Promise<string> {
    loading.value = true;
    error.value = "";
    try {
      if (USE_MOCK) {
        await sleep(MOCK_DELAY);
        return mockResponse(prompt, context);
      }
      // 只调 api 层，不碰 fetch / URL / header
      const res = await chatCompletion({ prompt, context, feature });
      return res.content;
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : "AI 调用失败";
      throw e;
    } finally {
      loading.value = false;
    }
  }

  /**
   * 结构化调用：四层降级 network → http → parse → schema。
   * 永不抛错，调用方看 errorLevel 决定 UI。
   */
  async function callJSON<T>(
    prompt: string,
    context: unknown,
    validate?: (data: unknown) => data is T,
    feature = "chat",
  ): Promise<AICallResult<T>> {
    loading.value = true;
    error.value = "";
    const result: AICallResult<T> = {
      data: null,
      raw: "",
      mocked: USE_MOCK,
      errorLevel: null,
      errorMessage: null,
    };

    try {
      result.raw = await call(prompt, context, feature);

      const parsed = extractJSON(result.raw);
      if (parsed === null) {
        result.errorLevel = "parse";
        result.errorMessage = "模型输出无法解析为 JSON";
        return result;
      }

      if (validate && !validate(parsed)) {
        result.errorLevel = "schema";
        result.errorMessage = "模型输出结构不符合约定 schema";
        return result;
      }

      result.data = parsed as T;
      return result;
    } catch (e: unknown) {
      const level = classifyError(e);
      result.errorLevel = level;
      result.errorMessage = e instanceof Error ? e.message : "AI 调用失败";
      error.value = result.errorMessage;
      return result;
    } finally {
      loading.value = false;
    }
  }

  /**
   * 流式调用：原生 fetch + SSE，逐段把 delta 交给 onDelta。
   * Axios 无法读取流，因此不走 request 封装。
   */
  async function callStream(
    prompt: string,
    context: unknown,
    onDelta: (text: string) => void,
    feature = "chat",
  ): Promise<string> {
    loading.value = true;
    error.value = "";
    try {
      if (USE_MOCK) {
        const full = mockResponse(prompt, context);
        for (let i = 0; i < full.length; i += 2) {
          const piece = full.slice(i, i + 2);
          onDelta(piece);
          await sleep(16);
        }
        return full;
      }
      return await readChatStream(prompt, context, onDelta, feature);
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : "AI 调用失败";
      throw e;
    } finally {
      loading.value = false;
    }
  }

  return { loading, error, call, callJSON, callStream };
}

async function readChatStream(
  prompt: string,
  context: unknown,
  onDelta: (text: string) => void,
  feature = "chat",
): Promise<string> {
  const token = localStorage.getItem("token");
  const base = import.meta.env.VITE_API_BASE_URL ?? "/api";
  const res = await fetch(`${base}/ai/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ prompt, context, feature }),
  });

  if (res.status === 401) {
    localStorage.removeItem("token");
    throw new Error("登录已过期");
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (!res.body) throw new Error("响应无可读流");

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let full = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const delta = parseSseLine(line);
        if (delta) {
          full += delta;
          onDelta(delta);
        }
      }
    }

    // 处理最后残留的 buffer
    buffer += decoder.decode();
    const delta = parseSseLine(buffer);
    if (delta) {
      full += delta;
      onDelta(delta);
    }
  } finally {
    // 无论正常结束还是 parseSseLine 抛错，都释放 reader
    reader.cancel().catch(() => {});
  }

  return full;
}

function parseSseLine(line: string): string {
  const trimmed = line.trim();
  if (!trimmed.startsWith("data:")) return "";
  const data = trimmed.slice(5).trim();
  if (!data || data === "[DONE]") return "";
  try {
    const json = JSON.parse(data) as {
      error?: string;
      choices?: { delta?: { content?: string } }[];
    };
    if (json.error) throw new Error(json.error);
    return json.choices?.[0]?.delta?.content ?? "";
  } catch (e) {
    if (e instanceof SyntaxError) return "";
    throw e;
  }
}

/* ----------------------------- 错误归类 ----------------------------- */

/**
 * 把 api 层（Axios）抛出的错误归类成降级层级。
 * Axios 错误约定：
 *  - err.code === 'ECONNABORTED' / 'ERR_NETWORK' → network
 *  - err.response 存在 → http（带 status）
 *  - 其他 → unknown
 */
function classifyError(e: unknown): AIErrorLevel {
  const err = e as { code?: string; response?: { status?: number } } | null;
  if (!err) return "unknown";
  if (err.code === "ECONNABORTED" || err.code === "ERR_NETWORK")
    return "network";
  if (err.response) return "http";
  return "unknown";
}

/* ----------------------------- 解析层 ----------------------------- */

/** 从大模型输出中提取 JSON，失败返回 null（parse 降级） */
export function extractJSON(raw: string): unknown | null {
  if (!raw || typeof raw !== "string") return null;

  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence?.[1]) text = fence[1].trim();

  const starts = [text.indexOf("{"), text.indexOf("[")].filter((i) => i >= 0);
  if (starts.length === 0) return null;
  const start = Math.min(...starts);

  const lastBrace = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  if (lastBrace < start) return null;

  const candidate = text.slice(start, lastBrace + 1);
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

/* ----------------------------- Schema 校验 ----------------------------- */

export function isBatchDescItemArray(data: unknown): data is BatchDescItem[] {
  if (!Array.isArray(data)) return false;
  return data.every((item) => {
    if (typeof item !== "object" || item === null) return false;
    const it = item as Record<string, unknown>;
    return (
      typeof it.description === "string" &&
      Array.isArray(it.sellingPoints) &&
      it.sellingPoints.every((s) => typeof s === "string") &&
      Array.isArray(it.tags) &&
      it.tags.every((s) => typeof s === "string")
    );
  });
}

/* ----------------------------- mock 层 ----------------------------- */

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function mockResponse(prompt: string, context: any): string {
  if (prompt.includes("归因")) {
    const q = context?.question || "该问题";
    return `针对「${q}」的分析：
1. 主要下降来自数码类目（-23%），其中 SKU-1234 退款率从 2% 升至 8%；
2. 女装类目基本持平，食品类目小幅上升；
3. 可能原因：数码类目某批次商品质量波动，叠加详情页描述与实物不符，导致退款集中。
建议优先排查 SKU-1234 的近期评价与退款原因分布。`;
  }

  if (prompt.includes("经营周报")) {
    return `【整体表现】
本周订单量 1017 单，环比上升 8.2%；销售额 6.6 万元，环比上升 6.5%。

【异常点】
周四（10-26）退款率从 2.0% 升至 2.8%，10-27 进一步升至 8.1%，明显异常。

【归因推测】
退款率异常主要来自数码类目，疑似某批次商品质量问题或描述不符，建议排查 SKU-1234。

【下周建议】
1. 对数码类目退款订单做抽样回访；
2. 优化商品详情页描述，减少预期偏差；
3. 关注女装类目转化率，适当增加投放。`;
  }

  if (prompt.includes("批量生成")) {
    const names: string[] = context?.names ?? [];
    const items: BatchDescItem[] = names.map((name) => ({
      description: `${name}，精选优质材料，做工细致，适合日常使用，到手即可体验。`,
      sellingPoints: [`${name}核心卖点一`, "高性价比", "售后无忧"],
      tags: [name.slice(0, 2), "热销", "新品"],
    }));
    return JSON.stringify(items);
  }

  return "（mock）AI 返回内容：" + prompt.slice(0, 50);
}
