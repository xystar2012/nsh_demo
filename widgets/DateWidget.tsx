import { signal, Text, View } from "nsh";
import { Button, Calendar } from "nsh/base";

const WEEK = ["日", "一", "二", "三", "四", "五", "六"];

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function DateWidget() {
  const selected = signal(todayIso());

  const info = () => {
    const iso = selected();
    const d = new Date(`${iso}T12:00:00`);
    const today = todayIso();
    const diff = Math.round(
      (new Date(`${iso}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) /
        86_400_000,
    );
    let rel = "就是今天";
    if (diff > 0) rel = `${diff} 天后`;
    if (diff < 0) rel = `${-diff} 天前`;
    const week = WEEK[d.getDay()];
    return {
      full: d.toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric",
        weekday: "long",
      }),
      week,
      rel,
      iso,
    };
  };

  return (
    <View class="gap-3">
      <View class="rounded-xl bg-muted/40 px-3 py-2">
        <Text class="text-lg font-semibold text-foreground">{info().full}</Text>
        <Text class="text-sm text-muted-foreground">
          星期{info().week} · {info().rel} · {info().iso}
        </Text>
      </View>
      <Calendar
        value={selected()}
        onChange={({ value }) => {
          if (typeof value === "string") selected.set(value);
        }}
        class="rounded-xl border border-border"
      />
      <Button
        onPress={() => selected.set(todayIso())}
        class="self-start rounded-lg px-3 py-1.5 text-sm active:bg-muted"
      >
        回到今天
      </Button>
    </View>
  );
}