import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useTheme } from "@react-navigation/native";
import { useAuthStore } from "../../src/stores/authStore";
import { useState } from "react";

export default function LoginScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const signIn = useAuthStore((state) => state.signIn);
  const message = useAuthStore((state) => state.message);
  const signInStatus = useAuthStore((state) => state.signInStatus);
  const clearMessage = useAuthStore((state) => state.clearMessage);

  const [email, setEmail] = useState("jane.doe@example.com");
  const [password, setPassword] = useState("password123");
  const onSubmit = async () => {
    const ok = await signIn(email, password);

    if (ok) {
      router.replace("/(app)/(tabs)");
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>eKYC Login</Text>
      {!!message && (
        <Pressable onPress={clearMessage}>
          <Text style={styles.message}>{message}</Text>
        </Pressable>
      )}

      <TextInput
        style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="Email"
        placeholderTextColor={colors.border}
      />
      <TextInput
        style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="Password"
        placeholderTextColor={colors.border}
      />

      <Pressable
        style={[styles.button, signInStatus === "loading" ? styles.buttonDisabled : null]}
        onPress={onSubmit}
        disabled={signInStatus === "loading"}
      >
        <Text style={styles.buttonText}>{signInStatus === "loading" ? "Signing in..." : "Sign In"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#cccccc",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  button: {
    backgroundColor: "#1f6feb",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontWeight: "700",
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  message: {
    color: "#b00020",
  },
});
