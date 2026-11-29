import { RefreshCw, Sparkles, User } from "lucide-react";
import type { DestinyFormInputs } from "../types";
import ImageUpload from "./ImageUpload";

const MBTI = ["모름", "ENFJ", "ENFP", "ENTJ", "ENTP", "INFJ", "INFP", "INTJ", "INTP", "ESTJ", "ESTP", "ESFJ", "ESFP", "ISTJ", "ISTP", "ISFJ", "ISFP"];
const THIS_YEAR = new Date().getFullYear();

const select = "w-full bg-stone-50 border border-stone-300 rounded-lg p-2 text-xs focus:ring-1 focus:ring-[#B22222] outline-none";
const label = "block text-xs font-bold text-stone-700 mb-1.5";

interface Props {
  form: DestinyFormInputs;
  set: <K extends keyof DestinyFormInputs>(k: K, v: DestinyFormInputs[K]) => void;
  loading: boolean;
  progress: string | null;
  error: string | null;
  onSubmit: () => void;
  accessCode: string | null; // null이면 접근 코드가 필요 없는 서버
  onAccessCode: (v: string) => void;
}

function Toggle<T extends string>({ value, options, onChange }: { value: T; options: [T, string, string][]; onChange: (v: T) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1 bg-stone-100 p-1 rounded-lg">
      {options.map(([v, text, active]) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`py-1 text-center text-xs font-bold rounded ${value === v ? active : "text-stone-500"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export default function InputForm({ form, set, loading, progress, error, onSubmit, accessCode, onAccessCode }: Props) {
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSubmit(); }}
      className="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm flex flex-col gap-6"
    >
      <div className="flex items-center gap-2 border-b-2 border-stone-800 pb-3">
        <Sparkles className="w-5 h-5 text-[#B22222]" />
        <h2 className="font-serif text-lg font-bold">감정 대상자 정보 입력</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={label}>이름 (실명 한글)</label>
          <div className="relative">
            <User className="absolute left-3 top-2.5 w-4 h-4 text-stone-400" />
            <input
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="예: 강영자"
              className="w-full bg-stone-50 border border-stone-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-1 focus:ring-[#B22222] outline-none"
            />
          </div>
        </div>
        <div>
          <label className={label}>이름 한자 (선택)</label>
          <input
            value={form.nameHanja}
            onChange={(e) => set("nameHanja", e.target.value)}
            placeholder="예: 姜 榮 子 (성 강, 꽃부리 영, 아들 자)"
            className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-[#B22222] outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
        <div className="sm:col-span-8 grid grid-cols-3 gap-2">
          <div>
            <label className={label}>출생년도</label>
            <select value={form.year} onChange={(e) => set("year", +e.target.value)} className={select}>
              {Array.from({ length: 111 }, (_, i) => THIS_YEAR - i).map((y) => <option key={y} value={y}>{y}년</option>)}
            </select>
          </div>
          <div>
            <label className={label}>출생월</label>
            <select value={form.month} onChange={(e) => set("month", +e.target.value)} className={select}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{m}월</option>)}
            </select>
          </div>
          <div>
            <label className={label}>출생일</label>
            <select value={form.day} onChange={(e) => set("day", +e.target.value)} className={select}>
              {Array.from({ length: form.calendarType === "lunar" ? 30 : 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}일</option>)}
            </select>
          </div>
        </div>
        <div className="sm:col-span-4">
          <label className={label}>양력 / 음력</label>
          <Toggle
            value={form.calendarType}
            onChange={(v) => set("calendarType", v)}
            options={[["solar", "🌞 양력", "bg-white text-stone-950 shadow-sm"], ["lunar", "🌙 음력", "bg-[#B22222] text-white shadow-sm"]]}
          />
        </div>
      </div>
      {form.calendarType === "lunar" && (
        <label className="flex items-center gap-2 text-xs text-stone-700 -mt-3">
          <input type="checkbox" checked={form.isLeapMonth} onChange={(e) => set("isLeapMonth", e.target.checked)} />
          윤달에 태어났습니다
        </label>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className={label}>태어난 시각</label>
          <div className="flex gap-1">
            <select
              value={form.hour === null ? "unknown" : form.hour}
              onChange={(e) => set("hour", e.target.value === "unknown" ? null : +e.target.value)}
              className={select}
            >
              <option value="unknown">모름 (삼주 분석)</option>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{h}시</option>)}
            </select>
            {form.hour !== null && (
              <select value={form.minute} onChange={(e) => set("minute", +e.target.value)} className={`${select} w-20`}>
                {Array.from({ length: 12 }, (_, i) => i * 5).map((m) => <option key={m} value={m}>{m}분</option>)}
              </select>
            )}
          </div>
        </div>
        <div>
          <label className={label}>성별</label>
          <Toggle
            value={form.gender}
            onChange={(v) => set("gender", v)}
            options={[["male", "건명 (남)", "bg-stone-900 text-white shadow-sm"], ["female", "곤명 (여)", "bg-stone-900 text-white shadow-sm"]]}
          />
        </div>
        <div>
          <label className={label}>MBTI 유형</label>
          <select value={form.mbti} onChange={(e) => set("mbti", e.target.value)} className={`${select} font-bold text-[#B22222]`}>
            {MBTI.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {form.hour !== null && (
        <details className="text-xs text-stone-600 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 -mt-2">
          <summary className="cursor-pointer font-bold text-stone-700">시주 계산 방식 (고급)</summary>
          <div className="flex flex-col gap-2 mt-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.useSolarTime} onChange={(e) => set("useSolarTime", e.target.checked)} />
              서울 진태양시 보정 (시계 시각에서 약 32분 빼기, 대부분의 만세력 방식)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.ziHourRule === "split"} onChange={(e) => set("ziHourRule", e.target.checked ? "split" : "joined")} />
              야자시·조자시 구분 (23시대 출생이면 일주를 다음날로 넘기지 않음)
            </label>
            <p className="text-[11px] text-stone-500">서머타임 시기(1948~60, 1987~88년)와 옛 표준시(1954~61년)는 자동으로 보정합니다.</p>
          </div>
        </details>
      )}

      <div>
        <label className="block text-xs font-bold text-stone-800 mb-2 font-serif">🖐️ 손금</label>
        <ImageUpload
          title="손금 사진 (주로 쓰는 손바닥)"
          hint="손바닥 사진을 끌어다 놓거나 클릭해 올리세요"
          accent="emerald"
          image={form.palmistryImage}
          onImage={(v) => set("palmistryImage", v)}
          note={form.palmistryNote}
          onNote={(v) => set("palmistryNote", v)}
          notePlaceholder="사진 대신(또는 함께) 특징을 적어도 됩니다. 예: 생명선이 길고 굵음, 운명선이 뚜렷함"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-stone-800 mb-2 font-serif">👤 관상</label>
        <ImageUpload
          title="얼굴 정면 사진"
          hint="얼굴 정면 사진을 끌어다 놓거나 클릭해 올리세요"
          accent="amber"
          image={form.physiognomyImage}
          onImage={(v) => set("physiognomyImage", v)}
          note={form.physiognomyNote}
          onNote={(v) => set("physiognomyNote", v)}
          notePlaceholder="예: 이마가 넓고 높음, 코가 곧고 콧방울이 두툼함, 턱이 둥글고 살집이 있음"
        />
      </div>

      {accessCode !== null && (
        <div>
          <label className={label}>🔑 접근 코드</label>
          <input
            type="password"
            required
            value={accessCode}
            onChange={(e) => onAccessCode(e.target.value)}
            placeholder="운영자에게 받은 접근 코드"
            className="w-full bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-[#B22222] outline-none"
          />
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-[#B22222] text-white hover:bg-rose-900 font-serif font-bold py-4 px-6 rounded-xl transition-all shadow-md active:scale-[0.98] disabled:bg-stone-400 flex items-center justify-center gap-3"
      >
        {loading ? (
          <>
            <RefreshCw className="w-5 h-5 animate-spin text-amber-200" />
            <span>{progress ?? "사주 원국을 세우는 중..."}</span>
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5 text-amber-300" />
            <span>사주·성명학·손금·관상·MBTI 종합 통변 시작</span>
          </>
        )}
      </button>
      {!loading && (
        <p className="text-[11px] text-stone-500 text-center -mt-3 leading-relaxed">
          분석을 시작하면 입력한 정보와 사진이 AI 해석을 위해 Anthropic(미국)으로 전송됩니다.{" "}
          <a href="/privacy.html" target="_blank" rel="noopener" className="underline text-stone-700">개인정보처리방침</a>
        </p>
      )}
      {loading && (
        <p className="text-[11px] text-stone-500 text-center -mt-3">
          Claude가 긴 통변서를 쓰는 중입니다. 보통 2~5분 걸립니다. 창을 닫지 마세요.
        </p>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-xl p-4 leading-relaxed font-serif">
          ⚠️ {error}
        </div>
      )}
    </form>
  );
}
