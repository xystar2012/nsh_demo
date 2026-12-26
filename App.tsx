import appIcon from "./assets/icon.svg";
import { colorScheme, mount, platform, Image, Text, View } from "nsh";
import { Window, currentWindow, titleBar } from "nsh/desktop";
import { AppBackground } from "./components/AppBackground";
import { Dashboard } from "./components/Dashboard";

const mac = platform.os === "macos";

function TitleBar() {
  const dark = () => colorScheme() === "dark";
  const inset = () => titleBar();

  return (
    <View
      desktop={{ windowDrag: true }}
      class="flex-row items-center border-b border-border/80"
      style={{
        height: Math.max(48, inset().height || 48),
        paddingLeft: (inset().left || 0) + 14,
        paddingRight: (inset().right || 0) + 14,
        backgroundColor: dark() ? "rgba(15, 22, 40, 0.72)" : "rgba(255, 255, 255, 0.78)",
      }}
    >
      <View class="min-w-0 flex-1 flex-row items-center gap-3">
        <Image
          src={appIcon}
          class="size-10 rounded-xl shadow-md ring-1 ring-black/5 dark:ring-white/10"
          accessibilityLabel="工具箱"
        />
        <View>
          <Text class="text-base font-semibold tracking-tight text-foreground">工具箱</Text>
          <Text class="text-xs text-muted-foreground">截图 · 计算器 · 剪贴板 · 更多</Text>
        </View>
      </View>
      {!mac ? (
        <View class="rounded-full bg-muted/80 px-3 py-1">
          <Text class="text-[11px] text-muted-foreground">拖动标题栏移动窗口</Text>
        </View>
      ) : null}
    </View>
  );
}

function App() {
  const win = currentWindow();
  win.set({
    title: "工具箱",
    titleBar: { style: "hidden", height: 48 },
    minSize: { width: 720, height: 560 },
    backdrop: "mica",
  });

  return (
    <View
      class="relative flex-1 overflow-hidden"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <AppBackground />
      <View class="relative flex-1" style={{ zIndex: 1 }}>
        <TitleBar />
        <Dashboard />
      </View>
    </View>
  );
}

mount(() => (
  <Window id="main" title="工具箱">
    <App />
  </Window>
));