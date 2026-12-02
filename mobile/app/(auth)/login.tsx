import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from "react-native";
import { useRouter, Link } from "expo-router";
import { useAuthStore } from "@/services/authStore";
import { getRoleGroup } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";

export default function LoginScreen() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      return Alert.alert("Required", "Please enter both email and password.");
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      const group = getRoleGroup(user.role);
      if (group === "worker") router.replace("/(worker)/home");
      else if (group === "vendor") router.replace("/(vendor)/dashboard");
      else if (group === "admin") router.replace("/(admin)/overview");
      else router.replace("/(customer)/home");
    } catch (err: any) {
      Alert.alert("Login Failed", err?.response?.data?.message || "Invalid credentials");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.brand}>UtsavSetu</Text>
          <Text style={styles.tagline}>Har Khushi, Har Budget Mein.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Login with your Web or Mobile account</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={COLORS.inkSubtle}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={COLORS.inkSubtle}
          />

          <TouchableOpacity
            style={[styles.btn, submitting && { opacity: 0.6 }]}
            onPress={handleLogin}
            disabled={submitting}
          >
            <Text style={styles.btnText}>{submitting ? "Signing in..." : "Login"}</Text>
          </TouchableOpacity>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>New to UtsavSetu? </Text>
            <Link href="/(auth)/register" style={styles.link}>
              Create Account
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flexGrow: 1, justifyContent: "center", padding: SPACING.xl },
  header: { alignItems: "center", marginBottom: SPACING.xxl },
  brand: { fontSize: 30, fontWeight: "800", color: COLORS.brand },
  tagline: { fontSize: 13, color: COLORS.inkMuted, marginTop: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 20, fontWeight: "700", color: COLORS.ink },
  subtitle: { fontSize: 13, color: COLORS.inkSubtle, marginTop: 4, marginBottom: SPACING.lg },
  label: { fontSize: 12, fontWeight: "600", color: COLORS.inkMuted, marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.ink,
    backgroundColor: "#FFF",
  },
  btn: {
    backgroundColor: COLORS.brand,
    borderRadius: RADII.md,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: SPACING.xl,
  },
  btnText: { color: "#FFF", fontWeight: "700", fontSize: 15 },
  footerRow: { flexDirection: "row", justifyContent: "center", marginTop: SPACING.lg },
  footerText: { fontSize: 13, color: COLORS.inkMuted },
  link: { fontSize: 13, fontWeight: "700", color: COLORS.brand },
});
