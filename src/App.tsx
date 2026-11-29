import { useEffect, useState } from "react";
import { History, RefreshCw, Sparkles, UserCheck } from "lucide-react";
import type { AnalyzeEvent, DestinyFormInputs, DestinyReport, ManseResult } from "./types";
import InputForm from "./components/InputForm";
import ReportView from "./components/ReportView";
import { downloadReportDoc } from "./lib/exportDoc";

const HISTORY_KEY = "destiny_history_v2";

const INITIAL: DestinyFormInputs = {
  name: "", nameHanja: "", year: 1988, month: 5, day: 15, calendarType: "solar", isLeapMonth: false,
  hour: null, minute: 0, gender: "female", mbti: "모름", useSolarTime: true, ziHourRule: "joined",
  palmistryNote: "", physiognomyNote: "",
};

const PRESET: DestinyFormInputs = {
  ...INITIAL, name: "강영자", nameHanja: "姜 榮 子 (성 강, 꽃부리 영, 아들 자)", year: 1962, month: 8, day: 12,
  calendarType: "lunar", gender: "female", mbti: "ENFJ",
  palmistryNote: "생명선이 길고 굵음, 두뇌선이 곧고 뚜렷함, 감정선이 높게 휘어 있음, 운명선이 곧게 뻗음",
  physiognomyNote: "이마가 넓고 높음, 눈이 길고 날카로움, 코가 곧고 반듯함, 입술이 도톰함, 귀가 크고 두툼함, 턱이 둥글고 살집이 있음",
};

function loadHistory(): DestinyReport[] {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { return []; }
}
function saveHistory(list: DestinyReport[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch {
    // 저장 공간이 모자라면 사진을 빼고 저장
    const slim = list.map((r) => ({ ...r, inputs: { ...r.inputs, palmistryImage: undefined, physiognomyImage: undefined } }));
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(slim)); } catch { /* 포기 */ }
  }
}

