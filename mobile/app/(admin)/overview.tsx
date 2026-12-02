import React from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { formatINR } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";

export default function AdminOverviewScreen() {
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const res = await api.get("/api/platform/admin/overview");
      return res.data.data;
    },
  });

  if (isLoading) return <ActivityIndicator size="large" color={COLORS.brand} style={{ marginTop: 40 }} />;
  const m = data?.metrics || {};

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      <View style={styles.grid}>
        <View style={styles.card}>
          <Text style={styles.label}>Customers</Text>
          <Text style={styles.val}>{m.totalCustomers || 0}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.label}>Verified Vendors</Text>
          <Text style={styles.val}>{m.verifiedVendors || 0}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.label}>Gross Booking Value</Text>
          <Text style={styles.val}>{formatINR(m.grossBookingValuePaise)}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.label}>Platform Commission</Text>
          <Text style={[styles.val, { color: COLORS.success }]}>
            {formatINR(m.platformRevenuePaise)}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  card: { width: "48%", backgroundColor: "#FFF", padding: SPACING.md, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.border },
  label: { fontSize: 12, color: COLORS.inkMuted },
  val: { fontSize: 20, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
});
