import React from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { formatINR } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";
import type { WorkerBookingSummary } from "../../../shared/types";

export default function WorkerEarningsScreen() {
  const { data, refetch, isRefetching } = useQuery({
    queryKey: ["worker-dashboard"],
    queryFn: async () => {
      const res = await api.get("/api/workers/me/dashboard");
      return res.data.data;
    },
  });

  const stats = data?.stats || {};
  const completed = ((data?.jobs || []) as WorkerBookingSummary[]).filter(
    (j) => j.status === "Completed"
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      <View style={styles.summaryCard}>
        <Text style={styles.label}>Total Completed Earnings</Text>
        <Text style={styles.bigNum}>{formatINR(stats.grossEarningsPaise)}</Text>
        <Text style={styles.sub}>Pending Payout: {formatINR(stats.pendingPayoutPaise)}</Text>
      </View>

      {completed.map((j) => (
        <View key={j._id} style={styles.rowCard}>
          <View>
            <Text style={styles.title}>{j.bookingCode}</Text>
            <Text style={styles.sub}>{j.dateKey}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.money}>{formatINR(j.pricing?.workerPayoutPaise)}</Text>
            <Text style={styles.sub}>{j.payoutStatus}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, gap: 10 },
  summaryCard: { backgroundColor: "#FFF", padding: SPACING.lg, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.border },
  label: { fontSize: 12, color: COLORS.inkMuted },
  bigNum: { fontSize: 28, fontWeight: "800", color: COLORS.success, marginTop: 4 },
  sub: { fontSize: 12, color: COLORS.inkSubtle, marginTop: 4 },
  rowCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#FFF",
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 14, fontWeight: "700", color: COLORS.ink },
  money: { fontSize: 15, fontWeight: "800", color: COLORS.success },
});
