import { Each, effect, signal, Text, View, Scroll } from "nsh";
import type { WidgetItem, WidgetKind } from "../store/layout";
import {
  loadWidgets,
  moveWidget,
  togglePin,
  toggleSpan,
} from "../store/layout";
import { WidgetCard } from "./WidgetCard";
import { AlarmWidget } from "../widgets/AlarmWidget";
import { CalculatorWidget } from "../widgets/CalculatorWidget";
import { ClockWidget } from "../widgets/ClockWidget";
import { DateWidget } from "../widgets/DateWidget";
import { ScreenshotWidget } from "../widgets/ScreenshotWidget";
import { TimestampWidget } from "../widgets/TimestampWidget";
import { ClipboardHistoryWidget } from "../widgets/ClipboardHistoryWidget";

function WidgetBody(props: { kind: WidgetKind }) {
  switch (props.kind) {
    case "clock":
      return <ClockWidget />;
    case "screenshot":
      return <ScreenshotWidget />;
    case "calculator":
      return <CalculatorWidget />;
    case "timestamp":
      return <TimestampWidget />;
    case "date":
      return <DateWidget />;
    case "alarm":
      return <AlarmWidget />;
    case "clipboard":
      return <ClipboardHistoryWidget />;
    default:
      return <Text class="text-muted-foreground">未知模块</Text>;
  }
}

export function Dashboard() {
  const widgets = signal<WidgetItem[]>([]);
  const ready = signal(false);

  effect(() => {
    void loadWidgets().then((list) => {
      widgets.set(list);
      ready.set(true);
    });
  });

  const pinnedCount = () => widgets().filter((w) => w.pinned).length;

  const onMove = (targetId: string) => (draggedId: string, after: boolean) => {
    widgets.update((list) => moveWidget(list, draggedId, targetId, after));
  };

  return (
    <Scroll class="flex-1" contentClass="px-5 pb-10 pt-5">
      <View class="mx-auto w-full max-w-6xl gap-6">
        <View class="gap-3 rounded-2xl border border-border/60 bg-card/70 p-5 shadow-sm backdrop-blur-sm">
          <Text class="text-3xl font-bold tracking-tight text-foreground">我的工作台</Text>
          <Text class="max-w-xl text-sm leading-6 text-muted-foreground">
            模块可自由拖动排序，固定常用工具到顶部。每个卡片支持宽/窄两种栅格宽度。
          </Text>
          <View class="flex-row flex-wrap gap-2">
            <View class="rounded-full bg-primary/10 px-3 py-1.5">
              <Text class="text-xs font-medium text-primary">
                {ready() ? `${widgets().length} 个模块` : "加载中…"}
              </Text>
            </View>
            <View class="rounded-full bg-accent px-3 py-1.5">
              <Text class="text-xs font-medium text-accent-foreground">
                {ready() ? `${pinnedCount()} 个已固定` : "—"}
              </Text>
            </View>
          </View>
        </View>

        {!ready() ? (
          <Text class="px-1 text-muted-foreground">正在读取布局…</Text>
        ) : (
          <View class="flex-row flex-wrap gap-5">
            <Each of={widgets()} key={(w) => w.id}>
              {(w) => (
                <WidgetCard
                  widget={w()}
                  onTogglePin={() => widgets.update((list) => togglePin(list, w().id))}
                  onToggleSpan={() => widgets.update((list) => toggleSpan(list, w().id))}
                  onMove={onMove(w().id)}
                >
                  <WidgetBody kind={w().kind} />
                </WidgetCard>
              )}
            </Each>
          </View>
        )}
      </View>
    </Scroll>
  );
}