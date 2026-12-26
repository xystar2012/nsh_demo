import { effect, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import {
  appendIfNew,
  clearClipboardHistory,
  fingerprintClipboard,
  formatRelative,
  loadClipboardHistory,
  removeEntry,
  restoreEntry,
  saveClipboardHistory,
  type ClipboardEntry,
} from "../store/clipboardHistory";

const KIND_LABEL: Record<ClipboardEntry["kind"], string> = {
  text: "文本",
  image: "图片",
  files: "文件",
};

export function ClipboardHistoryWidget() {
  const entries = signal<ClipboardEntry[]>([]);
  const monitoring = signal(true);
  const lastFp = signal("");
  const status = signal("");
  const busy = signal(false);

  effect(() => {
    void (async () => {
      const list = await loadClipboardHistory();
      entries.set(list);
      const fp = await fingerprintClipboard();
      if (list.length === 0 && fp !== "empty") {
        const seeded = await appendIfNew([], "__initial__");
        entries.set(seeded.list);
        lastFp.set(seeded.fp);
      } else {
        lastFp.set(fp);
      }
    })();
  });

  effect(() => {
    if (!monitoring()) return;
    let cancelled = false;
    const tick = async () => {
      if (cancelled || !monitoring()) return;
      const { list, fp } = await appendIfNew(entries(), lastFp());
      if (!cancelled) {
        entries.set(list);
        lastFp.set(fp);
      }
    };
    void tick();
    const timer = setInterval(() => void tick(), 1600);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  });

  const manualCapture = async () => {
    busy.set(true);
    status.set("");
    try {
      const before = entries().length;
      const { list, fp } = await appendIfNew(entries(), "");
      entries.set(list);
      lastFp.set(fp);
      status.set(
        list.length > before
          ? "已记录当前剪贴板"
          : "与最近一条相同或剪贴板为空",
      );
    } finally {
      busy.set(false);
    }
  };

  const onRestore = async (entry: ClipboardEntry) => {
    if (entry.kind === "files") {
      status.set("文件列表暂不支持写回，请在资源管理器中重新复制");
      return;
    }
    busy.set(true);
    try {
      await restoreEntry(entry);
      status.set("已写回系统剪贴板");
      lastFp.set("");
    } catch (e) {
      status.set(e instanceof Error ? e.message : "写回失败");
    } finally {
      busy.set(false);
    }
  };

  const onRemove = async (id: string) => {
    const next = removeEntry(entries(), id);
    entries.set(next);
    await saveClipboardHistory(next);
  };

  const onClear = async () => {
    entries.set([]);
    await clearClipboardHistory();
    status.set("历史已清空");
  };

  return (
    <View class="gap-3">
      <View class="flex-row flex-wrap items-center gap-2">
        <Button
          onPress={() => monitoring.update((v) => !v)}
          class="rounded-lg px-3 py-1.5 text-sm"
          classList={{
            "bg-primary text-primary-foreground": monitoring(),
            "bg-muted text-foreground": !monitoring(),
          }}
        >
          {monitoring() ? "监听中" : "已暂停监听"}
        </Button>
        <Button
          disabled={busy()}
          onPress={manualCapture}
          class="rounded-lg bg-secondary px-3 py-1.5 text-sm active:opacity-90"
        >
          <Text class="text-secondary-foreground">立即采集</Text>
        </Button>
        <Button
          disabled={entries().length === 0}
          onPress={onClear}
          class="rounded-lg px-3 py-1.5 text-sm text-destructive active:bg-destructive/10"
        >
          清空
        </Button>
      </View>
      <Text class="text-xs leading-5 text-muted-foreground">
        后台每 1.6 秒检测剪贴板变化（文本、图片、文件路径）。点击一条可写回剪贴板；图片需再次复制时系统可能提示权限。
      </Text>

      {entries().length === 0 ? (
        <View class="items-center rounded-xl border border-dashed border-border py-8">
          <Text class="text-sm text-muted-foreground">暂无记录，复制一些内容试试</Text>
        </View>
      ) : (
        <View class="max-h-64 gap-2">
          <Each of={entries()} key={(e) => e.id}>
            {(item) => (
              <View class="flex-row items-start gap-2 rounded-xl border border-border bg-muted/30 p-2">
                <Button
                  onPress={() => onRestore(item())}
                  class="min-w-0 flex-1 flex-row items-start gap-2 active:bg-muted/60"
                  accessibilityLabel={`恢复剪贴板 ${item().preview}`}
                >
                  <View class="rounded-md bg-background px-2 py-0.5">
                    <Text class="text-[10px] font-medium uppercase text-muted-foreground">
                      {KIND_LABEL[item().kind]}
                    </Text>
                  </View>
                  <View class="min-w-0 flex-1 gap-0.5">
                    <Text class="text-sm text-foreground" style={{ numberOfLines: 3 }}>
                      {item().preview}
                    </Text>
                    <Text class="text-[11px] text-muted-foreground">
                      {formatRelative(item().at)}
                    </Text>
                  </View>
                </Button>
                <Button
                  accessibilityLabel="删除"
                  onPress={() => void onRemove(item().id)}
                  class="rounded-lg px-2 py-1 text-xs text-muted-foreground active:bg-accent"
                >
                  ✕
                </Button>
              </View>
            )}
          </Each>
        </View>
      )}

      {status() ? <Text class="text-xs text-muted-foreground">{status()}</Text> : null}
    </View>
  );
}