import React from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { formatINR } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";
import type { WorkerBookingSummary } from "../../../shared/types";

export default function WorkerJobsScreen() {
  const { data, refetch, isRefetching } = useQuery({
    queryKey: ["worker-dashboard"],
    queryFn: async () => {
      const res = await api.get("/api/workers/me/dashboard");
      return res.data.data;
    },
  });

  const jobs = (data?.jobs || []) as WorkerBookingSummary[];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      {jobs.map((j) => (
        <View key={j._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.code}>{j.bookingCode}</Text>
            <Text style={styles.status}>{j.status}</Text>
          </View>
          <Text style={styles.title}>
            {j.dateKey} • {j.shift} Shift ({j.workerCount} worker)
          </Text>
          <Text style={styles.sub}>{j.exactAddress}</Text>
          <Text style={styles.payout}>{formatINR(j.pricing?.workerPayoutPaise)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, gap: 10 },
  card: { backgroundColor: "#FFF", padding: SPACING.md, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.border },
  row: { flexDirection: "row", justifyContent: "space-between" },
  code: { fontSize: 11, fontWeight: "700", color: COLORS.brand },
  status: { fontSize: 11, fontWeight: "700", color: COLORS.inkMuted },
  title: { fontSize: 15, fontWeight: "700", color: COLORS.ink, marginTop: 4 },
  sub: { fontSize: 12, color: COLORS.inkSubtle, marginTop: 2 },
  payout: { fontSize: 15, fontWeight: "800", color: COLORS.success, marginTop: 6 },
});
