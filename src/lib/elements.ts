import type { ElementKey } from "../types";

export const ELEMENT_KEYS: ElementKey[] = ["wood", "fire", "earth", "metal", "water"];

export const ELEMENT_META: Record<ElementKey, { label: string; hanja: string; name: string; bg: string; text: string; chip: string; insight: string }> = {
  wood: {
    label: "木 (목)", hanja: "木", name: "나무", bg: "bg-emerald-600", text: "text-emerald-700",
    chip: "text-emerald-700 bg-emerald-50 border-emerald-300",
    insight: "의욕과 희망, 도약력을 주관합니다. 부족하면 지구력이 달리고, 많으면 독단적으로 부딪히기 쉽습니다.",
  },
  fire: {
    label: "火 (화)", hanja: "火", name: "불", bg: "bg-rose-600", text: "text-rose-700",
    chip: "text-rose-700 bg-rose-50 border-rose-300",
    insight: "화술, 적극성, 표현력을 주관합니다. 부족하면 차갑고 내성적이며, 많으면 다혈질로 쉽게 지칩니다.",
  },
  earth: {
    label: "土 (토)", hanja: "土", name: "흙", bg: "bg-amber-500", text: "text-amber-800",
    chip: "text-amber-700 bg-amber-50 border-amber-300",
    insight: "중재, 신뢰, 지키는 힘을 주관합니다. 부족하면 거처 변동이 잦고, 많으면 느리고 변화에 둔감합니다.",
  },
  metal: {
    label: "金 (금)", hanja: "金", name: "쇠", bg: "bg-zinc-400", text: "text-zinc-600",
    chip: "text-stone-600 bg-stone-100 border-stone-300",
    insight: "결단, 냉정, 실속을 주관합니다. 부족하면 맺고 끊음이 약하고, 많으면 냉정해 적이 생기기 쉽습니다.",
  },
  water: {
    label: "水 (수)", hanja: "水", name: "물", bg: "bg-sky-800", text: "text-sky-900",
    chip: "text-sky-800 bg-sky-50 border-sky-300",
    insight: "지혜, 유연함, 통찰을 주관합니다. 부족하면 정체되기 쉽고, 많으면 걱정과 생각이 지나칩니다.",
  },
};

export function elementRating(percent: number) {
  if (percent >= 35) return { text: "과다 ⚡", cls: "bg-rose-50 text-rose-700 border border-rose-200" };
  if (percent >= 15) return { text: "적정 🟢", cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" };
  if (percent > 0) return { text: "부족 ⚠️", cls: "bg-amber-50 text-amber-700 border border-amber-200" };
  return { text: "결핍 ❌", cls: "bg-stone-100 text-stone-500 border border-stone-200" };
}

/** 이미지 파일을 긴 변 1024px JPEG data URL로 줄인다 */
export function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("파일을 읽지 못했습니다."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("이미지를 열지 못했습니다."));
      img.onload = () => {
        const max = 1024;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const CHAR_ELEMENT_CLIENT: Record<string, ElementKey> = Object.fromEntries(
  ([["甲乙寅卯", "wood"], ["丙丁巳午", "fire"], ["戊己辰戌丑未", "earth"], ["庚辛申酉", "metal"], ["壬癸亥子", "water"]] as const).flatMap(
    ([chars, el]) => [...chars].map((c) => [c, el]),
  ),
);
