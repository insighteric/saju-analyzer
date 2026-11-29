import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import Anthropic from "@anthropic-ai/sdk";
import { computeManse } from "./manse";
import { interpret, MODEL } from "./claude";
import type { AnalyzeEvent, DestinyFormInputs, DestinyReport } from "../src/types";

const app = express();
const PORT = Number(process.env.PORT) || 3100;
const isProd = process.env.NODE_ENV === "production";

app.use(express.json({ limit: "25mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", model: MODEL, hasKey: Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) });
});

// 만세력만 즉시 계산 (AI 호출 없음)
app.post("/api/manse", (req, res) => {
  try {
    res.json(computeManse(req.body));
  } catch (e: any) {
    res.status(400).json({ error: `만세력 계산 실패: ${e.message}` });
  }
});

// 종합 분석: NDJSON으로 진행 상황을 흘려보내고 마지막에 결과를 보낸다
app.post("/api/destiny/analyze", async (req, res) => {
  const form = req.body as DestinyFormInputs;
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  const send = (ev: AnalyzeEvent) => res.write(JSON.stringify(ev) + "\n");

  try {
    if (!form?.name || !form.year || !form.month || !form.day) {
      send({ type: "error", error: "이름과 생년월일은 꼭 입력해 주세요." });
      return res.end();
    }
    const manse = computeManse(form);
    send({ type: "manse", manse });

    const result = await interpret(form, manse, (chars) => send({ type: "progress", chars }));
    send({ type: "done", result, model: MODEL });
  } catch (e: any) {
    console.error("analyze error:", e);
    let msg = e?.message || "분석 중 오류가 발생했습니다.";
    if (e instanceof Anthropic.AuthenticationError) msg = "Anthropic API 키가 없거나 올바르지 않습니다. .env 파일의 ANTHROPIC_API_KEY를 확인하세요.";
    else if (e instanceof Anthropic.RateLimitError) msg = "요청이 많아 잠시 막혔습니다. 1분 뒤 다시 시도해 주세요.";
    else if (e instanceof Anthropic.APIConnectionError) msg = "Anthropic 서버에 연결하지 못했습니다. 인터넷 연결을 확인하세요.";
    else if (e instanceof Anthropic.APIError) msg = `Claude API 오류(${e.status}): ${e.message}`;
    send({ type: "error", error: msg });
  }
  res.end();
});

// ── 공유 링크 ──────────────────────────────────────
const SHARES_DIR = path.join(process.cwd(), "data", "shares");
fs.mkdirSync(SHARES_DIR, { recursive: true });
const SHARE_ID = /^[a-z0-9]{16}$/;

app.post("/api/destiny/share", (req, res) => {
  const report = req.body as DestinyReport;
  if (!report?.manse || !report?.saju) return res.status(400).json({ error: "유효하지 않은 분석 데이터입니다." });
  const shareId = crypto.randomBytes(8).toString("hex");
  fs.writeFileSync(path.join(SHARES_DIR, `${shareId}.json`), JSON.stringify(report), "utf-8");
  res.json({ shareId });
});

app.get("/api/destiny/share/:id", (req, res) => {
  const { id } = req.params;
  const file = path.join(SHARES_DIR, `${id}.json`);
  if (!SHARE_ID.test(id) || !fs.existsSync(file)) {
    return res.status(404).json({ error: "공유 링크를 찾을 수 없거나 만료되었습니다." });
  }
  res.type("json").send(fs.readFileSync(file, "utf-8"));
});

// ── 프론트엔드 ─────────────────────────────────────
if (!isProd) {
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
