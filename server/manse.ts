// 만세력 계산: 사주 네 기둥·오행·십성·12운성·대운을 코드로 정확히 계산한다.
// (원본 AI Studio 앱은 AI가 간지를 "추론"하게 해서 틀릴 수 있었다.)
import { createRequire } from "module";
import type { BirthInput, ManseResult, PillarInfo, ElementKey } from "../src/types";

const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { Solar, Lunar } = require("lunar-javascript");

const STEM_KO: Record<string, string> = { 甲: "갑", 乙: "을", 丙: "병", 丁: "정", 戊: "무", 己: "기", 庚: "경", 辛: "신", 壬: "임", 癸: "계" };
const BRANCH_KO: Record<string, string> = { 子: "자", 丑: "축", 寅: "인", 卯: "묘", 辰: "진", 巳: "사", 午: "오", 未: "미", 申: "신", 酉: "유", 戌: "술", 亥: "해" };
const BRANCH_ANIMAL: Record<string, string> = { 子: "쥐", 丑: "소", 寅: "호랑이", 卯: "토끼", 辰: "용", 巳: "뱀", 午: "말", 未: "양", 申: "원숭이", 酉: "닭", 戌: "개", 亥: "돼지" };
const STEM_COLOR: Record<string, string> = { 甲: "푸른", 乙: "푸른", 丙: "붉은", 丁: "붉은", 戊: "누런", 己: "누런", 庚: "흰", 辛: "흰", 壬: "검은", 癸: "검은" };

export const CHAR_ELEMENT: Record<string, ElementKey> = {
  甲: "wood", 乙: "wood", 寅: "wood", 卯: "wood",
  丙: "fire", 丁: "fire", 巳: "fire", 午: "fire",
  戊: "earth", 己: "earth", 辰: "earth", 戌: "earth", 丑: "earth", 未: "earth",
  庚: "metal", 辛: "metal", 申: "metal", 酉: "metal",
  壬: "water", 癸: "water", 亥: "water", 子: "water",
};
const ELEMENT_KO: Record<ElementKey, string> = { wood: "목(木)", fire: "화(火)", earth: "토(土)", metal: "금(金)", water: "수(水)" };

// 십성·12운성은 일간을 기준으로 직접 계산한다.
const ORDER: ElementKey[] = ["wood", "fire", "earth", "metal", "water"]; // 상생 순서
const YANG = "甲丙戊庚壬子寅辰午申戌";
const BRANCH_MAIN_QI: Record<string, string> = { 子: "癸", 丑: "己", 寅: "甲", 卯: "乙", 辰: "戊", 巳: "丙", 午: "丁", 未: "己", 申: "庚", 酉: "辛", 戌: "戊", 亥: "壬" };
const TEN_GODS = [["비견", "겁재"], ["식신", "상관"], ["편재", "정재"], ["편관", "정관"], ["편인", "정인"]];

function tenGod(dayStem: string, targetStem: string): string {
  const diff = (ORDER.indexOf(CHAR_ELEMENT[targetStem]) - ORDER.indexOf(CHAR_ELEMENT[dayStem]) + 5) % 5;
  const samePolarity = YANG.includes(dayStem) === YANG.includes(targetStem);
  return TEN_GODS[diff][samePolarity ? 0 : 1];
}

const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
const STAGES = ["장생", "목욕", "관대", "건록", "제왕", "쇠", "병", "사", "묘", "절", "태", "양"];
const CHANGSAENG: Record<string, string> = { 甲: "亥", 丙: "寅", 戊: "寅", 庚: "巳", 壬: "申", 乙: "午", 丁: "酉", 己: "酉", 辛: "子", 癸: "卯" };

function twelveStage(dayStem: string, branch: string): string {
  const start = BRANCHES.indexOf(CHANGSAENG[dayStem]);
  const at = BRANCHES.indexOf(branch);
  const step = YANG.includes(dayStem) ? (at - start + 12) % 12 : (start - at + 12) % 12;
  return STAGES[step];
}

const SEOUL_LONGITUDE = 126.98; // 서울 경도. 진태양시(지방평균시) 보정에 쓴다.

