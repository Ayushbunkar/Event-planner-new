import React from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, Alert } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";

export default function AdminOperationsScreen() {
  const queryClient = useQueryClient();

  const { data, refetch, isRefetching } = useQuery({
    queryKey: ["ops-dashboard"],
    queryFn: async () => {
      const res = await api.get("/api/platform/ops/dashboard");
      return res.data.data;
    },
  });

  const verifyBooking = async (id: string) => {
    await api.put(`/api/platform/ops/bookings/${id}/verify`, { opsVerified: true });
    await queryClient.invalidateQueries({ queryKey: ["ops-dashboard"] });
    Alert.alert("Verified", "Booking verified by Operations");
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      <Text style={styles.section}>
        Pending Ops Bookings ({data?.unverifiedBookings?.length || 0})
      </Text>
      {data?.unverifiedBookings?.map((b: any) => (
        <View key={b._id} style={styles.card}>
          <Text style={styles.title}>{b.bookingCode}</Text>
          <Text style={styles.sub}>
            {b.customerId?.name} → {b.vendorId?.businessName}
          </Text>
          <TouchableOpacity style={styles.btn} onPress={() => verifyBooking(b._id)}>
            <Text style={styles.btnText}>Verify Booking</Text>
          </TouchableOpacity>
        </View>
      ))}

      <Text style={[styles.section, { marginTop: 14 }]}>
        Worker Check-Ins & Replacements ({data?.workerBookings?.length || 0})
      </Text>
      {data?.workerBookings?.map((wb: any) => (
        <View key={wb._id} style={styles.card}>
          <Text style={styles.title}>
            {wb.bookingCode} • {wb.status}
          </Text>
          <Text style={styles.sub}>
            {wb.workerId?.displayName} ({wb.categoryLabel}) • {wb.dateKey}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, gap: 10 },
  section: { fontSize: 16, fontWeight: "700", color: COLORS.ink },
  card: { backgroundColor: "#FFF", padding: SPACING.md, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.border },
  title: { fontSize: 15, fontWeight: "700", color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.inkMuted, marginTop: 2 },
  btn: { marginTop: 10, backgroundColor: COLORS.success, paddingVertical: 9, borderRadius: RADII.sm, alignItems: "center" },
  btnText: { color: "#FFF", fontWeight: "700", fontSize: 12 },
});
