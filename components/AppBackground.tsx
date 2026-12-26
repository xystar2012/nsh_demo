import { colorScheme, View } from "nsh";

/** 主内容区柔和背景，与主题色呼应 */
export function AppBackground() {
  const dark = () => colorScheme() === "dark";
  return (
    <View
      pointerEvents="none"
      class="absolute inset-0"
      style={{
        backgroundColor: dark() ? "#0b1020" : "#f4f6fb",
      }}
    >
      <View
        class="absolute -left-24 -top-32 size-80 rounded-full opacity-40"
        style={{
          backgroundColor: dark() ? "#312e81" : "#c7d2fe",
        }}
      />
      <View
        class="absolute -right-20 top-40 size-72 rounded-full opacity-30"
        style={{
          backgroundColor: dark() ? "#581c87" : "#ddd6fe",
        }}
      />
      <View
        class="absolute bottom-0 left-1/3 size-96 rounded-full opacity-20"
        style={{
          backgroundColor: dark() ? "#1e3a5f" : "#bfdbfe",
        }}
      />
    </View>
  );
}