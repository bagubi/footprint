import { Router } from "express";
import OpenAI from "openai";

const router = Router();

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
  const { prompt, context } = req.body || {};
  const client = getClient();
  if (!client) {
    return res.status(500).json({ message: "未配置 DEEPSEEK_API_KEY" });
  }
  try {
    const completion = await client.chat.completions.create({
      model: "deepseek-chat",
      messages: buildMessages(prompt, context),
    });
    res.json({ content: completion.choices[0]?.message?.content ?? "" });
  } catch (err) {
    res.status(500).json({ message: err.message || "AI 调用失败" });
  }
});

router.post("/chat/stream", async (req, res) => {
  const { prompt, context } = req.body || {};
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
    res.end();
  } catch (err) {
    res.write(
      `data: ${JSON.stringify({ error: err.message || "AI 流式调用失败" })}\n\n`,
    );
    res.write("data: [DONE]\n\n");
    res.end();
  }
});

function makeDeltaChunk(content) {
  return {
    choices: [{ delta: { content }, index: 0 }],
  };
}

export default router;
