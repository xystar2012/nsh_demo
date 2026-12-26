import { effect, signal, Text, View } from "nsh";

function pad(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

export function ClockWidget() {
  const now = signal(new Date());

  effect(() => {
    const timer = setInterval(() => now.set(new Date()), 1000);
    return () => clearInterval(timer);
  });

  const d = () => now();
  const ms = () => d().getMilliseconds();

  return (
    <View class="items-center gap-1 rounded-2xl bg-muted/40 px-4 py-5">
      <Text
        class="font-semibold tabular-nums text-primary"
        style={{ fontSize: 40, letterSpacing: 2 }}
      >
        {`${pad(d().getHours())}:${pad(d().getMinutes())}:${pad(d().getSeconds())}`}
      </Text>
      <Text class="text-xs tabular-nums text-muted-foreground">.{pad(Math.floor(ms() / 10))}</Text>
    </View>
  );
}