// src/api/ai.ts
import request from "@/utils/request";

export interface ChatPayload {
  prompt: string;
  context: unknown;
  feature?: string;
}

export interface ChatResponse {
  content: string;
}

export function chatCompletion(payload: ChatPayload): Promise<ChatResponse> {
  return request.post<ChatResponse>("/ai/chat", payload);
}
