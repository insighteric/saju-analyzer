import { useState, type ReactNode } from "react";
import { Briefcase, DollarSign, ExternalLink, FileText, Flag, GraduationCap, Heart, RefreshCw, Scale, ShieldAlert, Smile, Sparkles, TrendingUp } from "lucide-react";
import type { DestinyReport, PillarInfo } from "../types";
import { CHAR_ELEMENT_CLIENT, ELEMENT_KEYS, ELEMENT_META, elementRating } from "../lib/elements";
import ReportIssueDialog from "./ReportIssueDialog";

type Tab = "analysis" | "saju" | "elements" | "family" | "detailed" | "future";
const TABS: [Tab, string][] = [
  ["analysis", "통합 평설"],
  ["saju", "사주 원국"],
  ["elements", "오행 & 성명학"],
  ["family", "가족 & 부부운"],
  ["detailed", "재물 / 관재수 / 직업"],
  ["future", "대운 흐름 & 개운법"],
];

const Para = ({ children }: { children: ReactNode }) => (
  <p className="text-xs md:text-sm text-stone-700 leading-relaxed font-serif whitespace-pre-line">{children}</p>
);

function Card({ title, icon, children, tone = "plain" }: { title: ReactNode; icon?: ReactNode; children: ReactNode; tone?: "plain" | "rose" | "amber" | "dark" }) {
  const tones = {
    plain: "bg-white border-stone-200",
    rose: "bg-rose-50/50 border-rose-200",
    amber: "bg-amber-50/40 border-amber-200",
    dark: "bg-stone-900 border-[#CC9F4D] text-stone-100",
  };
  return (
    <div className={`border rounded-2xl p-5 shadow-sm ${tones[tone]}`}>
      <h4 className={`font-serif text-sm font-bold mb-3 flex items-center gap-2 ${tone === "dark" ? "text-[#CC9F4D]" : "text-stone-900"}`}>
        {icon}
        <span>{title}</span>
      </h4>
      {children}
    </div>
  );
}

function Glyph({ ch, sub }: { ch: string; sub: string }) {
  const el = CHAR_ELEMENT_CLIENT[ch];
  const meta = el ? ELEMENT_META[el] : null;
  return (
    <div className="flex flex-col items-center" title={meta ? `${ch} · ${meta.name}(${meta.hanja})` : ch}>
      <div className={`w-11 h-11 flex items-center justify-center font-serif text-2xl font-black rounded-xl border shadow-sm ${meta?.chip ?? "text-stone-300 bg-stone-50 border-stone-200"}`}>
        {ch}
      </div>
      <span className="text-[9px] text-stone-500 mt-1">{sub}</span>
    </div>
  );
}

function PillarColumn({ p, label, highlight }: { p: PillarInfo | null; label: string; highlight?: boolean }) {
  return (
    <div className={`flex flex-col items-center gap-2 p-2.5 rounded-xl border ${highlight ? "border-2 border-rose-500 bg-rose-50/20" : "border-stone-200 bg-stone-50/50"}`}>
      <span className="text-[10px] text-stone-500 font-bold">{label}</span>
      {p ? (
        <>
          <span className="text-[10px] font-bold text-stone-600">{p.stemTenGod}</span>
          <Glyph ch={p.hanja[0]} sub={ELEMENT_META[p.stemElement].hanja} />
          <Glyph ch={p.hanja[1]} sub={ELEMENT_META[p.branchElement].hanja} />
          <span className="text-[10px] font-bold text-stone-600">{p.branchTenGod}</span>
          <span className="font-serif font-black text-stone-800 text-sm">{p.hangul}</span>
          <span className="text-[9px] text-stone-500 text-center leading-tight">{p.translation}</span>
          <div className="w-full border-t border-stone-200 pt-1.5 text-[9px] text-stone-500 text-center leading-snug">
            <div>지장간 {p.hiddenStems.map((h) => h[0]).join(" ")}</div>
            <div>12운성 {p.twelveStage}</div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center min-h-[180px]">
          <span className="font-serif text-xl font-black text-stone-300">未知</span>
          <span className="text-[9px] text-stone-400 mt-2">시각 모름</span>
        </div>
      )}
    </div>
  );
}

