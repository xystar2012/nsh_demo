import { signal, Text, View } from "nsh";
import { Clipboard } from "nsh";
import { Button } from "nsh/base";
import { FileDialog, revealPath } from "nsh/desktop";
import { writeFile } from "fs/promises";
import { readFile } from "fs/promises";
import { ScreenCapture } from "toolbox-native";

export function ScreenshotWidget() {
  const status = signal("");
  const busy = signal(false);
  const preview = signal<string | null>(null);
  const displays = signal(ScreenCapture.displayCount());

  const capture = async (which: "primary" | number) => {
    busy.set(true);
    status.set("正在捕获屏幕…");
    try {
      const path =
        which === "primary"
          ? ScreenCapture.capturePrimary()
          : ScreenCapture.captureDisplay(which);
      preview.set(path);
      await Clipboard.writeImage(path);
      status.set(`已保存并复制到剪贴板\n${path}`);
    } catch (e) {
      status.set(e instanceof Error ? e.message : "截图失败");
    } finally {
      busy.set(false);
    }
  };

  const saveAs = async () => {
    const src = preview();
    if (!src) {
      status.set("请先截图");
      return;
    }
    const name = src.replace(/^.*[\\/]/, "");
    const dest = await FileDialog.saveFile({
      fileName: name,
      filters: [{ name: "PNG 图片", extensions: ["png"] }],
    });
    if (!dest) return;
    const bytes = await readFile(src);
    await writeFile(dest, bytes);
    status.set(`已导出到 ${dest}`);
  };

  const reveal = async () => {
    const src = preview();
    if (!src) return;
    await revealPath(src);
  };

  return (
    <View class="gap-3">
      <Text class="text-sm text-muted-foreground">
        截取整块屏幕并自动复制为图片；拖到卡片标题栏可调整位置。
      </Text>
      <View class="flex-row flex-wrap gap-2">
        <Button
          disabled={busy()}
          onPress={() => capture("primary")}
          class="rounded-xl bg-primary px-4 py-2 active:opacity-90"
        >
          <Text class="text-sm font-medium text-primary-foreground">全屏截图</Text>
        </Button>
        <Each of={Array.from({ length: displays() }, (_, i) => i)}>
          {(i) => (
            <Button
              disabled={busy()}
              onPress={() => capture(i())}
              class="rounded-xl border border-border bg-background px-3 py-2 active:bg-muted"
            >
              <Text class="text-sm text-foreground">显示器 {i() + 1}</Text>
            </Button>
          )}
        </Each>
      </View>
      <View class="flex-row flex-wrap gap-2">
        <Button
          disabled={!preview()}
          onPress={saveAs}
          class="rounded-lg px-3 py-1.5 text-sm active:bg-muted"
        >
          另存为…
        </Button>
        <Button
          disabled={!preview()}
          onPress={reveal}
          class="rounded-lg px-3 py-1.5 text-sm active:bg-muted"
        >
          在资源管理器中显示
        </Button>
      </View>
      {status() ? (
        <Text class="text-xs leading-5 text-muted-foreground">{status()}</Text>
      ) : null}
    </View>
  );
}