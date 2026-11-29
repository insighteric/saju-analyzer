export type ElementKey = "wood" | "fire" | "earth" | "metal" | "water";

// ── 입력 ─────────────────────────────────────────
export interface BirthInput {
  year: number;
  month: number;
  day: number;
  calendarType: "solar" | "lunar";
  isLeapMonth: boolean;
  hour: number | null; // null = 시각 모름
  minute: number;
  gender: "male" | "female";
  useSolarTime: boolean; // 서울 진태양시 보정(약 -32분)
  ziHourRule: "joined" | "split"; // joined: 23시부터 다음날 일주(일반적), split: 야자시·조자시 구분
}

export interface DestinyFormInputs extends BirthInput {
  name: string;
  nameHanja: string;
  mbti: string;
  palmistryNote: string;
  physiognomyNote: string;
  palmistryImage?: string;
  physiognomyImage?: string;
}

// ── 만세력 (코드 계산) ────────────────────────────
export interface PillarInfo {
  label: string;
  hanja: string;
  hangul: string;
  stemElement: ElementKey;
  branchElement: ElementKey;
  stemTenGod: string;
  branchTenGod: string;
  hiddenStems: string[];
  twelveStage: string;
  naYin: string;
  translation: string;
}

export interface ManseResult {
  solarDate: string;
  lunarDate: string;
  pillars: { year: PillarInfo; month: PillarInfo; day: PillarInfo; time: PillarInfo | null };
  dayMaster: string;
  elements: Record<ElementKey, number>; // 백분율, 합 100
  elementCounts: Record<ElementKey, number>;
  daeun: { ganZhi: string; hangul: string; startAge: number; startYear: number; endYear: number }[];
  daeunDirection: string;
  daeunStart: string;
  seun: { year: number; ganZhi: string; hangul: string }[];
  notes: string[];
}

// ── AI 해석 (Claude) ─────────────────────────────
export interface NameStage { score: string; name: string; meaning: string }

export interface Interpretation {
  saju: { yongshin: string; corePersonality: string };
  nameAnalysis: {
    hanjaExplanation: string;
    yinYang: string;
    fourStages: { early: NameStage; youth: NameStage; mature: NameStage; late: NameStage };
  };
  palmAndFace: { palmInterpretation: string; faceInterpretation: string };
  mbtiFusion: { compatibility: string };
  detailedFortunes: {
    family: { parents: string; siblings: string; children: string; marriage: string };
    financial: string;
    gwanjaesu: string;
    career: { suitable: string[]; unsuitable: string[]; explanation: string };
    academic: string;
  };
  futurePredictions: { generalFlow: string; nearFuture: string; preventionTip: string; remedies: string[] };
  theorySystems: {
    classic: { jeokcheonsu: string; japyeong: string; gungtong: string };
    modern: { parkchunghwa: string; joyongheon: string; parkjinyeo: string };
  };
}

export interface DestinyReport extends Interpretation {
  id: string;
  createdAt: string;
  model: string;
  inputs: DestinyFormInputs;
  manse: ManseResult;
}

// 서버 → 브라우저 진행 상황 스트림(NDJSON 한 줄씩)
export type AnalyzeEvent =
  | { type: "manse"; manse: ManseResult }
  | { type: "progress"; chars: number }
  | { type: "done"; result: Interpretation; model: string; usage?: { inputTokens: number; outputTokens: number; costUsd: number | null } }
  | { type: "error"; error: string };
