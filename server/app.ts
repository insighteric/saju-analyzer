// API 라우트만 담은 Express 앱. 내 컴퓨터(server/index.ts)와 Vercel(api/index.ts)이 함께 쓴다.
import express from "express";
import crypto from "crypto";
import Anthropic from "@anthropic-ai/sdk";
import { computeManse } from "./manse.js";
import { interpret, MODEL } from "./claude.js";
import { loadShare, saveShare } from "./shares.js";
import type { AnalyzeEvent, DestinyFormInputs, DestinyReport } from "../src/types";

const app = express();
app.use(express.json({ limit: "4mb" })); // Vercel 함수 요청 한도(4.5MB) 안쪽

const ACCESS_CODE = process.env.ACCESS_CODE?.trim() || "";

function codeMatches(given: unknown): boolean {
  if (!ACCESS_CODE) return true;
  if (typeof given !== "string") return false;
  const a = crypto.createHash("sha256").update(given.trim()).digest();
  const b = crypto.createHash("sha256").update(ACCESS_CODE).digest();
  return crypto.timingSafeEqual(a, b);
}

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    model: MODEL,
    hasKey: Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
    accessCodeRequired: Boolean(ACCESS_CODE),
  });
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
  res.setHeader("Cache-Control", "no-cache, no-transform");
  const send = (ev: AnalyzeEvent) => res.write(JSON.stringify(ev) + "\n");

  try {
    if (!codeMatches(req.get("x-access-code"))) {
      send({ type: "error", error: "접근 코드가 맞지 않습니다." });
      return res.end();
    }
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
    if (e instanceof Anthropic.AuthenticationError) msg = "Anthropic API 키가 없거나 올바르지 않습니다. ANTHROPIC_API_KEY 설정을 확인하세요.";
    else if (e instanceof Anthropic.RateLimitError) msg = "요청이 많아 잠시 막혔습니다. 1분 뒤 다시 시도해 주세요.";
    else if (e instanceof Anthropic.APIConnectionError) msg = "Anthropic 서버에 연결하지 못했습니다. 인터넷 연결을 확인하세요.";
    else if (e instanceof Anthropic.APIError) msg = `Claude API 오류(${e.status}): ${e.message}`;
    send({ type: "error", error: msg });
  }
  res.end();
});

// ── 공유 링크 ──────────────────────────────────────
const SHARE_ID = /^[a-f0-9]{16}$/;

app.post("/api/destiny/share", async (req, res) => {
  try {
    const report = req.body as DestinyReport;
    if (!report?.manse || !report?.saju) return res.status(400).json({ error: "유효하지 않은 분석 데이터입니다." });
    const shareId = crypto.randomBytes(8).toString("hex");
    await saveShare(shareId, JSON.stringify(report));
    res.json({ shareId });
  } catch (e: any) {
    console.error("share save error:", e);
    res.status(500).json({ error: "공유 링크를 저장하지 못했습니다." });
  }
});

app.get("/api/destiny/share/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const json = SHARE_ID.test(id) ? await loadShare(id) : null;
    if (!json) return res.status(404).json({ error: "공유 링크를 찾을 수 없거나 만료되었습니다." });
    res.type("json").send(json);
  } catch (e: any) {
    console.error("share load error:", e);
    res.status(500).json({ error: "공유 감정서를 불러오지 못했습니다." });
  }
});

export default app;
