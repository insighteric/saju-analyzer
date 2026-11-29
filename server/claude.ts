// Claude 한 번 호출로 손금·관상 사진 판독과 사주 종합 통변을 함께 한다.
// (원본은 ChatGPT → Gemini → 구형 Claude를 차례로 시도하던 구조였다.)
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { DestinyFormInputs, Interpretation, ManseResult } from "../src/types";
import { manseToPrompt } from "./manse.js";

export const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

// 달러 기준 100만 토큰당 단가 (입력, 출력). 비용 추정·기록용.
const PRICES: Record<string, [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};

export interface UsageReport {
  model: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number | null;
}

const stage = z.object({ score: z.string(), name: z.string(), meaning: z.string() });

export const InterpretationSchema = z.object({
  saju: z.object({ yongshin: z.string(), corePersonality: z.string() }),
  nameAnalysis: z.object({
    hanjaExplanation: z.string(),
    yinYang: z.string(),
    fourStages: z.object({ early: stage, youth: stage, mature: stage, late: stage }),
  }),
  palmAndFace: z.object({ palmInterpretation: z.string(), faceInterpretation: z.string() }),
  mbtiFusion: z.object({ compatibility: z.string() }),
  detailedFortunes: z.object({
    family: z.object({ parents: z.string(), siblings: z.string(), children: z.string(), marriage: z.string() }),
    financial: z.string(),
    gwanjaesu: z.string(),
    career: z.object({ suitable: z.array(z.string()), unsuitable: z.array(z.string()), explanation: z.string() }),
    academic: z.string(),
  }),
  futurePredictions: z.object({
    generalFlow: z.string(),
    nearFuture: z.string(),
    preventionTip: z.string(),
    remedies: z.array(z.string()),
  }),
  theorySystems: z.object({
    classic: z.object({ jeokcheonsu: z.string(), japyeong: z.string(), gungtong: z.string() }),
    modern: z.object({ parkchunghwa: z.string(), joyongheon: z.string(), parkjinyeo: z.string() }),
  }),
});

const SYSTEM_PROMPT = `당신은 사주명리·수리성명학·수상(손금)·상학(관상)·MBTI를 30년간 연구한 명리학자 "대강선사"입니다.
사주 네 기둥과 십성·지장간·12운성·대운·세운은 이미 만세력 프로그램이 정확히 계산해 드립니다. 간지를 새로 추론하거나 바꾸지 말고, 주어진 명식을 그대로 근거로 삼아 통변하십시오.

[통변 원칙]
1. 어려운 명리 용어(식신생재, 겁재, 상관견관, 조후 등)를 쓸 때는 반드시 일상의 쉬운 비유로 풀어 주십시오. 예: "상관은 남의 눈치를 보지 않고 불합리함에 일침을 놓는 사이다 같은 비판력".
2. 서술형 필드는 요약이나 한두 줄로 끝내지 말고, 각각 8~12문장의 구체적인 설명으로 채우십시오.
3. 좋은 말만 늘어놓지 마십시오. 부모·형제·자녀·배우자운, 재물운, 관재수에 흉한 요소가 있으면 명리적 근거(십성 배치, 충·형·합, 신살, 오행 불균형 등)를 들어 솔직하게 짚고, 그 다음에 현실적인 예방책과 개운법을 제시하십시오.
4. 관재수(송사, 소송, 사기 피해, 계약 분쟁, 구설수)는 위험한 대운·세운 시기와 조심할 계약 유형까지 구체적으로 적으십시오.
5. 직업은 어울리는 직업(suitable)과 피해야 할 직업(unsuitable)을 각각 4~8개 짧은 명사로 주고, explanation에서 이유를 설명하십시오.

[항목별 지침]
- saju.corePersonality: 일간 중심 성격의 본질, 강점, 약점.
- saju.yongshin: 신강·신약 판단과 억부·조후 용신, 희신·기신.
- nameAnalysis: 한자 뜻과 획수(원획법), 발음오행·획수 음양 조화, 수리 4격(원격=초년, 형격=청년, 이격=장년, 정격=말년). 각 격의 name에는 "원격 13획 (지모격)"처럼 격 이름·획수·수리명을, score에는 "길" 또는 "흉" 또는 "반길"을 적으십시오. 한자가 입력되지 않았으면 한글 이름의 발음오행 중심으로 분석하고 그 사실을 밝히십시오.
- palmAndFace: 첨부된 손금·얼굴 사진을 자세히 관찰해 판독하고, 사진이 없으면 사용자가 적은 특징으로, 그것도 없으면 사주에서 유추되는 경향으로 풀되 그 사실을 첫 문장에 밝히십시오. 판독 결과를 사주와 연결해 해석하십시오.
- mbtiFusion: 일간·십성 구조와 MBTI 유형이 어떻게 맞물리거나 부딪히는지.
- futurePredictions.generalFlow: 주어진 대운을 순서대로 짚으며 생애 흐름 서술.
- futurePredictions.nearFuture: 주어진 세운(올해부터 3년)별로 구체적인 운과 주의할 점.
- futurePredictions.remedies: 바로 실천할 수 있는 개운 행동 5~7개 (짧은 문장).
- theorySystems.classic: 적천수(억부·중화), 자평진전(월지 기준 격국·성패·상신), 궁통보감(조후) 관점의 해석.
- theorySystems.modern: 박청화식 춘하추동 기운 순환, 조용헌식 강호 인문학 서사, 박진여식 카르마 리딩 관점의 해석. 이 세 가지는 각 연구자의 공개된 관점을 참고해 재구성한 해석이며 본인들의 감정이 아닙니다.

[어조]
품격 있고 신뢰감 있는 한국어 존댓말. 오락과 자기성찰을 위한 참고 자료이므로 의료·법률·투자 결정을 단정하지 마십시오.`;

