import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { Stack } from "expo-router";
import { useMemo } from "react";
import { useColorScheme } from "../components/useColorScheme";
import { AuthBootstrap } from "../src/auth/AuthBootstrap";
import { QueryProvider } from "../src/providers/QueryProvider";
import { useThemeStore } from "../src/stores/themeStore";

export default function RootLayout() {
  const systemColorScheme = useColorScheme();
  const themeMode = useThemeStore((state) => state.themeMode);

  const navigationTheme = useMemo(() => {
    if (themeMode === "system") {
      return systemColorScheme === "dark" ? DarkTheme : DefaultTheme;
    }

    return themeMode === "dark" ? DarkTheme : DefaultTheme;
  }, [themeMode, systemColorScheme]);

  return (
    <QueryProvider>
      <ThemeProvider value={navigationTheme}>
        <AuthBootstrap />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(app)" />
        </Stack>
      </ThemeProvider>
    </QueryProvider>
  );
}
