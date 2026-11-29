import { useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { compressImage } from "../lib/elements";

interface Props {
  title: string;
  hint: string;
  accent: "emerald" | "amber";
  image?: string;
  onImage: (dataUrl: string | undefined) => void;
  note: string;
  notePlaceholder: string;
  onNote: (v: string) => void;
}

export default function ImageUpload({ title, hint, accent, image, onImage, note, notePlaceholder, onNote }: Props) {
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const ring = accent === "emerald" ? "border-emerald-400 bg-emerald-950/20" : "border-amber-400 bg-amber-950/20";
  const done = accent === "emerald" ? "text-emerald-400" : "text-amber-400";

  const take = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return alert("이미지 파일만 올릴 수 있습니다.");
    try {
      onImage(await compressImage(file));
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="bg-stone-900 text-stone-100 p-5 rounded-2xl border border-gold-300 flex flex-col gap-3">
      <label className="block text-xs font-bold text-gold-300 font-serif tracking-wider">📸 {title}</label>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); take(e.dataTransfer.files?.[0]); }}
        onClick={() => input.current?.click()}
        className={`border-2 border-dashed rounded-xl p-5 flex items-center justify-center cursor-pointer transition-all ${
          dragging ? ring : "border-stone-700 bg-stone-950 hover:border-gold-400/40"
        }`}
      >
        <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => take(e.target.files?.[0])} />
        {image ? (
          <div className="flex items-center gap-4 w-full">
            <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-stone-700 shrink-0">
              <img src={image} alt={title} className="w-full h-full object-cover" />
              <button
                type="button"
                title="사진 삭제"
                onClick={(e) => { e.stopPropagation(); onImage(undefined); if (input.current) input.current.value = ""; }}
                className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white rounded-full p-1"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className={`text-xs font-semibold ${done}`}>사진 등록 완료 · 클릭하면 바꿀 수 있습니다</div>
          </div>
        ) : (
          <div className="text-center flex flex-col items-center py-1">
            <Upload className="w-6 h-6 text-stone-500 mb-2" />
            <p className="text-xs font-semibold text-stone-300">{hint}</p>
            <p className="text-[10px] text-stone-500 mt-1">선택 사항 · 사진은 분석에만 쓰이며 서버에 저장하거나 공유 링크에 넣지 않습니다</p>
          </div>
        )}
      </div>
      <textarea
        value={note}
        onChange={(e) => onNote(e.target.value)}
        placeholder={notePlaceholder}
        rows={2}
        className="w-full bg-stone-950 border border-stone-700 rounded-lg px-3 py-2 text-xs text-stone-200 placeholder:text-stone-500 outline-none focus:border-gold-400"
      />
    </div>
  );
}
