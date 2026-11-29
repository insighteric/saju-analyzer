// 보고서를 워드·한글·구글문서에서 열리는 .doc(HTML) 파일로 내려받는다.
import type { DestinyReport } from "../types";
import { ELEMENT_KEYS, ELEMENT_META } from "./elements";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br/>");

export function downloadReportDoc(r: DestinyReport) {
  const { inputs: i, manse: m } = r;
  const h = (n: number, t: string) => `<h3>${n}. ${esc(t)}</h3>`;
  const p = (label: string, text: string) => `<p><b>${esc(label)}</b><br/>${esc(text)}</p>`;
  const pillars = [m.pillars.time, m.pillars.day, m.pillars.month, m.pillars.year];
  const labels = ["시주", "일주", "월주", "년주"];

  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"/>
<style>
body{font-family:'맑은 고딕',sans-serif;font-size:10.5pt;line-height:1.7;color:#222}
h1{text-align:center;font-size:20pt;color:#7a1515;margin-bottom:2pt}
.sub{text-align:center;color:#666;margin-top:0}
h3{color:#7a1515;border-bottom:1.5pt solid #7a1515;padding-bottom:2pt;margin-top:18pt}
table{border-collapse:collapse;width:100%}
td,th{border:1pt solid #bbb;padding:4pt 6pt;text-align:center;vertical-align:top}
th{background:#f3eee2}
.big{font-size:18pt;font-weight:bold}
.left{text-align:left}
</style></head><body>
<h1>「${esc(i.name)}」 AI 명리사 종합 감정서</h1>
<p class="sub">${esc(i.nameHanja || "")} · ${i.year}.${i.month}.${i.day} (${i.calendarType === "lunar" ? "음력" : "양력"}) · ${i.hour === null ? "시각 모름" : `${i.hour}시 ${i.minute}분`} · ${i.gender === "male" ? "건명" : "곤명"} · MBTI ${esc(i.mbti)}</p>

${h(1, "사주 원국")}
<table><tr>${labels.map((l) => `<th>${l}</th>`).join("")}</tr>
<tr>${pillars.map((x) => `<td>${x ? x.stemTenGod : ""}</td>`).join("")}</tr>
<tr>${pillars.map((x) => `<td class="big">${x ? x.hanja[0] : "□"}</td>`).join("")}</tr>
<tr>${pillars.map((x) => `<td class="big">${x ? x.hanja[1] : "□"}</td>`).join("")}</tr>
<tr>${pillars.map((x) => `<td>${x ? x.branchTenGod : ""}</td>`).join("")}</tr>
<tr>${pillars.map((x) => `<td>${x ? `${x.hangul}<br/>지장간 ${x.hiddenStems.map((s) => s[0]).join(" ")}<br/>${x.twelveStage}` : "시각 모름"}</td>`).join("")}</tr></table>
<p>오행: ${ELEMENT_KEYS.map((k) => `${ELEMENT_META[k].label} ${m.elementCounts[k]}개(${m.elements[k]}%)`).join(" · ")}</p>
<p>대운(${m.daeunDirection}): ${m.daeun.map((d) => `${d.startAge}세 ${d.ganZhi}`).join(" → ")}</p>

${h(2, "대강선사 평설")}<p>${esc(r.saju.corePersonality)}</p>
${p("용신", r.saju.yongshin)}

${h(3, "명리 고전 & 현대 관점")}
${p("적천수 (억부·중화)", r.theorySystems.classic.jeokcheonsu)}
${p("자평진전 (격국·상신)", r.theorySystems.classic.japyeong)}
${p("궁통보감 (조후)", r.theorySystems.classic.gungtong)}
${p("박청화 관점", r.theorySystems.modern.parkchunghwa)}
${p("조용헌 관점", r.theorySystems.modern.joyongheon)}
${p("박진여 관점", r.theorySystems.modern.parkjinyeo)}

${h(4, "수리성명학")}
${p("한자 뜻과 획수", r.nameAnalysis.hanjaExplanation)}
${p("음양·발음오행", r.nameAnalysis.yinYang)}
<table><tr><th>격</th><th>길흉</th><th>풀이</th></tr>
${(["early", "youth", "mature", "late"] as const).map((k) => { const s = r.nameAnalysis.fourStages[k]; return `<tr><td>${esc(s.name)}</td><td>${esc(s.score)}</td><td class="left">${esc(s.meaning)}</td></tr>`; }).join("")}</table>

${h(5, "손금 & 관상")}
${p("수상(손금)", r.palmAndFace.palmInterpretation)}
${p("상학(관상)", r.palmAndFace.faceInterpretation)}

${h(6, "사주와 MBTI")}<p>${esc(r.mbtiFusion.compatibility)}</p>

${h(7, "육친운 & 배우자운")}
${p("부모운", r.detailedFortunes.family.parents)}
${p("형제운", r.detailedFortunes.family.siblings)}
${p("자녀운", r.detailedFortunes.family.children)}
${p("배우자운", r.detailedFortunes.family.marriage)}

${h(8, "재물운 · 관재수")}
${p("재물운", r.detailedFortunes.financial)}
${p("관재수", r.detailedFortunes.gwanjaesu)}

${h(9, "직업 · 학업")}
<p><b>어울리는 직업:</b> ${esc(r.detailedFortunes.career.suitable.join(", "))}<br/><b>피해야 할 직업:</b> ${esc(r.detailedFortunes.career.unsuitable.join(", "))}</p>
<p>${esc(r.detailedFortunes.career.explanation)}</p>
${p("학업운", r.detailedFortunes.academic)}

${h(10, "대운 흐름 & 개운법")}
${p("생애 대운", r.futurePredictions.generalFlow)}
${p(`가까운 미래 (${m.seun.map((s) => `${s.year} ${s.ganZhi}`).join(", ")})`, r.futurePredictions.nearFuture)}
<p><b>개운 실천 목록</b></p><ul>${r.futurePredictions.remedies.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
${p("액막이 개운법", r.futurePredictions.preventionTip)}

<p style="color:#999;font-size:8.5pt;margin-top:24pt">AI 명리사 · ${esc(r.model)} · ${new Date(r.createdAt).toLocaleString("ko-KR")} · 본 감정서는 오락과 자기성찰을 위한 참고 자료입니다.</p>
</body></html>`;

  const blob = new Blob(["﻿", html], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${i.name}_명리감정서.doc`;
  a.click();
  URL.revokeObjectURL(url);
}
