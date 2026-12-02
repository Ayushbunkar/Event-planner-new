import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { formatINR, formatDateIN } from "../../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../../shared/designTokens";

export default function MobileEventWorkspaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseRupees, setExpenseRupees] = useState("");
  const [qrToken, setQrToken] = useState("");

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["event-workspace", id],
    queryFn: async () => {
      const res = await api.get(`/api/events/${id}`);
      return res.data.data;
    },
  });

  const handleAddExpense = async () => {
    if (!expenseTitle.trim() || !expenseRupees) return;
    try {
      await api.post(`/api/events/${id}/expenses`, {
        title: expenseTitle.trim(),
        amountPaise: Number(expenseRupees) * 100,
      });
      setExpenseTitle("");
      setExpenseRupees("");
      await queryClient.invalidateQueries({ queryKey: ["event-workspace", id] });
      Alert.alert("Saved", "Personal expense synced with Web!");
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.message || "Failed");
    }
  };

  const handleQRCheckIn = async () => {
    if (!qrToken.trim()) return;
    try {
      const res = await api.post(`/api/events/${id}/checkin`, { qrToken: qrToken.trim() });
      setQrToken("");
      await queryClient.invalidateQueries({ queryKey: ["event-workspace", id] });
      Alert.alert("Checked In", `${res.data.data.name} checked in!`);
    } catch (err: any) {
      Alert.alert("Check-In Error", err?.response?.data?.message || "Invalid or duplicate QR");
    }
  };

  if (isLoading) return <ActivityIndicator size="large" color={COLORS.brand} style={{ marginTop: 40 }} />;
  if (!data?.event) return <Text style={{ padding: 20 }}>Event not found.</Text>;

  const { event, readiness, budgetSummary } = data;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      <View style={styles.card}>
        <Text style={styles.badge}>{event.eventCategory}</Text>
        <Text style={styles.title}>{event.name}</Text>
        <Text style={styles.sub}>
          {formatDateIN(event.eventDate)} • {event.city}
        </Text>
      </View>

      {readiness && (
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.sectionTitle}>Event Readiness</Text>
            <Text style={styles.score}>{readiness.scorePercent}%</Text>
          </View>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${readiness.scorePercent}%` }]} />
          </View>
          <Text style={styles.sub}>Next: {readiness.nextAction}</Text>
        </View>
      )}

      {budgetSummary && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Smart Budget</Text>
          <View style={styles.row}>
            <Text style={styles.sub}>Target Budget</Text>
            <Text style={styles.val}>{formatINR(budgetSummary.totalBudgetPaise)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.sub}>Vendor + Worker Bookings</Text>
            <Text style={styles.val}>
              {formatINR(budgetSummary.confirmedBookingsPaise + budgetSummary.workerTotalPaise)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.sub}>Personal / Offline Expenses</Text>
            <Text style={styles.val}>{formatINR(budgetSummary.personalExpensesPaise)}</Text>
          </View>
          <View style={[styles.row, { marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: COLORS.border }]}>
            <Text style={styles.sectionTitle}>Remaining</Text>
            <Text style={[styles.score, budgetSummary.overBudget && { color: COLORS.danger }]}>
              {formatINR(budgetSummary.remainingBudgetPaise)}
            </Text>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Personal expense title"
            value={expenseTitle}
            onChangeText={setExpenseTitle}
          />
          <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
            <TextInput
              style={[styles.input, { flex: 1, marginTop: 0 }]}
              placeholder="Amount (₹)"
              keyboardType="numeric"
              value={expenseRupees}
              onChangeText={setExpenseRupees}
            />
            <TouchableOpacity style={styles.btn} onPress={handleAddExpense}>
              <Text style={styles.btnText}>+ Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Guest QR Check-In ({event.guests?.length || 0} guests)</Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TextInput
            style={[styles.input, { flex: 1, marginTop: 0 }]}
            placeholder="Enter QR Token (QR-...)"
            value={qrToken}
            onChangeText={setQrToken}
          />
          <TouchableOpacity style={[styles.btn, { backgroundColor: COLORS.success }]} onPress={handleQRCheckIn}>
            <Text style={styles.btnText}>Check In</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, gap: 12 },
  card: { backgroundColor: "#FFF", padding: SPACING.md, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  badge: { fontSize: 11, fontWeight: "700", color: COLORS.brand },
  title: { fontSize: 18, fontWeight: "800", color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.inkMuted },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: COLORS.ink },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  val: { fontSize: 13, fontWeight: "700", color: COLORS.ink },
  score: { fontSize: 15, fontWeight: "800", color: COLORS.success },
  progressBg: { height: 8, backgroundColor: COLORS.successBg, borderRadius: 99, overflow: "hidden", marginVertical: 4 },
  progressFill: { height: "100%", backgroundColor: COLORS.success },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADII.sm, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, marginTop: 8 },
  btn: { backgroundColor: COLORS.brand, paddingHorizontal: 14, paddingVertical: 10, borderRadius: RADII.sm, justifyContent: "center" },
  btnText: { color: "#FFF", fontWeight: "700", fontSize: 12 },
});
