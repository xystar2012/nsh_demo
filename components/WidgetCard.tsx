import type { JSX } from "nsh";
import { signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import type { WidgetItem } from "../store/layout";
import { WIDGET_META } from "../store/layout";

export function WidgetCard(props: {
  widget: WidgetItem;
  children: JSX.Element;
  onTogglePin: () => void;
  onToggleSpan: () => void;
  onMove: (draggedId: string, after: boolean) => void;
}) {
  const dropLine = signal<"before" | "after" | null>(null);
  const meta = () => WIDGET_META[props.widget.kind];
  const accent = () => meta().accent;

  return (
    <View
      testID={`widget-${props.widget.id}`}
      dragValue={props.widget.id}
      canDrop={(id) => id !== props.widget.id}
      onDragOver={({ y, height }) => {
        dropLine.set(y > height / 2 ? "after" : "before");
      }}
      onDragLeave={() => dropLine.set(null)}
      onDrop={({ value, y, height }) => {
        dropLine.set(null);
        props.onMove(value as string, y > height / 2);
      }}
      class="group"
      style={{
        flex: props.widget.span === 2 ? 2 : 1,
        minWidth: 300,
        borderTopWidth: 3,
        borderTopColor: dropLine() === "before" ? accent() : "transparent",
        borderBottomWidth: 3,
        borderBottomColor: dropLine() === "after" ? accent() : "transparent",
      }}
    >
      <View
        class="h-full overflow-hidden rounded-2xl border border-border/70 bg-card/90 shadow-md ring-1 ring-black/5 transition-shadow group-data-dragging:opacity-55 dark:ring-white/5 dark:shadow-black/40"
      >
        <View
          dragValue={props.widget.id}
          dragPreview={
            <View class="flex-row items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 shadow-xl">
              <Text style={{ fontSize: 16 }}>{meta().icon}</Text>
              <Text class="font-semibold text-foreground">{meta().title}</Text>
            </View>
          }
          class="flex-row items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5 data-dragging:opacity-60"
          style={{
            backgroundColor: `${accent()}14`,
          }}
        >
          <View class="min-w-0 flex-1 flex-row items-center gap-2.5">
            <View
              class="size-9 items-center justify-center rounded-xl shadow-sm"
              style={{ backgroundColor: `${accent()}22` }}
            >
              <Text style={{ fontSize: 18 }}>{meta().icon}</Text>
            </View>
            <View class="min-w-0">
              <Text class="text-sm font-semibold text-foreground">{meta().title}</Text>
              <Text class="text-[11px] text-muted-foreground">{meta().subtitle}</Text>
            </View>
          </View>
          <View class="flex-row items-center gap-1">
            <Button
              accessibilityLabel={props.widget.pinned ? "取消固定" : "固定到顶部"}
              onPress={props.onTogglePin}
              class="rounded-lg px-2.5 py-1 text-xs active:opacity-80"
              classList={{
                "bg-primary text-primary-foreground shadow-sm": props.widget.pinned,
                "bg-muted/80 text-muted-foreground": !props.widget.pinned,
              }}
            >
              {props.widget.pinned ? "已固定" : "固定"}
            </Button>
            <Button
              accessibilityLabel="切换宽度"
              onPress={props.onToggleSpan}
              class="rounded-lg bg-muted/80 px-2.5 py-1 text-xs text-muted-foreground active:bg-accent"
            >
              {props.widget.span === 2 ? "宽幅" : "标准"}
            </Button>
          </View>
        </View>
        <View class="p-4">{props.children}</View>
      </View>
    </View>
  );
}