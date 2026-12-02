import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { formatINR } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";
import type { WorkerBookingSummary } from "../../../shared/types";

export default function WorkerHomeScreen() {
  const queryClient = useQueryClient();

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["worker-dashboard"],
    queryFn: async () => {
      const res = await api.get("/api/workers/me/dashboard");
      return res.data.data;
    },
  });

  const toggleAvailability = async () => {
    try {
      const next = !data?.worker?.isAvailableNow;
      await api.put("/api/workers/me/availability", { isAvailableNow: next });
      await queryClient.invalidateQueries({ queryKey: ["worker-dashboard"] });
    } catch {
      Alert.alert("Error", "Could not update availability");
    }
  };

  const handleAction = async (bookingId: string, action: string) => {
    try {
      await api.put(`/api/workers/bookings/${bookingId}/action`, { action });
      await queryClient.invalidateQueries({ queryKey: ["worker-dashboard"] });
      Alert.alert("Updated", `Job ${action} synced with Web & Customer!`);
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.message || "Action failed");
    }
  };

  if (isLoading) return <ActivityIndicator size="large" color={COLORS.brand} style={{ marginTop: 40 }} />;

  const worker = data?.worker || {};
  const stats = data?.stats || {};
  const jobs = (data?.jobs || []) as WorkerBookingSummary[];
  const activeJobs = jobs.filter((j) =>
    ["Requested", "Confirmed", "CheckedIn"].includes(j.status)
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      {/* Big Availability Toggle */}
      <View style={styles.headerCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{worker.displayName}</Text>
          <Text style={styles.sub}>{worker.categoryLabel}</Text>
        </View>
        <TouchableOpacity
          style={[
            styles.availBtn,
            { backgroundColor: worker.isAvailableNow ? COLORS.success : COLORS.border },
          ]}
          onPress={toggleAvailability}
        >
          <Text
            style={[
              styles.availText,
              { color: worker.isAvailableNow ? "#FFF" : COLORS.ink },
            ]}
          >
            {worker.isAvailableNow ? "AVAILABLE" : "OFFLINE"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{stats.newRequestsCount || 0}</Text>
          <Text style={styles.statLbl}>New Requests</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{stats.todaysCount || 0}</Text>
          <Text style={styles.statLbl}>Today</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statNum, { color: COLORS.success }]}>
            {formatINR(stats.grossEarningsPaise)}
          </Text>
          <Text style={styles.statLbl}>Earned</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Active & Pending Jobs ({activeJobs.length})</Text>
      {activeJobs.map((job) => (
        <View key={job._id} style={styles.jobCard}>
          <View style={styles.row}>
            <Text style={styles.code}>{job.bookingCode}</Text>
            <Text style={styles.payout}>{formatINR(job.pricing?.workerPayoutPaise)}</Text>
          </View>
          <Text style={styles.jobTitle}>
            {job.workerCount} Worker(s) • {job.shift} Shift
          </Text>
          <Text style={styles.sub}>
            Date: {job.dateKey} • {job.durationUnits} {job.pricingModel === "per_hour" ? "hrs" : "unit"}
          </Text>
          <Text style={styles.sub}>Location: {job.exactAddress}</Text>

          {job.status === "Requested" && (
            <View style={styles.btnRow}>
              <TouchableOpacity
                style={[styles.bigBtn, { backgroundColor: COLORS.success, flex: 1 }]}
                onPress={() => handleAction(job._id, "Accept")}
              >
                <Text style={styles.bigBtnText}>ACCEPT JOB</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bigBtn, { backgroundColor: COLORS.dangerBg, flex: 1 }]}
                onPress={() => handleAction(job._id, "Reject")}
              >
                <Text style={[styles.bigBtnText, { color: COLORS.danger }]}>REJECT</Text>
              </TouchableOpacity>
            </View>
          )}

          {job.status === "Confirmed" && (
            <TouchableOpacity
              style={[styles.bigBtn, { backgroundColor: COLORS.brand }]}
              onPress={() => handleAction(job._id, "CheckIn")}
            >
              <Text style={styles.bigBtnText}>CHECK-IN AT VENUE</Text>
            </TouchableOpacity>
          )}

          {job.status === "CheckedIn" && (
            <TouchableOpacity
              style={[styles.bigBtn, { backgroundColor: COLORS.ink }]}
              onPress={() => handleAction(job._id, "CheckOut")}
            >
              <Text style={styles.bigBtnText}>CHECK-OUT & COMPLETE</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, gap: 12 },
  headerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  name: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.inkMuted, marginTop: 2 },
  availBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADII.pill },
  availText: { fontSize: 12, fontWeight: "800" },
  statsRow: { flexDirection: "row", gap: 8 },
  statBox: {
    flex: 1,
    backgroundColor: "#FFF",
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  statNum: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  statLbl: { fontSize: 11, color: COLORS.inkSubtle, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: COLORS.ink, marginTop: 4 },
  jobCard: {
    backgroundColor: "#FFF",
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  code: { fontSize: 12, fontWeight: "700", color: COLORS.brand },
  payout: { fontSize: 18, fontWeight: "800", color: COLORS.success },
  jobTitle: { fontSize: 16, fontWeight: "700", color: COLORS.ink },
  btnRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  bigBtn: { paddingVertical: 14, borderRadius: RADII.md, alignItems: "center", marginTop: 8 },
  bigBtnText: { color: "#FFF", fontWeight: "800", fontSize: 14 },
});
