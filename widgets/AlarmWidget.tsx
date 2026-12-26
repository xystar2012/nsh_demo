import { computed, effect, signal, Text, View } from "nsh";
import { Button, Input, Switch } from "nsh/base";
import { Storage } from "nsh";
import { currentWindow } from "nsh/desktop";

interface AlarmState {
  enabled: boolean;
  time: string;
}

const KEY = "toolbox.alarm.v1";

function parseTime(value: string): { h: number; m: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return { h, m: min };
}

function msUntil(h: number, m: number) {
  const now = new Date();
  const target = new Date(now);
  target.setHours(h, m, 0, 0);
  if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
  return target.getTime() - now.getTime();
}

export function AlarmWidget() {
  const enabled = signal(false);
  const time = signal("08:30");
  const scheduleVersion = signal(0);
  const fired = signal(false);

  const note = computed(() => {
    if (fired()) return "闹钟响了！";
    if (!enabled()) return "";
    const t = parseTime(time());
    if (!t) return "时间格式应为 HH:mm，例如 09:05";
    return `已设定，约 ${Math.ceil(msUntil(t.h, t.m) / 60_000)} 分钟后响铃`;
  });

  effect(() => {
    void Storage.getItem(KEY).then((raw) => {
      if (!raw) return;
      try {
        const data = JSON.parse(raw) as AlarmState;
        enabled.set(!!data.enabled);
        if (data.time) time.set(data.time);
      } catch {
        /* ignore */
      }
    });
  });

  const persist = () => {
    const payload: AlarmState = { enabled: enabled(), time: time() };
    void Storage.setItem(KEY, JSON.stringify(payload));
  };

  effect(() => {
    scheduleVersion();
    if (!enabled()) return;
    const t = parseTime(time());
    if (!t) return;
    const timer = setTimeout(() => {
      if (!enabled()) return;
      fired.set(true);
      try {
        currentWindow().requestAttention({ critical: true });
      } catch {
        /* off desktop */
      }
    }, msUntil(t.h, t.m));
    return () => clearTimeout(timer);
  });

  return (
    <View class="gap-3">
      <View class="flex-row items-center justify-between">
        <Text class="text-sm font-medium text-foreground">启用闹钟</Text>
        <Switch
          checked={enabled()}
          onChange={(e) => {
            enabled.set(e.checked);
            fired.set(false);
            scheduleVersion.update((n) => n + 1);
            persist();
          }}
          trackClass="h-6 w-11 rounded-full bg-muted p-0.5 checked:bg-primary"
          thumbClass="size-5 rounded-full bg-background transition-transform checked:translate-x-5"
        />
      </View>
      <Input
        value={time()}
        onChange={(e) => {
          time.set(e.value);
          fired.set(false);
        }}
        placeholder="HH:mm"
        class="rounded-xl border border-input px-3 py-2 text-lg tabular-nums text-foreground"
      />
      <Button
        onPress={() => {
          enabled.set(true);
          fired.set(false);
          scheduleVersion.update((n) => n + 1);
          persist();
        }}
        class="rounded-xl bg-primary px-4 py-2 active:opacity-90"
      >
        <Text class="text-sm font-medium text-primary-foreground">应用时间</Text>
      </Button>
      {fired() ? (
        <View class="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2">
          <Text class="font-medium text-destructive">⏰ 时间到！</Text>
        </View>
      ) : null}
      {note() ? <Text class="text-xs text-muted-foreground">{note()}</Text> : null}
    </View>
  );
}