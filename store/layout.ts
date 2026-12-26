import { Storage } from "nsh";

export type WidgetKind =
  | "screenshot"
  | "calculator"
  | "timestamp"
  | "date"
  | "alarm"
  | "clock"
  | "clipboard";

export interface WidgetItem {
  id: string;
  kind: WidgetKind;
  pinned: boolean;
  /** Layout width in grid units (1–2). */
  span: 1 | 2;
}

const STORAGE_KEY = "toolbox.layout.v1";

const DEFAULT_WIDGETS: WidgetItem[] = [
  { id: "w-clock", kind: "clock", pinned: true, span: 1 },
  { id: "w-screenshot", kind: "screenshot", pinned: true, span: 2 },
  { id: "w-calculator", kind: "calculator", pinned: false, span: 1 },
  { id: "w-timestamp", kind: "timestamp", pinned: false, span: 1 },
  { id: "w-date", kind: "date", pinned: false, span: 1 },
  { id: "w-alarm", kind: "alarm", pinned: false, span: 1 },
  { id: "w-clipboard", kind: "clipboard", pinned: false, span: 2 },
];

export const WIDGET_META: Record<
  WidgetKind,
  { title: string; subtitle: string; accent: string; icon: string }
> = {
  clock: { title: "时钟", subtitle: "当前时间", accent: "#6366f1", icon: "⏱" },
  screenshot: { title: "截图", subtitle: "捕获屏幕", accent: "#0ea5e9", icon: "📷" },
  calculator: { title: "计算器", subtitle: "四则运算", accent: "#8b5cf6", icon: "🔢" },
  timestamp: { title: "时间戳", subtitle: "秒 / 毫秒互转", accent: "#f59e0b", icon: "⌛" },
  date: { title: "日期", subtitle: "日历与星期", accent: "#10b981", icon: "📅" },
  alarm: { title: "闹钟", subtitle: "到点提醒", accent: "#ef4444", icon: "⏰" },
  clipboard: { title: "剪贴板历史", subtitle: "查看与恢复", accent: "#ec4899", icon: "📋" },
};

function parseWidgets(raw: string | null): WidgetItem[] {
  if (!raw) return DEFAULT_WIDGETS;
  try {
    const data = JSON.parse(raw) as WidgetItem[];
    if (!Array.isArray(data) || data.length === 0) return DEFAULT_WIDGETS;
    const kinds = new Set(data.map((w) => w.kind));
    const merged = [...data];
    for (const def of DEFAULT_WIDGETS) {
      if (!kinds.has(def.kind)) merged.push(def);
    }
    return merged;
  } catch {
    return DEFAULT_WIDGETS;
  }
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePersist(widgets: WidgetItem[]) {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    void Storage.setItem(STORAGE_KEY, JSON.stringify(widgets));
  }, 280);
}

/** Sorted: pinned first, then stable order. */
export function sortWidgets(list: WidgetItem[]): WidgetItem[] {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return 0;
  });
}

export async function loadWidgets(): Promise<WidgetItem[]> {
  const saved = await Storage.getItem(STORAGE_KEY);
  return sortWidgets(parseWidgets(saved));
}

export function moveWidget(
  widgets: WidgetItem[],
  draggedId: string,
  targetId: string,
  after: boolean,
): WidgetItem[] {
  if (draggedId === targetId) return widgets;
  const next = [...widgets];
  const from = next.findIndex((w) => w.id === draggedId);
  const to = next.findIndex((w) => w.id === targetId);
  if (from < 0 || to < 0) return widgets;
  const [item] = next.splice(from, 1);
  let insertAt = to;
  if (from < to) insertAt -= 1;
  if (after) insertAt += 1;
  next.splice(insertAt, 0, item);
  const sorted = sortWidgets(next);
  schedulePersist(sorted);
  return sorted;
}

export function togglePin(widgets: WidgetItem[], id: string): WidgetItem[] {
  const next = widgets.map((w) => (w.id === id ? { ...w, pinned: !w.pinned } : w));
  const sorted = sortWidgets(next);
  schedulePersist(sorted);
  return sorted;
}

export function toggleSpan(widgets: WidgetItem[], id: string): WidgetItem[] {
  const next = widgets.map((w) =>
    w.id === id ? { ...w, span: (w.span === 1 ? 2 : 1) as 1 | 2 } : w,
  );
  schedulePersist(next);
  return next;
}