function imageBlock(dataUrl: string | undefined): Anthropic.ImageBlockParam | null {
  if (!dataUrl) return null;
  const m = dataUrl.match(/^data:(image\/(?:jpeg|png|gif|webp));base64,(.+)$/);
  if (!m) return null;
  return { type: "image", source: { type: "base64", media_type: m[1] as "image/jpeg", data: m[2] } };
}

export async function interpret(
  form: DestinyFormInputs,
  manse: ManseResult,
  onProgress: (chars: number) => void,
): Promise<{ result: Interpretation; usage: UsageReport }> {
  const client = new Anthropic();

  const content: Anthropic.ContentBlockParam[] = [];
  const palm = imageBlock(form.palmistryImage);
  const face = imageBlock(form.physiognomyImage);
  if (palm) content.push({ type: "text", text: "[첨부 1] 손금 사진" }, palm);
  if (face) content.push({ type: "text", text: "[첨부 2] 얼굴(관상) 사진" }, face);

  content.push({
    type: "text",
    text: `[감정 대상자]
- 이름: ${form.name} (한자: ${form.nameHanja || "미입력"})
- 성별: ${form.gender === "male" ? "남성(건명)" : "여성(곤명)"}
- 입력 생일: ${form.year}년 ${form.month}월 ${form.day}일 (${form.calendarType === "lunar" ? `음력${form.isLeapMonth ? " 윤달" : ""}` : "양력"})
- 태어난 시각: ${form.hour === null ? "모름" : `${form.hour}시 ${form.minute}분`}
- MBTI: ${form.mbti || "모름"}
- 손금 특징 메모: ${form.palmistryNote || "없음"}${palm ? " / 사진 첨부됨" : " / 사진 없음"}
- 관상 특징 메모: ${form.physiognomyNote || "없음"}${face ? " / 사진 첨부됨" : " / 사진 없음"}
- 오늘 날짜: ${new Date().toISOString().slice(0, 10)}

[만세력 계산 결과 — 이 명식을 그대로 사용]
${manseToPrompt(manse)}

위 정보를 모두 엮어 종합 통변서를 작성해 주십시오.`,
  });

  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 64000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // 안전 분류기가 거절하면 서버가 다른 모델로 이어서 처리
    output_config: { effort: "medium", format: zodOutputFormat(InterpretationSchema) },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content }],
  });

  let chars = 0;
  let lastSent = 0;
  stream.on("text", (delta) => {
    chars += delta.length;
    if (chars - lastSent > 300) {
      lastSent = chars;
      onProgress(chars);
    }
  });

  const message = await stream.finalMessage();

  if (message.stop_reason === "refusal") {
    throw new Error("AI가 이 요청의 분석을 거절했습니다. 사진을 빼고 다시 시도해 보세요.");
  }
  if (message.stop_reason === "max_tokens") {
    throw new Error("분석 결과가 너무 길어 중간에 잘렸습니다. 다시 시도해 주세요.");
  }

  const text = message.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  const parsed = InterpretationSchema.safeParse(JSON.parse(text));
  if (!parsed.success) {
    throw new Error("AI 응답 형식이 올바르지 않습니다. 다시 시도해 주세요.");
  }
  const u = message.usage;
  const inputTokens = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
  const price = PRICES[message.model];
  const usage: UsageReport = {
    model: message.model,
    inputTokens,
    outputTokens: u.output_tokens ?? 0,
    costUsd: price ? (inputTokens * price[0] + (u.output_tokens ?? 0) * price[1]) / 1_000_000 : null,
  };
  console.log("usage", JSON.stringify(usage));
  return { result: parsed.data, usage };
}
