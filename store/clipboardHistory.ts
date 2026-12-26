import { Clipboard, type ClipboardImage } from "nsh";
import { Storage } from "nsh";

export type ClipboardEntryKind = "text" | "image" | "files";

export interface ClipboardEntry {
  id: string;
  at: number;
  kind: ClipboardEntryKind;
  /** Short line for the list. */
  preview: string;
  text?: string;
  imageUrl?: string;
  files?: string[];
}

const KEY = "toolbox.clipboard-history.v1";
const MAX = 48;

let nextId = 1;

function previewText(text: string) {
  const one = text.replace(/\s+/g, " ").trim();
  if (one.length <= 120) return one;
  return `${one.slice(0, 117)}…`;
}

function fileName(path: string) {
  return path.replace(/^.*[\\/]/, "");
}

function dedupePush(list: ClipboardEntry[], entry: ClipboardEntry): ClipboardEntry[] {
  const head = list[0];
  if (head && head.kind === entry.kind) {
    if (entry.kind === "text" && head.text === entry.text) return list;
    if (entry.kind === "image" && head.imageUrl === entry.imageUrl) return list;
    if (
      entry.kind === "files" &&
      head.files?.length === entry.files?.length &&
      head.files?.every((f, i) => f === entry.files![i])
    ) {
      return list;
    }
  }
  return [entry, ...list].slice(0, MAX);
}

export async function loadClipboardHistory(): Promise<ClipboardEntry[]> {
  const raw = await Storage.getItem(KEY);
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as ClipboardEntry[];
    if (!Array.isArray(data)) return [];
    for (const e of data) {
      const n = Number(e.id.replace(/\D/g, ""));
      if (n >= nextId) nextId = n + 1;
    }
    return data;
  } catch {
    return [];
  }
}

async function persist(list: ClipboardEntry[]) {
  await Storage.setItem(KEY, JSON.stringify(list));
}

export async function clearClipboardHistory() {
  await Storage.removeItem(KEY);
}

export function removeEntry(list: ClipboardEntry[], id: string) {
  return list.filter((e) => e.id !== id);
}

export async function saveClipboardHistory(list: ClipboardEntry[]) {
  await persist(list);
}

/** Snapshot of the system clipboard as one history entry, or null if empty / unchanged outside caller. */
export async function captureClipboardEntry(): Promise<ClipboardEntry | null> {
  const [hasText, hasImage, files] = await Promise.all([
    Clipboard.hasText(),
    Clipboard.hasImage(),
    Clipboard.readFiles(),
  ]);

  if (hasImage) {
    let image: ClipboardImage | null = null;
    try {
      image = await Clipboard.readImage();
    } catch {
      image = null;
    }
    if (image) {
      const size = image.size;
      return {
        id: `c${nextId++}`,
        at: Date.now(),
        kind: "image",
        preview: `图片 ${size.width}×${size.height}`,
        imageUrl: image.url,
      };
    }
  }

  if (files.length > 0) {
    const names = files.map(fileName);
    return {
      id: `c${nextId++}`,
      at: Date.now(),
      kind: "files",
      preview: names.length === 1 ? names[0]! : `${names[0]!} 等 ${names.length} 项`,
      files: [...files],
    };
  }

  if (hasText) {
    const text = await Clipboard.readText();
    if (!text) return null;
    return {
      id: `c${nextId++}`,
      at: Date.now(),
      kind: "text",
      preview: previewText(text),
      text,
    };
  }

  return null;
}

export function entryFingerprint(entry: ClipboardEntry): string {
  switch (entry.kind) {
    case "text":
      return `t:${entry.text ?? ""}`;
    case "image":
      return `i:${entry.imageUrl ?? ""}`;
    case "files":
      return `f:${(entry.files ?? []).join("\0")}`;
  }
}

export async function fingerprintClipboard(): Promise<string> {
  const entry = await captureClipboardEntry();
  return entry ? entryFingerprint(entry) : "empty";
}

export async function appendIfNew(
  list: ClipboardEntry[],
  fp: string,
): Promise<{ list: ClipboardEntry[]; fp: string }> {
  const entry = await captureClipboardEntry();
  const nextFp = entry ? entryFingerprint(entry) : "empty";
  if (!entry || nextFp === fp) return { list, fp: nextFp };
  const next = dedupePush(list, entry);
  if (next !== list) await persist(next);
  return { list: next, fp: nextFp };
}

export async function restoreEntry(entry: ClipboardEntry) {
  switch (entry.kind) {
    case "text":
      if (entry.text !== undefined) await Clipboard.writeText(entry.text);
      break;
    case "image":
      if (entry.imageUrl) await Clipboard.writeImage(entry.imageUrl);
      break;
    case "files":
      break;
  }
}

export function formatRelative(at: number) {
  const sec = Math.floor((Date.now() - at) / 1000);
  if (sec < 5) return "刚刚";
  if (sec < 60) return `${sec} 秒前`;
  if (sec < 3600) return `${Math.floor(sec / 60)} 分钟前`;
  if (sec < 86_400) return `${Math.floor(sec / 3600)} 小时前`;
  return new Date(at).toLocaleString("zh-CN", { hour12: false });
}