function TheoryCard({ name, badge, desc, body }: { name: string; badge: string; desc: string; body: string }) {
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-sm flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-xs text-stone-900 font-serif">{name}</span>
        <span className="px-1.5 py-0.5 rounded text-[9px] bg-amber-50 text-amber-800 font-bold border border-amber-100 shrink-0">{badge}</span>
      </div>
      <p className="text-[11px] text-stone-500 leading-relaxed font-serif">{desc}</p>
      <p className="text-xs text-stone-700 leading-relaxed font-serif bg-stone-50 rounded-lg p-2.5 border border-stone-100 whitespace-pre-line">{body}</p>
    </div>
  );
}

interface Props {
  report: DestinyReport;
  onDownload: () => void;
  onShare: () => void;
  sharing: boolean;
  copied: boolean;
}

export default function ReportView({ report, onDownload, onShare, sharing, copied }: Props) {
  const [tab, setTab] = useState<Tab>("analysis");
  const [reporting, setReporting] = useState(false);
  const { inputs: i, manse: m } = report;
  const birth = `${i.year}년 ${i.month}월 ${i.day}일 (${i.calendarType === "lunar" ? `음력${i.isLeapMonth ? "·윤달" : ""}` : "양력"})`;
  const time = i.hour === null ? "시각 모름" : `${i.hour}시 ${i.minute}분`;
  const imbalance = ELEMENT_KEYS.filter((k) => m.elements[k] >= 35 || m.elements[k] === 0);
  const thisYear = new Date().getFullYear();

  return (
    <div className="rounded-3xl border-8 border-double border-amber-300/60 shadow-xl relative overflow-hidden bg-white">
      <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-[#B22222]" />
      <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-[#B22222]" />
      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-[#B22222]" />
      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-[#B22222]" />

      <div className="p-6">
        <div className="border-b-2 border-stone-800 pb-5 text-center">
          <span className="text-xs font-serif text-[#B22222] font-semibold tracking-widest block mb-2">「동양 오학 명리 및 현대 성격 융합 분석서」</span>
          <h3 className="text-3xl md:text-4xl font-extrabold font-serif tracking-wide text-stone-900">
            {i.name}
            <span className="font-light text-base md:text-lg block text-stone-500 mt-1">{i.nameHanja || "명조"}</span>
          </h3>
          <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-stone-600">
            <div>출생: <strong>{birth}</strong></div>
            <div>시간: <strong>{time}</strong></div>
            <div>성별: <strong>{i.gender === "female" ? "곤명 (여성)" : "건명 (남성)"}</strong></div>
          </div>
        </div>

        <div className="mt-5 p-4 bg-stone-50 border border-stone-200 rounded-2xl flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="text-left w-full md:w-auto">
            <span className="text-[10px] text-[#B22222] font-black uppercase tracking-widest block mb-0.5">Report Actions</span>
            <h4 className="text-xs font-bold text-stone-800">보고서 저장 및 공유</h4>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
            <button type="button" onClick={onDownload} className="flex items-center justify-center gap-1.5 bg-white hover:bg-stone-100 border border-stone-300 text-stone-800 font-serif font-bold text-xs py-2 px-3.5 rounded-xl shadow-sm">
              <FileText className="w-4 h-4 text-[#B22222]" />
              <span>워드 문서로 다운로드</span>
            </button>
            <button
              type="button"
              disabled={sharing}
              onClick={onShare}
              className={`flex items-center justify-center gap-1.5 font-serif font-bold text-xs py-2 px-3.5 rounded-xl shadow-sm text-white ${copied ? "bg-emerald-600" : "bg-stone-900 hover:bg-stone-800"}`}
            >
              {sharing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5 text-amber-400" />}
              <span>{sharing ? "링크 만드는 중..." : copied ? "링크 복사 완료!" : "공유 링크 복사"}</span>
            </button>
            <button
              type="button"
              onClick={() => setReporting(true)}
              className="flex items-center justify-center gap-1.5 bg-white hover:bg-rose-50 border border-rose-200 text-rose-800 font-serif font-bold text-xs py-2 px-3.5 rounded-xl shadow-sm"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>이 결과 신고하기</span>
            </button>
          </div>
        </div>
        {copied && (
          <div className="mt-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-3 rounded-2xl text-center">
            공유 링크를 클립보드에 복사했습니다. 카카오톡이나 문자에 붙여넣으세요. (이 컴퓨터에서 서버가 켜져 있어야 열립니다)
          </div>
        )}

        <div className="flex flex-wrap gap-1 mt-6 border-b border-stone-200 pb-2 text-xs">
          {TABS.map(([key, text]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 font-bold rounded-lg transition-all ${tab === key ? "bg-stone-900 text-stone-100" : "text-stone-600 hover:bg-stone-50"}`}
            >
              {text}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-6 animate-fade-in" key={tab}>
          {tab === "analysis" && (
            <>
              <div className="bg-[#FCFAF2] border-l-4 border-[#B22222] p-5 rounded-r-2xl shadow-sm">
                <h4 className="font-serif font-black text-[#B22222] text-sm mb-2">🔮 대강선사 평설 (大師評說)</h4>
                <p className="text-stone-800 font-serif text-sm md:text-base leading-relaxed whitespace-pre-line">{report.saju.corePersonality}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
                  <h4 className="font-serif text-stone-800 text-xs font-black mb-3 border-b pb-2">📋 명식 요약</h4>
                  <table className="w-full text-xs text-stone-600">
                    <tbody>
                      <tr className="border-b border-stone-100"><td className="py-2 font-bold text-stone-800">사주</td><td className="py-2 text-right font-serif text-stone-900 font-bold">{[m.pillars.year, m.pillars.month, m.pillars.day, m.pillars.time].map((p) => p?.hanja ?? "□□").join(" ")}</td></tr>
                      <tr className="border-b border-stone-100"><td className="py-2 font-bold text-stone-800">일간 (나)</td><td className="py-2 text-right font-serif">{m.dayMaster}</td></tr>
                      <tr className="border-b border-stone-100"><td className="py-2 font-bold text-stone-800">양력 / 음력</td><td className="py-2 text-right font-serif">{m.solarDate}</td></tr>
                      <tr>
                        <td className="py-2 font-bold text-stone-800">오행 균형</td>
                        <td className="py-2 text-right">
                          {imbalance.length === 0 ? (
                            <span className="text-emerald-700 font-bold text-[10px]">오행 균형 양호</span>
                          ) : (
                            <span className="inline-flex gap-1 flex-wrap justify-end">
                              {imbalance.map((k) => (
                                <span key={k} className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${m.elements[k] === 0 ? "bg-stone-100 text-stone-500 border-stone-200" : "bg-rose-50 text-rose-700 border-rose-200"}`}>
                                  {ELEMENT_META[k].hanja}{m.elements[k] === 0 ? "결핍" : "과다"}
                                </span>
                              ))}
                            </span>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
                  <h4 className="font-serif text-stone-800 text-xs font-black mb-3 border-b pb-2">🧭 현재 운의 위치</h4>
                  <div className="space-y-2 text-xs">
                    {(() => {
                      const now = m.daeun.find((d) => d.startYear <= thisYear && thisYear <= d.endYear);
                      return (
                        <div className="flex justify-between p-2 bg-stone-50 rounded-xl">
                          <span className="font-bold text-stone-700">지금 대운</span>
                          <span className="font-serif font-bold">{now ? `${now.ganZhi}(${now.hangul}) · ${now.startYear}~${now.endYear}` : "대운 이전"}</span>
                        </div>
                      );
                    })()}
                    {m.seun.map((s) => (
                      <div key={s.year} className="flex justify-between p-2 bg-stone-50 rounded-xl">
                        <span className="font-bold text-stone-700">{s.year}년 세운</span>
                        <span className="font-serif font-bold">{s.ganZhi}({s.hangul})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <Card tone="dark" icon={<Smile className="w-4 h-4" />} title={`사주와 MBTI(${i.mbti})의 동서 결합`}>
                <p className="text-xs md:text-sm text-stone-200 leading-relaxed whitespace-pre-line">{report.mbtiFusion.compatibility}</p>
              </Card>

              <Card tone="rose" icon={<ShieldAlert className="w-4 h-4 text-[#B22222]" />} title="포장 없는 경고는 어디에?">
                <Para>
                  이 감정서는 듣기 좋은 말 대신 피해야 할 조짐, 관재·소송 시기, 돈이 새는 구멍을 그대로 짚습니다.
                  <strong> [재물 / 관재수 / 직업]</strong> 탭과 <strong>[대운 흐름 & 개운법]</strong> 탭에서 자세한 경계 요소와 개운책을 확인하세요.
                </Para>
              </Card>
            </>
          )}

          {tab === "saju" && (
            <>
              <div className="text-center">
                <h4 className="font-serif font-black text-stone-800 text-base mb-1">사주 원국 (四柱八字)</h4>
                <p className="text-stone-500 text-[11px]">만세력으로 계산한 네 기둥 · 위아래 작은 글씨는 일간 기준 십성</p>
              </div>
              <div className="grid grid-cols-4 gap-2 md:gap-3">
                <PillarColumn p={m.pillars.time} label="시주 (時柱)" />
                <PillarColumn p={m.pillars.day} label="일주 (日柱)" highlight />
                <PillarColumn p={m.pillars.month} label="월주 (月柱)" />
                <PillarColumn p={m.pillars.year} label="년주 (年柱)" />
              </div>
              {m.notes.length > 0 && (
                <ul className="text-[11px] text-stone-500 bg-stone-50 border border-stone-200 rounded-xl p-3 list-disc pl-6 space-y-0.5">
                  {m.notes.map((n) => <li key={n}>{n}</li>)}
                </ul>
              )}

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 text-xs text-stone-700 leading-relaxed font-serif">
                <h5 className="font-bold text-stone-900 mb-1.5 text-[13px]">일간(日干)과 일지(日支)</h5>
                <p className="mb-2"><strong>일간 {m.pillars.day.hanja[0]}({m.pillars.day.hangul[0]})</strong>은 나 자신, 평생 흔들리지 않는 본성의 중심입니다.</p>
                <p><strong>일지 {m.pillars.day.hanja[1]}({m.pillars.day.hangul[1]})</strong>는 내가 발 딛는 자리이자 배우자궁입니다.</p>
              </div>
              <Card tone="rose" title="💡 용신(用神) — 명조를 조율하는 열쇠">
                <Para>{report.saju.yongshin}</Para>
              </Card>

              <div className="border-t border-stone-200 pt-6 flex flex-col gap-4">
                <div className="text-center">
                  <span className="text-[10px] text-amber-600 font-bold tracking-widest uppercase">Theoretical Framework</span>
                  <h4 className="font-serif font-black text-stone-900 text-base">명리 3대 고전 & 현대 3대 관점</h4>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <TheoryCard name="적천수 (滴天髓)" badge="억부·중화" desc="일간의 강약을 판단해 돕거나 누르는 억부용신의 원전." body={report.theorySystems.classic.jeokcheonsu} />
                  <TheoryCard name="자평진전 (子平眞詮)" badge="격국·상신" desc="월지를 기준으로 격국을 세우고 성격·파격과 상신을 판정." body={report.theorySystems.classic.japyeong} />
                  <TheoryCard name="궁통보감 (窮通寶鑑)" badge="조후·계절" desc="태어난 달의 한난조습을 맞추는 조후론의 원전." body={report.theorySystems.classic.gungtong} />
                  <TheoryCard name="박청화 관점" badge="춘하추동 순환" desc="운의 흐름을 사계절의 팽창·수축으로 읽는 현대 실전 통변." body={report.theorySystems.modern.parkchunghwa} />
                  <TheoryCard name="조용헌 관점" badge="강호 인문학" desc="사주를 인문학적 서사와 강호의 지혜로 풀어내는 시각." body={report.theorySystems.modern.joyongheon} />
                  <TheoryCard name="박진여 관점" badge="카르마 리딩" desc="이번 생의 과제와 영적 성찰에 초점을 둔 해석." body={report.theorySystems.modern.parkjinyeo} />
                </div>
                <p className="text-[10px] text-stone-400 text-center">현대 3대 관점은 각 연구자의 공개된 관점을 참고해 AI가 재구성한 해석이며, 본인들의 감정이 아닙니다.</p>
              </div>
            </>
          )}

          {tab === "elements" && (
            <>
              <div>
                <h4 className="font-serif font-bold text-stone-800 text-sm mb-3">오행(五行) 분포 <span className="text-[11px] font-normal text-stone-500">— 여덟 글자(시각 모르면 여섯 글자) 기준</span></h4>
                <div className="flex w-full h-8 rounded-lg overflow-hidden border border-stone-300">
                  {ELEMENT_KEYS.filter((k) => m.elements[k] > 0).map((k) => (
                    <div key={k} className={`${ELEMENT_META[k].bg} h-full flex items-center justify-center text-[10px] text-white font-bold`} style={{ width: `${m.elements[k]}%` }}>
                      {m.elements[k] >= 10 ? `${ELEMENT_META[k].hanja} ${m.elements[k]}%` : ""}
                    </div>
                  ))}
                </div>
              </div>
              <div className="border border-stone-200 rounded-xl overflow-hidden bg-white shadow-sm">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-200 font-serif">
                      <th className="p-3">오행</th><th className="p-3 text-center">글자 수</th><th className="p-3 text-center">균형</th><th className="p-3">특징</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ELEMENT_KEYS.map((k) => {
                      const r = elementRating(m.elements[k]);
                      return (
                        <tr key={k} className="border-b border-stone-100">
                          <td className="p-3 font-black text-stone-800 whitespace-nowrap"><span className={`inline-block w-2.5 h-2.5 rounded-full mr-1.5 ${ELEMENT_META[k].bg}`} />{ELEMENT_META[k].label}</td>
                          <td className="p-3 text-center font-mono font-bold">{m.elementCounts[k]} <span className="text-stone-400">({m.elements[k]}%)</span></td>
                          <td className="p-3 text-center"><span className={`inline-block text-[10px] px-2 py-0.5 rounded font-bold whitespace-nowrap ${r.cls}`}>{r.text}</span></td>
                          <td className="p-3 text-stone-600 leading-relaxed font-serif">{ELEMENT_META[k].insight}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-stone-200 pt-5 flex flex-col gap-4">
                <h4 className="font-serif font-black text-[#B22222] text-sm">수리성명학 (姓名學)</h4>
                <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl text-xs space-y-3 font-serif leading-relaxed">
                  <p className="whitespace-pre-line"><strong>한자 뜻과 획수:</strong> {report.nameAnalysis.hanjaExplanation}</p>
                  <p className="border-t pt-3 whitespace-pre-line"><strong>음양·발음오행 조화:</strong> {report.nameAnalysis.yinYang}</p>
                </div>
                <div className="border border-stone-200 rounded-xl overflow-hidden bg-white shadow-sm">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 font-serif">
                        <th className="p-3">수리 4격</th><th className="p-3 text-center">길흉</th><th className="p-3">풀이</th>
                      </tr>
                    </thead>
                    <tbody>
                      {([["early", "초년운 원격(元格)"], ["youth", "청년운 형격(亨格)"], ["mature", "장년운 이격(利格)"], ["late", "말년운 정격(貞格)"]] as const).map(([k, t]) => {
                        const s = report.nameAnalysis.fourStages[k];
                        const good = s.score.includes("길") && !s.score.includes("흉");
                        return (
                          <tr key={k} className="border-b border-stone-100 align-top">
                            <td className="p-3"><div className="font-bold">{t}</div><div className="text-[10px] text-stone-500 font-serif mt-0.5">{s.name}</div></td>
                            <td className="p-3 text-center"><span className={`inline-block text-[10px] font-black px-2.5 py-0.5 rounded-full border ${good ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>{s.score}</span></td>
                            <td className="p-3 text-stone-600 leading-relaxed font-serif whitespace-pre-line">{s.meaning}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === "family" && (
            <>
              <h4 className="font-serif font-black text-stone-900 text-base text-center">육친운 & 배우자운</h4>
              <Card title="부모운 (父母運)" icon={<span>👨‍👩‍👦</span>}><Para>{report.detailedFortunes.family.parents}</Para></Card>
              <Card title="형제운 (兄弟運)" icon={<span>🤝</span>}><Para>{report.detailedFortunes.family.siblings}</Para></Card>
              <Card title="자녀운 (子女運)" icon={<span>👶</span>}><Para>{report.detailedFortunes.family.children}</Para></Card>
              <Card tone="rose" title="배우자운 및 결혼 생활" icon={<Heart className="w-4 h-4 text-rose-600" />}><Para>{report.detailedFortunes.family.marriage}</Para></Card>
            </>
          )}

          {tab === "detailed" && (
            <>
              <Card tone="amber" title="재물운 (財物運)" icon={<DollarSign className="w-4 h-4 text-amber-600" />}><Para>{report.detailedFortunes.financial}</Para></Card>
              <Card tone="rose" title="⚠️ 관재수 (官災數) — 시비, 송사, 보증, 계약 사기" icon={<Scale className="w-4 h-4 text-[#B22222]" />}><Para>{report.detailedFortunes.gwanjaesu}</Para></Card>
              <Card title="직업운 (천직 적성)" icon={<Briefcase className="w-4 h-4 text-emerald-600" />}>
                <Para>{report.detailedFortunes.career.explanation}</Para>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                    <div className="text-[11px] font-black text-emerald-800 mb-2">✅ 어울리는 직업</div>
                    <div className="flex flex-wrap gap-1.5">{report.detailedFortunes.career.suitable.map((j) => <span key={j} className="text-[11px] bg-white border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full">{j}</span>)}</div>
                  </div>
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-3">
                    <div className="text-[11px] font-black text-rose-800 mb-2">⛔ 피해야 할 직업</div>
                    <div className="flex flex-wrap gap-1.5">{report.detailedFortunes.career.unsuitable.map((j) => <span key={j} className="text-[11px] bg-white border border-rose-200 text-rose-800 px-2 py-0.5 rounded-full">{j}</span>)}</div>
                  </div>
                </div>
              </Card>
              <Card title="학업운 (學業運)" icon={<GraduationCap className="w-4 h-4 text-sky-700" />}><Para>{report.detailedFortunes.academic}</Para></Card>
              <Card title="손금 & 관상 판독" icon={<span>🌐</span>}>
                {(i.palmistryImage || i.physiognomyImage) && (
                  <div className="flex gap-3 mb-4">
                    {i.palmistryImage && <img src={i.palmistryImage} alt="손금 사진" className="w-24 h-24 object-cover rounded-lg border border-stone-200" />}
                    {i.physiognomyImage && <img src={i.physiognomyImage} alt="얼굴 사진" className="w-24 h-24 object-cover rounded-lg border border-stone-200" />}
                  </div>
                )}
                <div className="space-y-4">
                  <Para><strong>수상(손금):</strong>{"\n"}{report.palmAndFace.palmInterpretation}</Para>
                  <Para><strong>상학(관상):</strong>{"\n"}{report.palmAndFace.faceInterpretation}</Para>
                </div>
              </Card>
            </>
          )}

          {tab === "future" && (
            <>
              <div>
                <h4 className="font-serif font-bold text-stone-800 text-sm mb-1">대운표 ({m.daeunDirection} · 첫 대운까지 {m.daeunStart})</h4>
                <p className="text-[11px] text-stone-500 mb-3">나이는 만세력 관례에 따른 세는 나이입니다.</p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {m.daeun.map((d) => {
                    const now = d.startYear <= thisYear && thisYear <= d.endYear;
                    return (
                      <div key={d.startYear} className={`rounded-xl border p-2 text-center ${now ? "border-2 border-[#B22222] bg-rose-50/40" : "border-stone-200 bg-stone-50/60"}`}>
                        <div className="text-[10px] text-stone-500">{d.startAge}세 · {d.startYear}</div>
                        <div className="font-serif font-black text-lg text-stone-900">{d.ganZhi}</div>
                        <div className="text-[10px] text-stone-600">{d.hangul}{now && <span className="text-[#B22222] font-bold"> · 현재</span>}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <Card title="생애 대운의 흐름" icon={<TrendingUp className="w-4 h-4 text-stone-700" />}><Para>{report.futurePredictions.generalFlow}</Para></Card>
              <Card tone="amber" title={`가까운 미래: ${m.seun.map((s) => `${s.year} ${s.ganZhi}`).join(" · ")}`} icon={<Sparkles className="w-4 h-4 text-amber-600" />}><Para>{report.futurePredictions.nearFuture}</Para></Card>
              <Card title="🍀 개운 실천 목록">
                <ul className="space-y-2">
                  {report.futurePredictions.remedies.map((r) => (
                    <li key={r} className="flex gap-2 text-xs text-stone-700 font-serif leading-relaxed">
                      <input type="checkbox" className="mt-0.5 accent-[#B22222]" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card tone="rose" title="대강선사의 액막이 개운법과 인생 지침"><Para>{report.futurePredictions.preventionTip}</Para></Card>
            </>
          )}

          <button type="button" onClick={() => setReporting(true)} className="self-center text-[11px] text-rose-700 underline underline-offset-2 flex items-center gap-1">
            <Flag className="w-3 h-3" /> 문제가 있는 내용인가요? 이 결과 신고하기
          </button>
          <p className="text-[10px] text-stone-400 text-center border-t border-stone-100 pt-4">
            {report.model} · {new Date(report.createdAt).toLocaleString("ko-KR")} · 본 감정서는 오락과 자기성찰을 위한 참고 자료입니다.
          </p>
        </div>
      </div>
      {reporting && <ReportIssueDialog report={report} section={TABS.find(([k]) => k === tab)?.[1] ?? tab} onClose={() => setReporting(false)} />}
    </div>
  );
}