/** 한국 시계 시각(일광절약·1954~61년 UTC+8:30 포함)을 UTC 밀리초로 바꾼다. */
function koreanCivilToUtcMs(y: number, m: number, d: number, hh: number, mm: number): number {
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul", hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  });
  const offsetAt = (utcMs: number) => {
    const p = Object.fromEntries(fmt.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
    return asUtc - utcMs; // 그 순간의 서울 UTC 오프셋
  };
  let utc = guess - offsetAt(guess);
  utc = guess - offsetAt(utc); // 오프셋이 바뀌는 경계 근처를 한 번 더 맞춘다
  return utc;
}

function solarFromUtcMs(utcMs: number, offsetMinutes: number) {
  const t = new Date(utcMs + offsetMinutes * 60_000);
  return Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), t.getUTCSeconds());
}

function pillar(ganZhi: string, label: string, dayStem: string, hidden: string[], naYin: string, isDay = false): PillarInfo {
  const stem = ganZhi[0];
  const branch = ganZhi[1];
  return {
    label,
    hanja: ganZhi,
    hangul: `${STEM_KO[stem]}${BRANCH_KO[branch]}`,
    stemElement: CHAR_ELEMENT[stem],
    branchElement: CHAR_ELEMENT[branch],
    stemTenGod: isDay ? "일간" : tenGod(dayStem, stem),
    branchTenGod: tenGod(dayStem, BRANCH_MAIN_QI[branch]),
    hiddenStems: hidden.map((h) => `${h}(${STEM_KO[h]})`),
    twelveStage: twelveStage(dayStem, branch),
    naYin,
    translation: `${STEM_COLOR[stem]} ${BRANCH_ANIMAL[branch]}`,
  };
}

export function computeManse(input: BirthInput): ManseResult {
  const notes: string[] = [];

  // 1) 입력 날짜를 양력으로 통일
  let sy = input.year, sm = input.month, sd = input.day;
  if (input.calendarType === "lunar") {
    const lunar = Lunar.fromYmd(input.year, input.isLeapMonth ? -input.month : input.month, input.day);
    const s = lunar.getSolar();
    sy = s.getYear(); sm = s.getMonth(); sd = s.getDay();
    notes.push(`음력 ${input.year}.${input.month}.${input.day}${input.isLeapMonth ? "(윤달)" : ""} → 양력 ${sy}.${sm}.${sd}`);
  }

  const timeKnown = input.hour !== null;
  const hh = timeKnown ? input.hour! : 12; // 시각 모르면 정오로 두고 시주는 빼다
  const mm = timeKnown ? input.minute : 0;

  // 2) 한국 시계 시각 → UTC (서머타임·옛 표준시 자동 반영)
  const utcMs = koreanCivilToUtcMs(sy, sm, sd, hh, mm);
  const civilOffsetMin = Math.round((Date.UTC(sy, sm - 1, sd, hh, mm) - utcMs) / 60_000);
  if (timeKnown && civilOffsetMin !== 540) {
    notes.push(`출생 당시 한국 표준시는 UTC${civilOffsetMin >= 0 ? "+" : ""}${Math.floor(civilOffsetMin / 60)}:${String(civilOffsetMin % 60).padStart(2, "0")}였습니다(서머타임 또는 옛 표준시). 자동 보정했습니다.`);
  }

  // 3) 연·월주: 절기 경계는 라이브러리 기준시(UTC+8)로 판정
  const solarForTerms = solarFromUtcMs(utcMs, 8 * 60);
  const ecTerms = solarForTerms.getLunar().getEightChar();

  // 4) 일·시주: 진태양시(서울 지방평균시, 약 UTC+8:28) 사용 여부
  const lmtOffsetMin = input.useSolarTime ? Math.round(SEOUL_LONGITUDE * 4) : civilOffsetMin;
  const solarLocal = solarFromUtcMs(utcMs, lmtOffsetMin);
  const ecLocal = solarLocal.getLunar().getEightChar();
  const sect = input.ziHourRule === "split" ? 2 : 1;
  ecLocal.setSect(sect);
  ecTerms.setSect(sect);
  if (timeKnown && input.useSolarTime) {
    notes.push(`시주는 서울 진태양시(${String(solarLocal.getHour()).padStart(2, "0")}:${String(solarLocal.getMinute()).padStart(2, "0")})로 계산했습니다.`);
  }

  const dayStem: string = ecLocal.getDay()[0];
  const year = pillar(ecTerms.getYear(), "년주", dayStem, ecTerms.getYearHideGan(), ecTerms.getYearNaYin());
  const month = pillar(ecTerms.getMonth(), "월주", dayStem, ecTerms.getMonthHideGan(), ecTerms.getMonthNaYin());
  const day = pillar(ecLocal.getDay(), "일주", dayStem, ecLocal.getDayHideGan(), ecLocal.getDayNaYin(), true);
  const time = timeKnown ? pillar(ecLocal.getTime(), "시주", dayStem, ecLocal.getTimeHideGan(), ecLocal.getTimeNaYin()) : null;

  // 5) 오행 분포: 글자 수 기준 (천간·지지 각 1)
  const chars = [year, month, day, ...(time ? [time] : [])].flatMap((p) => [p.hanja[0], p.hanja[1]]);
  const counts: Record<ElementKey, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  chars.forEach((c) => counts[CHAR_ELEMENT[c]]++);
  const total = chars.length;
  const keys: ElementKey[] = ["wood", "fire", "earth", "metal", "water"];
  const raw = keys.map((k) => (counts[k] / total) * 100);
  const floored = raw.map(Math.floor);
  let rest = 100 - floored.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - floored[i], i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest-- > 0) floored[i]++; });
  const elements = Object.fromEntries(keys.map((k, i) => [k, floored[i]])) as Record<ElementKey, number>;

  // 6) 대운 (성별: 남 1, 여 0)
  const yun = ecTerms.getYun(input.gender === "male" ? 1 : 0, sect);
  const daeun = yun.getDaYun()
    .filter((d: any) => d.getGanZhi())
    .slice(0, 9)
    .map((d: any) => {
      const gz: string = d.getGanZhi();
      return { ganZhi: gz, hangul: `${STEM_KO[gz[0]]}${BRANCH_KO[gz[1]]}`, startAge: d.getStartAge(), startYear: d.getStartYear(), endYear: d.getEndYear() };
    });

  const thisYear = new Date().getFullYear();
  const seun = [0, 1, 2].map((i) => {
    const y = thisYear + i;
    const gz: string = Lunar.fromYmd(y, 6, 1).getYearInGanZhi();
    return { year: y, ganZhi: gz, hangul: `${STEM_KO[gz[0]]}${BRANCH_KO[gz[1]]}` };
  });

  return {
    solarDate: `${sy}-${String(sm).padStart(2, "0")}-${String(sd).padStart(2, "0")}`,
    lunarDate: solarForTerms.getLunar().toString(),
    pillars: { year, month, day, time },
    dayMaster: `${day.hanja[0]}(${STEM_KO[day.hanja[0]]}) ${ELEMENT_KO[day.stemElement]}`,
    elements,
    elementCounts: counts,
    daeun,
    daeunDirection: yun.isForward() ? "순행" : "역행",
    daeunStart: `${yun.getStartYear()}년 ${yun.getStartMonth()}개월 ${yun.getStartDay()}일 후`,
    seun,
    notes,
  };
}

