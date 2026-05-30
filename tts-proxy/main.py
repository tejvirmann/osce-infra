import os
import httpx
from fastapi import FastAPI, Request, Response
from fastapi.responses import StreamingResponse

app = FastAPI()

OPENROUTER_API_KEY = os.environ["OPENROUTER_API_KEY"]
OPENROUTER_TTS_URL = "https://openrouter.ai/api/v1/audio/speech"
TTS_MODEL = os.environ.get("TTS_MODEL", "openai/gpt-4o-mini-tts")


@app.post("/v1/audio/speech")
async def tts_proxy(request: Request):
    body = await request.json()
    body.setdefault("model", TTS_MODEL)

    async def stream():
        async with httpx.AsyncClient(timeout=30) as client:
            async with client.stream(
                "POST",
                OPENROUTER_TTS_URL,
                json=body,
                headers={"Authorization": f"Bearer {OPENROUTER_API_KEY}"},
            ) as r:
                async for chunk in r.aiter_bytes():
                    yield chunk

    return StreamingResponse(stream(), media_type="audio/mpeg")


@app.get("/health")
def health():
    return {"ok": True}
