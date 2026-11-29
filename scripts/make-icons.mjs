// 앱 아이콘 PNG 생성: node scripts/make-icons.mjs
import sharp from "sharp";
import fs from "fs";

const glyph = (size, pad) => {
  const inner = size - pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="#1c1917"/>
  <rect x="${pad + inner * 0.06}" y="${pad + inner * 0.06}" width="${inner * 0.88}" height="${inner * 0.88}" rx="${inner * 0.08}" fill="none" stroke="#cc9f4d" stroke-width="${inner * 0.025}"/>
  <rect x="${pad + inner * 0.1}" y="${pad + inner * 0.1}" width="${inner * 0.8}" height="${inner * 0.8}" rx="${inner * 0.06}" fill="none" stroke="#cc9f4d" stroke-width="${inner * 0.01}"/>
  <text x="50%" y="50%" dy="0.36em" text-anchor="middle" font-family="Batang, BatangChe, 'Malgun Gothic', serif" font-weight="700" font-size="${inner * 0.56}" fill="#e8c77a">命</text>
  <circle cx="${pad + inner * 0.8}" cy="${pad + inner * 0.2}" r="${inner * 0.045}" fill="#B22222"/>
</svg>`;
};

const out = [
  ["icon-192.png", 192, 0],
  ["icon-512.png", 512, 0],
  ["maskable-512.png", 512, 64], // 안드로이드 원형 마스크 안전 영역
  ["apple-touch-icon.png", 180, 0],
];
for (const [name, size, pad] of out) {
  await sharp(Buffer.from(glyph(size, pad))).png().toFile(`public/icons/${name}`);
}
await sharp(Buffer.from(glyph(512, 0))).resize(64, 64).png().toFile("public/favicon.png");
// Play 스토어 그래픽용 원본 (512x512)
fs.mkdirSync("store", { recursive: true });
await sharp(Buffer.from(glyph(512, 0))).png().toFile("store/play-icon-512.png");
console.log("icons done");
