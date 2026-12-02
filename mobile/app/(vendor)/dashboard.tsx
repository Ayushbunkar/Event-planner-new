import React from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { formatINR } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";

export default function VendorDashboardScreen() {
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["vendor-dashboard"],
    queryFn: async () => {
      const res = await api.get("/api/vendor/me");
      return res.data.data;
    },
  });

  if (isLoading) return <ActivityIndicator size="large" color={COLORS.brand} style={{ marginTop: 40 }} />;

  const stats = data?.stats || {};
  const vendor = data?.vendor || {};

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      <View style={styles.headerCard}>
        <Text style={styles.status}>{vendor.verificationStatus}</Text>
        <Text style={styles.bizName}>{vendor.businessName}</Text>
        <Text style={styles.city}>{vendor.city}</Text>
      </View>

      <View style={styles.grid}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>New Enquiries</Text>
          <Text style={[styles.statValue, { color: COLORS.brand }]}>{stats.newEnquiries || 0}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Confirmed</Text>
          <Text style={styles.statValue}>{stats.confirmedBookings || 0}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Net Earnings</Text>
          <Text style={[styles.statValue, { color: COLORS.success }]}>
            {formatINR(stats.netEarningsPaise)}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Conversion</Text>
          <Text style={styles.statValue}>{stats.conversionRate || 0}%</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, gap: 14 },
  headerCard: { backgroundColor: "#FFF", padding: SPACING.lg, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.border },
  status: { fontSize: 11, fontWeight: "700", color: COLORS.success, textTransform: "uppercase" },
  bizName: { fontSize: 20, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
  city: { fontSize: 13, color: COLORS.inkMuted, marginTop: 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    width: "48%",
    backgroundColor: "#FFF",
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statLabel: { fontSize: 12, color: COLORS.inkMuted },
  statValue: { fontSize: 22, fontWeight: "800", color: COLORS.ink, marginTop: 4 },
});
