import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@react-navigation/native";
import { useAuthStore } from "../../../src/stores/authStore";
import { useThemeStore } from "../../../src/stores/themeStore";

export default function ProfileTabScreen() {
  const { colors } = useTheme();
  const session = useAuthStore((state) => state.session);
  const signOut = useAuthStore((state) => state.signOut);
  const themeMode = useThemeStore((state) => state.themeMode);
  const setThemeMode = useThemeStore((state) => state.setThemeMode);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Session</Text>
      <Text style={{ color: colors.text }}>Expires: {session?.expiresAt ?? "-"}</Text>
      <Text style={[styles.subtitle, { color: colors.text }]}>Theme: {themeMode}</Text>
      <View style={styles.themeRow}>
        <Pressable style={[styles.secondaryButton, { borderColor: colors.border, backgroundColor: colors.card }]} onPress={() => setThemeMode("system")}>
          <Text style={{ color: colors.text }}>System</Text>
        </Pressable>
        <Pressable style={[styles.secondaryButton, { borderColor: colors.border, backgroundColor: colors.card }]} onPress={() => setThemeMode("light")}>
          <Text style={{ color: colors.text }}>Light</Text>
        </Pressable>
        <Pressable style={[styles.secondaryButton, { borderColor: colors.border, backgroundColor: colors.card }]} onPress={() => setThemeMode("dark")}>
          <Text style={{ color: colors.text }}>Dark</Text>
        </Pressable>
      </View>
      <Pressable style={styles.button} onPress={() => void signOut()}>
        <Text style={styles.buttonText}>Sign Out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  subtitle: {
    fontWeight: "600",
  },
  themeRow: {
    flexDirection: "row",
    gap: 8,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  button: {
    backgroundColor: "#d1242f",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  buttonText: {
    color: "white",
    fontWeight: "700",
  },
});