export default function App() {
  const [form, setForm] = useState<DestinyFormInputs>(INITIAL);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<DestinyReport | null>(null);
  const [pendingManse, setPendingManse] = useState<ManseResult | null>(null);
  const [history, setHistory] = useState<DestinyReport[]>([]);
  const [shared, setShared] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [codeRequired, setCodeRequired] = useState(false);
  const [accessCode, setAccessCode] = useState(() => localStorage.getItem("access_code") || "");

  const set = <K extends keyof DestinyFormInputs>(k: K, v: DestinyFormInputs[K]) => setForm((f) => ({ ...f, [k]: v }));
  const scrollToReport = () => setTimeout(() => document.getElementById("report-view")?.scrollIntoView({ behavior: "smooth" }), 150);

  useEffect(() => {
    setHistory(loadHistory());
    fetch("/api/health").then((r) => r.json()).then((h) => setCodeRequired(Boolean(h.accessCodeRequired))).catch(() => {});
    const id = new URLSearchParams(location.search).get("share");
    if (!id) return;
    setLoading(true);
    fetch(`/api/destiny/share/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error);
        return r.json();
      })
      .then((data: DestinyReport) => { setReport(data); setShared(true); scrollToReport(); })
      .catch((e) => setError(e.message || "공유된 감정서를 불러오지 못했습니다."))
      .finally(() => setLoading(false));
  }, []);

  const analyze = async () => {
    setLoading(true);
    setError(null);
    setProgress(null);
    setPendingManse(null);
    try {
      localStorage.setItem("access_code", accessCode);
      const res = await fetch("/api/destiny/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-access-code": accessCode },
        body: JSON.stringify(form),
      });
      if (!res.body) throw new Error("서버 응답이 없습니다.");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let manse: ManseResult | null = null;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line) as AnalyzeEvent;
          if (ev.type === "manse") {
            manse = ev.manse;
            setPendingManse(ev.manse);
            setProgress("사주 원국 완성 · Claude가 통변서를 쓰기 시작합니다...");
          } else if (ev.type === "progress") {
            setProgress(`Claude가 통변서를 쓰는 중... (${ev.chars.toLocaleString()}자)`);
          } else if (ev.type === "error") {
            throw new Error(ev.error);
          } else if (ev.type === "done" && manse) {
            const r: DestinyReport = { ...ev.result, id: Date.now().toString(), createdAt: new Date().toISOString(), model: ev.model, inputs: { ...form }, manse };
            setReport(r);
            setPendingManse(null);
            const next = [r, ...history.filter((h) => h.id !== r.id)].slice(0, 10);
            setHistory(next);
            saveHistory(next);
            scrollToReport();
          }
        }
      }
    } catch (e: any) {
      setError(e.message || "분석 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const share = async () => {
    if (!report) return;
    setSharing(true);
    try {
      const res = await fetch("/api/destiny/share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(report) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await navigator.clipboard.writeText(`${location.origin}/?share=${data.shareId}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 5000);
    } catch (e: any) {
      alert(`공유 링크를 만들지 못했습니다: ${e.message}`);
    } finally {
      setSharing(false);
    }
  };

  const leaveShared = () => {
    setShared(false);
    setReport(null);
    window.history.pushState({}, "", location.pathname);
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8] text-[#1A1A1A] font-sans antialiased">
      <div className="hidden lg:block fixed inset-4 pointer-events-none border-4 border-double border-amber-300/40 z-50 rounded" />

      <header className="max-w-6xl mx-auto px-4 pt-10 pb-6 border-b-2 border-black/80 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs bg-[#B22222] text-white px-2 py-0.5 font-bold tracking-widest rounded-sm">UNIFIED DESTINY LAB v3</span>
            <span className="text-[10px] text-stone-500 tracking-wider">정통 오행학 & 상학 융합 · Claude</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight font-serif text-stone-900">
            사주대백과 <span className="font-light text-xl md:text-2xl text-stone-500 ml-2">五行 & 融合 命理學</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => { setForm(PRESET); setError(null); }}
            className="group flex items-center gap-2 px-3.5 py-2 bg-stone-900 text-stone-50 rounded-lg text-xs font-semibold hover:bg-[#B22222] transition-all shadow-md"
          >
            <UserCheck className="w-3.5 h-3.5 text-amber-400 group-hover:text-white" />
            <span>강영자 님(1962년 음력) 예시 불러오기</span>
          </button>
          {history.length > 0 && (
            <div className="text-xs text-stone-500 font-semibold bg-stone-100 border border-stone-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
              <History className="w-3 h-3" /> 기록 {history.length}건
            </div>
          )}
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-4">
        <p className="text-stone-600 text-xs md:text-sm leading-relaxed max-w-4xl">
          <strong>사주명리학</strong>, <strong>수리성명학</strong>, <strong>손금과 관상</strong>, <strong>MBTI</strong>를 한데 엮은 종합 감정서입니다.
          사주 네 기둥과 대운은 만세력 계산으로 정확히 세우고, 해석은 Claude가 길흉을 포장 없이 풀어 드립니다.
        </p>
      </div>

      <main className="max-w-6xl mx-auto px-4 pb-20 grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6">
        <section className="lg:col-span-5 flex flex-col gap-8">
          {shared && report ? (
            <div className="bg-stone-900 text-stone-100 rounded-3xl p-6 shadow-xl flex flex-col gap-5 text-center items-center">
              <div className="w-14 h-14 rounded-full bg-amber-400/10 border-2 border-amber-400 flex items-center justify-center text-amber-400"><Sparkles className="w-7 h-7" /></div>
              <div>
                <span className="text-[10px] bg-amber-400/10 text-amber-300 px-2.5 py-1 rounded font-serif font-black tracking-widest">SHARED REPORT</span>
                <h2 className="font-serif text-2xl font-bold mt-2">공유받은 감정서</h2>
              </div>
              <p className="text-xs text-stone-300">
                <strong className="text-amber-400 text-sm">“{report.inputs.name}”</strong> 님의 종합 감정서를 보고 계십니다.
              </p>
              <button type="button" onClick={leaveShared} className="w-full bg-[#B22222] hover:bg-rose-900 text-white font-serif font-bold text-sm py-4 rounded-xl flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 text-amber-200" /> 나도 분석해 보기
              </button>
            </div>
          ) : (
            <InputForm
              form={form}
              set={set}
              loading={loading}
              progress={progress}
              error={error}
              onSubmit={analyze}
              accessCode={codeRequired ? accessCode : null}
              onAccessCode={setAccessCode}
            />
          )}

          {history.length > 0 && (
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm">
              <h3 className="font-serif font-bold text-stone-800 mb-4 flex items-center gap-2 border-b pb-2">
                <History className="w-4 h-4 text-stone-400" /> 최근 감정 기록
              </h3>
              <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                {history.map((h) => (
                  <div
                    key={h.id}
                    onClick={() => { setReport(h); setForm(h.inputs); setShared(false); scrollToReport(); }}
                    className={`cursor-pointer p-3 rounded-xl border text-xs flex justify-between items-center ${report?.id === h.id ? "border-[#B22222] bg-rose-50/50" : "border-stone-100 hover:bg-stone-50"}`}
                  >
                    <div>
                      <div className="font-bold"><span className="text-sm">{h.inputs.name}</span> <span className="text-[10px] text-stone-400">{h.inputs.gender === "female" ? "여" : "남"} / {h.inputs.mbti}</span></div>
                      <div className="text-[10px] text-stone-500">{h.inputs.year}.{h.inputs.month}.{h.inputs.day} ({h.inputs.calendarType === "lunar" ? "음력" : "양력"})</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-serif font-semibold">{h.manse.pillars.day.hanja} 일주</span>
                      <button
                        title="기록 삭제"
                        className="text-stone-300 hover:text-red-600 p-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          const next = history.filter((x) => x.id !== h.id);
                          setHistory(next);
                          saveHistory(next);
                          if (report?.id === h.id) setReport(null);
                        }}
                      >✕</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-7 flex flex-col gap-6" id="report-view">
          {report ? (
            <ReportView key={report.id} report={report} onDownload={() => downloadReportDoc(report)} onShare={share} sharing={sharing} copied={copied} />
          ) : (
            <div className="bg-white border-2 border-dashed border-stone-300 rounded-3xl p-10 text-center flex flex-col items-center justify-center min-h-[480px]">
              {pendingManse ? (
                <>
                  <span className="text-[10px] text-amber-600 font-bold tracking-widest">만세력 계산 완료</span>
                  <div className="font-serif text-4xl font-black tracking-[0.3em] text-stone-900 my-4">
                    {[pendingManse.pillars.time, pendingManse.pillars.day, pendingManse.pillars.month, pendingManse.pillars.year].map((p) => p?.hanja ?? "□□").join(" ")}
                  </div>
                  <p className="text-xs text-stone-500">시 · 일 · 월 · 년 — {pendingManse.dayMaster} 일간</p>
                  <p className="text-xs text-stone-500 mt-6 flex items-center gap-2"><RefreshCw className="w-3.5 h-3.5 animate-spin" /> {progress}</p>
                </>
              ) : (
                <>
                  <div className="font-serif text-5xl text-stone-200 mb-4">命</div>
                  <h3 className="font-serif text-2xl font-black text-stone-800 mb-2">종합 통변 대기 중</h3>
                  <p className="text-xs text-stone-500 max-w-sm leading-relaxed">왼쪽에 정보를 넣고 통변 시작을 누르면, 사주 원국부터 대운·개운법까지 담은 감정서가 이곳에 펼쳐집니다.</p>
                </>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="max-w-6xl mx-auto px-4 pb-10 text-center text-[11px] text-stone-400">
        통합 명리 운세 분석기 · 오락과 자기성찰을 위한 참고 자료이며 의료·법률·투자 판단의 근거가 아닙니다.
        <br />
        <a href="/privacy.html" className="underline">개인정보처리방침</a>
      </footer>
    </div>
  );
}
