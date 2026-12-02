import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "@/services/authStore";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";

export default function WorkerProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.badge}>Individual Worker</Text>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.info}>{user?.email}</Text>
        <Text style={styles.info}>{user?.phone}</Text>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={async () => {
            await logout();
            router.replace("/(auth)/login");
          }}
        >
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: SPACING.lg },
  card: { backgroundColor: "#FFF", padding: SPACING.xl, borderRadius: RADII.lg, borderWidth: 1, borderColor: COLORS.border },
  badge: { fontSize: 11, fontWeight: "700", color: COLORS.brand, textTransform: "uppercase" },
  name: { fontSize: 20, fontWeight: "800", color: COLORS.ink, marginTop: 6 },
  info: { fontSize: 14, color: COLORS.inkMuted, marginTop: 4 },
  logoutBtn: { marginTop: SPACING.xl, backgroundColor: COLORS.dangerBg, paddingVertical: 14, borderRadius: RADII.md, alignItems: "center" },
  logoutText: { color: COLORS.danger, fontWeight: "700", fontSize: 15 },
});
