import { createServer } from "http";

const API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = process.env.TTS_MODEL ?? "openai/gpt-4o-mini-tts";

const server = createServer(async (req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (req.method === "POST" && req.url === "/v1/audio/speech") {
    console.log(`[tts-proxy] TTS request received`);
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString());
    body.model ??= MODEL;

    const upstream = await fetch("https://openrouter.ai/api/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const contentType = upstream.headers.get("content-type") ?? "audio/mpeg";
    res.writeHead(upstream.status, { "Content-Type": contentType });
    const reader = upstream.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }
    res.end();
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(8080, () => console.log("TTS proxy listening on :8080"));
