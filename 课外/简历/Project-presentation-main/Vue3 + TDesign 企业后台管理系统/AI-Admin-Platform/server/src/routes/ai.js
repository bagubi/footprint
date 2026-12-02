import { Router } from "express";
import OpenAI from "openai";
import db from "../db.js";

const router = Router();

function logAi({ userId, feature, prompt, status, durationMs }) {
  try {
    db.prepare(
      "INSERT INTO ai_log (user_id, feature, prompt_summary, status, duration_ms) VALUES (?, ?, ?, ?, ?)",
    ).run(userId, feature, (prompt || "").slice(0, 100), status, durationMs);
  } catch (e) {
    console.error("[ai_log] 写入失败", e);
  }
}

function getClient() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({
    apiKey,
    baseURL: "https://api.deepseek.com",
  });
}

function buildMessages(prompt, context) {
  const content =
    typeof context === "undefined"
      ? prompt
      : `${prompt}\n\n上下文：${JSON.stringify(context)}`;
  return [{ role: "user", content }];
}

router.post("/chat", async (req, res) => {
  const { prompt, context, feature = "chat" } = req.body || {};
  const client = getClient();
  if (!client) {
    return res.status(500).json({ message: "未配置 DEEPSEEK_API_KEY" });
  }

  const start = Date.now();
  try {
    const completion = await client.chat.completions.create({
      model: "deepseek-chat",
      messages: buildMessages(prompt, context),
    });
    logAi({
      userId: req.user.userId,
      feature,
      prompt,
      status: "success",
      durationMs: Date.now() - start,
    });
    res.json({ content: completion.choices[0]?.message?.content ?? "" });
  } catch (err) {
    logAi({
      userId: req.user.userId,
      feature,
      prompt,
      status: "error",
      durationMs: Date.now() - start,
    });
    res.status(500).json({ message: err.message || "AI 调用失败" });
  }
});

router.post("/chat/stream", async (req, res) => {
  const { prompt, context, feature = "chat" } = req.body || {};
  const start = Date.now();

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const client = getClient();
  try {
    if (!client) {
      const text = "后端未配置 DEEPSEEK_API_KEY，无法调用 DeepSeek。";
      res.write(`data: ${JSON.stringify(makeDeltaChunk(text))}\n\n`);
      res.write("data: [DONE]\n\n");
      logAi({
        userId: req.user.userId,
        feature,
        prompt,
        status: "error",
        durationMs: Date.now() - start,
      });
      return res.end();
    }

    const stream = await client.chat.completions.create({
      model: "deepseek-chat",
      messages: buildMessages(prompt, context),
      stream: true,
    });

    for await (const chunk of stream) {
      res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    }
    res.write("data: [DONE]\n\n");
    logAi({
      userId: req.user.userId,
      feature,
      prompt,
      status: "success",
      durationMs: Date.now() - start,
    });
    res.end();
  } catch (err) {
    res.write(
      `data: ${JSON.stringify({ error: err.message || "AI 流式调用失败" })}\n\n`,
    );
    res.write("data: [DONE]\n\n");
    logAi({
      userId: req.user.userId,
      feature,
      prompt,
      status: "error",
      durationMs: Date.now() - start,
    });
    res.end();
  }
});

function makeDeltaChunk(content) {
  return {
    choices: [{ delta: { content }, index: 0 }],
  };
}

export default router;
