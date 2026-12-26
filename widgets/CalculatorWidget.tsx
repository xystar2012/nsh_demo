import { signal, Text, View } from "nsh";
import { Button } from "nsh/base";

const KEYS = [
  ["C", "±", "%", "÷"],
  ["7", "8", "9", "×"],
  ["4", "5", "6", "−"],
  ["1", "2", "3", "+"],
  ["0", ".", "="],
] as const;

function compute(a: number, b: number, op: string): number | null {
  switch (op) {
    case "+":
      return a + b;
    case "−":
      return a - b;
    case "×":
      return a * b;
    case "÷":
      return b === 0 ? null : a / b;
    default:
      return null;
  }
}

export function CalculatorWidget() {
  const display = signal("0");
  const stored = signal<number | null>(null);
  const pending = signal<string | null>(null);
  const fresh = signal(true);

  const setDisplay = (value: string) => {
    display.set(value.length > 12 ? Number(value).toExponential(6) : value);
  };

  const inputDigit = (d: string) => {
    if (d === "0" && display() === "0" && fresh()) return;
    if (fresh()) {
      setDisplay(d === "." ? "0." : d);
      fresh.set(false);
      return;
    }
    if (d === "." && display().includes(".")) return;
    setDisplay(display() + d);
  };

  const clear = () => {
    display.set("0");
    stored.set(null);
    pending.set(null);
    fresh.set(true);
  };

  const applyPending = () => {
    const op = pending();
    const a = stored();
    if (!op || a === null) return;
    const b = Number(display());
    const result = compute(a, b, op);
    if (result === null) {
      setDisplay("错误");
      stored.set(null);
      pending.set(null);
      fresh.set(true);
      return;
    }
    setDisplay(String(result));
    stored.set(result);
    pending.set(null);
    fresh.set(true);
  };

  const onKey = (key: string) => {
    if (key === "C") {
      clear();
      return;
    }
    if (key === "±") {
      const n = Number(display());
      if (!Number.isNaN(n)) setDisplay(String(-n));
      return;
    }
    if (key === "%") {
      const n = Number(display());
      if (!Number.isNaN(n)) setDisplay(String(n / 100));
      return;
    }
    if (key === "=") {
      applyPending();
      return;
    }
    if (["+", "−", "×", "÷"].includes(key)) {
      if (pending() && !fresh()) applyPending();
      else stored.set(Number(display()));
      pending.set(key);
      fresh.set(true);
      return;
    }
    if (key === "0" || key === ".") inputDigit(key);
    else if (/^\d$/.test(key)) inputDigit(key);
  };

  return (
    <View class="gap-3">
      <View class="items-end rounded-xl bg-muted/60 px-3 py-3">
        <Text class="text-2xl font-medium tabular-nums text-foreground">{display()}</Text>
        {pending() ? (
          <Text class="text-xs text-muted-foreground">
            {stored() ?? ""} {pending()}
          </Text>
        ) : null}
      </View>
      <View class="gap-2">
        <Each of={KEYS}>
          {(row) => (
            <View class="flex-row gap-2">
              <Each of={row()}>
                {(key) => {
                  const op = ["+", "−", "×", "÷", "="].includes(key());
                  const wide = key() === "0";
                  return (
                    <Button
                      onPress={() => onKey(key())}
                      class="min-h-11 flex-1 items-center justify-center rounded-xl active:opacity-80"
                      classList={{
                        "bg-primary": op,
                        "bg-muted": !op,
                        "flex-[2]": wide,
                      }}
                      style={wide ? { flexGrow: 2 } : undefined}
                    >
                      <Text
                        class="text-lg font-medium"
                        classList={{
                          "text-primary-foreground": op,
                          "text-foreground": !op,
                        }}
                      >
                        {key()}
                      </Text>
                    </Button>
                  );
                }}
              </Each>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}