/** AI에게 넘길 명식 요약 텍스트 */
export function manseToPrompt(r: ManseResult): string {
  const p = r.pillars;
  const row = (x: PillarInfo | null, name: string) =>
    x
      ? `- ${name}: ${x.hanja}(${x.hangul}) | 천간 십성 ${x.stemTenGod}, 지지 십성 ${x.branchTenGod} | 지장간 ${x.hiddenStems.join(" ")} | 12운성 ${x.twelveStage} | 납음 ${x.naYin}`
      : `- ${name}: 출생 시각 모름 (삼주로 분석)`;
  return [
    `양력 ${r.solarDate} / 음력 ${r.lunarDate}`,
    row(p.year, "년주"), row(p.month, "월주"), row(p.day, "일주"), row(p.time, "시주"),
    `일간: ${r.dayMaster}`,
    `오행 글자 수: 목${r.elementCounts.wood} 화${r.elementCounts.fire} 토${r.elementCounts.earth} 금${r.elementCounts.metal} 수${r.elementCounts.water}`,
    `대운 ${r.daeunDirection}, 대운수 시작: ${r.daeunStart}`,
    `대운: ${r.daeun.map((d) => `${d.startAge}세(${d.startYear}) ${d.ganZhi}`).join(", ")}`,
    `세운: ${r.seun.map((s) => `${s.year}년 ${s.ganZhi}`).join(", ")}`,
    ...r.notes.map((n) => `참고: ${n}`),
  ].join("\n");
}
