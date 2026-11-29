// 내 컴퓨터에서 실행: API + 화면(Vite)을 한 서버로 띄운다. Vercel에서는 api/index.ts가 쓰인다.
import "dotenv/config";
import express from "express";
import path from "path";
import app from "./app.js";

const PORT = Number(process.env.PORT) || 3100;

if (process.env.NODE_ENV !== "production") {
  const { createServer } = await import("vite");
  const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
  app.use(vite.middlewares);
} else {
  const dist = path.join(process.cwd(), "dist");
  app.use(express.static(dist));
  app.get("/{*splat}", (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.listen(PORT, () => {
  console.log(`통합 명리 운세 분석기: http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    console.warn("경고: ANTHROPIC_API_KEY가 없습니다. .env 파일에 넣어야 AI 분석이 동작합니다.");
  }
});
