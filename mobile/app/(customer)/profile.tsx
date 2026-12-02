import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "@/services/authStore";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";

export default function CustomerProfileScreen() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)/login");
  };

  return (
    <View style={styles.container}>
      {isAuthenticated && user ? (
        <View style={styles.card}>
          <Text style={styles.badge}>{user.role}</Text>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.info}>{user.email}</Text>
          <Text style={styles.info}>{user.phone}</Text>
          {user.city && <Text style={styles.info}>City: {user.city}</Text>}

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.name}>Guest User</Text>
          <Text style={styles.info}>
            Sign in with your Web or Mobile account to sync events, bookings & payments.
          </Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => router.push("/(auth)/login")}>
            <Text style={styles.loginText}>Login / Register</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: SPACING.lg },
  card: {
    backgroundColor: "#FFF",
    padding: SPACING.xl,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badge: { fontSize: 11, fontWeight: "700", color: COLORS.brand, textTransform: "uppercase", marginBottom: 6 },
  name: { fontSize: 20, fontWeight: "800", color: COLORS.ink },
  info: { fontSize: 14, color: COLORS.inkMuted, marginTop: 4 },
  loginBtn: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.brand,
    paddingVertical: 14,
    borderRadius: RADII.md,
    alignItems: "center",
  },
  loginText: { color: "#FFF", fontWeight: "700", fontSize: 15 },
  logoutBtn: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.dangerBg,
    paddingVertical: 14,
    borderRadius: RADII.md,
    alignItems: "center",
  },
  logoutText: { color: COLORS.danger, fontWeight: "700", fontSize: 15 },
});
