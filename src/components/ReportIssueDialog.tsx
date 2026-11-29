// AI가 만든 결과를 앱 안에서 운영자에게 신고하는 창 (Google Play AI 생성 콘텐츠 정책)
import { useEffect, useState } from "react";
import { Flag, X } from "lucide-react";
import type { DestinyReport } from "../types";

const REASONS: [string, string][] = [
  ["offensive", "불쾌하거나 모욕적인 내용"],
  ["harmful", "위험하거나 해로운 조언"],
  ["inaccurate", "사실과 다르거나 이상한 내용"],
  ["privacy", "개인정보 관련 문제"],
  ["other", "기타"],
];

export default function ReportIssueDialog({ report, section, onClose }: { report: DestinyReport; section: string; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async () => {
    setState("sending");
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, detail, section, report: { ...report, inputs: undefined } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setState("done");
    } catch (e: any) {
      setError(e.message || "신고를 보내지 못했습니다.");
      setState("error");
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="report-title" className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 id="report-title" className="font-serif font-bold text-stone-900 flex items-center gap-2">
            <Flag className="w-4 h-4 text-[#B22222]" /> 이 결과 신고하기
          </h3>
          <button onClick={onClose} aria-label="닫기" className="text-stone-400 hover:text-stone-700"><X className="w-5 h-5" /></button>
        </div>

        {state === "done" ? (
          <div className="text-sm text-stone-700 leading-relaxed">
            <p className="font-bold text-emerald-700 mb-2">신고가 접수되었습니다.</p>
            <p>보내 주신 내용은 AI 결과를 개선하는 데 쓰입니다. 이름·생년월일·사진은 신고에 포함되지 않습니다.</p>
            <button onClick={onClose} className="mt-5 w-full bg-stone-900 text-white text-sm font-bold py-2.5 rounded-xl">닫기</button>
          </div>
        ) : (
          <>
            <p className="text-xs text-stone-500 mb-3">현재 보고 있는 탭: <strong>{section}</strong></p>
            <fieldset className="flex flex-col gap-2 mb-4">
              <legend className="text-xs font-bold text-stone-700 mb-1.5">신고 사유</legend>
              {REASONS.map(([value, label]) => (
                <label key={value} className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg border cursor-pointer ${reason === value ? "border-[#B22222] bg-rose-50" : "border-stone-200"}`}>
                  <input type="radio" name="reason" value={value} checked={reason === value} onChange={() => setReason(value)} />
                  {label}
                </label>
              ))}
            </fieldset>
            <label className="block text-xs font-bold text-stone-700 mb-1.5" htmlFor="report-detail">자세한 내용 (선택)</label>
            <textarea
              id="report-detail"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="어떤 부분이 문제였는지 적어 주세요."
              className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#B22222]"
            />
            {state === "error" && <p className="text-xs text-red-700 mt-2">{error}</p>}
            <button
              onClick={submit}
              disabled={!reason || state === "sending"}
              className="mt-4 w-full bg-[#B22222] disabled:bg-stone-300 text-white text-sm font-bold py-2.5 rounded-xl"
            >
              {state === "sending" ? "보내는 중..." : "신고 보내기"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
