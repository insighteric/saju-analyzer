// 공유 감정서 저장소: Vercel에서는 Blob(비공개), 내 컴퓨터에서는 data/shares 폴더.
import fs from "fs";
import path from "path";
import { get, put } from "@vercel/blob";

const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const LOCAL_DIR = path.join(process.cwd(), "data", "shares");

export async function saveShare(id: string, json: string): Promise<void> {
  if (useBlob) {
    await put(`shares/${id}.json`, json, { access: "private", contentType: "application/json", addRandomSuffix: false });
    return;
  }
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  fs.writeFileSync(path.join(LOCAL_DIR, `${id}.json`), json, "utf-8");
}

export async function loadShare(id: string): Promise<string | null> {
  if (useBlob) {
    const res = await get(`shares/${id}.json`, { access: "private" });
    if (!res || res.statusCode !== 200) return null;
    return await new Response(res.stream).text();
  }
  const file = path.join(LOCAL_DIR, `${id}.json`);
  return fs.existsSync(file) ? fs.readFileSync(file, "utf-8") : null;
}
