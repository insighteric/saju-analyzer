// JSON 저장소: Vercel에서는 Blob(비공개), 내 컴퓨터에서는 data/ 폴더.
// 공유 감정서(shares/)와 결과 신고(reports/)를 담는다.
import fs from "fs";
import path from "path";
import { del, get, list, put } from "@vercel/blob";

const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const LOCAL_ROOT = path.join(process.cwd(), "data");

async function saveJson(key: string, json: string): Promise<void> {
  if (useBlob) {
    await put(key, json, { access: "private", contentType: "application/json", addRandomSuffix: false });
    return;
  }
  const file = path.join(LOCAL_ROOT, key);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, json, "utf-8");
}

async function loadJson(key: string): Promise<string | null> {
  if (useBlob) {
    const res = await get(key, { access: "private" });
    if (!res || res.statusCode !== 200) return null;
    return await new Response(res.stream).text();
  }
  const file = path.join(LOCAL_ROOT, key);
  return fs.existsSync(file) ? fs.readFileSync(file, "utf-8") : null;
}

export const saveShare = (id: string, json: string) => saveJson(`shares/${id}.json`, json);
export const loadShare = (id: string) => loadJson(`shares/${id}.json`);
export const saveReport = (id: string, json: string) => saveJson(`reports/${id}.json`, json);

/** 보관 기간이 지난 공유 감정서·신고를 지운다. 지운 개수를 돌려준다. */
export async function deleteOlderThan(days: number): Promise<number> {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  let removed = 0;
  if (useBlob) {
    for (const prefix of ["shares/", "reports/"]) {
      let cursor: string | undefined;
      do {
        const page = await list({ prefix, cursor, limit: 1000 });
        const old = page.blobs.filter((b) => new Date(b.uploadedAt).getTime() < cutoff).map((b) => b.url);
        if (old.length) await del(old);
        removed += old.length;
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
    }
    return removed;
  }
  for (const dir of ["shares", "reports"]) {
    const folder = path.join(LOCAL_ROOT, dir);
    if (!fs.existsSync(folder)) continue;
    for (const f of fs.readdirSync(folder)) {
      const file = path.join(folder, f);
      if (fs.statSync(file).mtimeMs < cutoff) { fs.unlinkSync(file); removed++; }
    }
  }
  return removed;
}
