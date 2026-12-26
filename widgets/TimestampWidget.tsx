import { effect, signal, Text, View } from "nsh";
import { Clipboard } from "nsh";
import { Button, Input } from "nsh/base";

type Unit = "ms" | "s";

function formatLocal(ms: number) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "无效时间";
  return d.toLocaleString("zh-CN", { hour12: false });
}

export function TimestampWidget() {
  const unit = signal<Unit>("ms");
  const input = signal("");
  const live = signal(true);
  const tick = signal(0);

  effect(() => {
    if (!live()) return;
    const timer = setInterval(() => tick.update((n) => n + 1), 1000);
    return () => clearInterval(timer);
  });

  const nowMs = () => {
    tick();
    return Date.now();
  };
  const nowDisplay = () => {
    const ms = nowMs();
    return unit() === "ms" ? String(ms) : String(Math.floor(ms / 1000));
  };

  const parsedMs = () => {
    const raw = input().trim();
    if (!raw) return null;
    const n = Number(raw);
    if (!Number.isFinite(n)) return null;
    return unit() === "ms" ? n : n * 1000;
  };

  const copy = async (text: string) => {
    await Clipboard.writeText(text);
  };

  return (
    <View class="gap-3">
      <View class="flex-row gap-2">
        <Button
          onPress={() => unit.set("ms")}
          class="rounded-lg px-3 py-1.5"
          classList={{
            "bg-primary text-primary-foreground": unit() === "ms",
            "bg-muted text-foreground": unit() !== "ms",
          }}
        >
          毫秒
        </Button>
        <Button
          onPress={() => unit.set("s")}
          class="rounded-lg px-3 py-1.5"
          classList={{
            "bg-primary text-primary-foreground": unit() === "s",
            "bg-muted text-foreground": unit() !== "s",
          }}
        >
          秒
        </Button>
        <Button
          onPress={() => live.update((v) => !v)}
          class="ml-auto rounded-lg bg-muted px-3 py-1.5 text-sm"
        >
          {live() ? "实时：开" : "实时：关"}
        </Button>
      </View>

      {live() ? (
        <View class="rounded-xl bg-muted/50 px-3 py-2">
          <Text class="text-xs text-muted-foreground">当前 Unix 时间戳</Text>
          <Text class="text-xl font-semibold tabular-nums text-foreground">{nowDisplay()}</Text>
          <Text class="text-xs text-muted-foreground">{formatLocal(nowMs())}</Text>
          <Button
            onPress={() => copy(nowDisplay())}
            class="mt-2 self-start rounded-lg px-2 py-1 text-xs active:bg-accent"
          >
            复制
          </Button>
        </View>
      ) : null}

      <Input
        value={input()}
        onChange={(e) => input.set(e.value)}
        placeholder={unit() === "ms" ? "输入毫秒时间戳" : "输入秒时间戳"}
        class="rounded-xl border border-input bg-background px-3 py-2 text-foreground"
      />
      <Text class="text-sm text-foreground">
        {parsedMs() !== null ? formatLocal(parsedMs()!) : "输入有效数字以解析为本地时间"}
      </Text>
      <Button
        disabled={parsedMs() === null}
        onPress={() => parsedMs() !== null && copy(String(parsedMs()!))}
        class="self-start rounded-xl bg-secondary px-4 py-2 active:opacity-90"
      >
        <Text class="text-sm text-secondary-foreground">复制为毫秒</Text>
      </Button>
    </View>
  );
}