// Güncelleme akışı (masaüstü standardı §6): denetle → indiriliyor → yeniden başlat.
// Kaynak: GitHub Releases `latest.json` (tauri-plugin-updater, bkz. tauri.conf.json).
import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { isTauriRuntime } from "./api/tauri";

export type UpdateState =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "none" }
  | { kind: "available"; version: string }
  | { kind: "downloading"; version: string; percent: number | null }
  | { kind: "ready"; version: string }
  | { kind: "error"; message: string };

/** Sürüm metinlerinde «v» öneki yok. */
export const sade = (v: string): string => v.replace(/^v/i, "");

const DAY_MS = 24 * 60 * 60 * 1000;
export const gunGectiMi = (last: number, now = Date.now()): boolean => !last || now - last >= DAY_MS;

let pending: Update | null = null;

/** Yeni sürüm var mı? Yoksa null. Tauri dışında (tarayıcı önizleme) hep null. */
export async function checkForUpdate(): Promise<{ version: string } | null> {
  if (!isTauriRuntime()) return null;
  const u = await check();
  pending = u;
  return u ? { version: sade(u.version) } : null;
}

/** Bekleyen güncellemeyi indirip kurar; yeniden başlatma ayrı adımdır (restart). */
export async function downloadAndInstall(onPercent: (p: number | null) => void): Promise<void> {
  if (!pending) throw new Error("no-pending-update");
  let total = 0;
  let got = 0;
  await pending.downloadAndInstall((ev) => {
    if (ev.event === "Started") total = ev.data.contentLength ?? 0;
    else if (ev.event === "Progress") {
      got += ev.data.chunkLength;
      onPercent(total ? Math.min(100, Math.round((got / total) * 100)) : null);
    } else if (ev.event === "Finished") onPercent(100);
  });
}

export const restart = (): Promise<void> => relaunch();
