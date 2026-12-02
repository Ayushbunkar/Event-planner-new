import React from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, Alert } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";

export default function AdminApprovalsScreen() {
  const queryClient = useQueryClient();

  const { data, refetch, isRefetching } = useQuery({
    queryKey: ["admin-approvals"],
    queryFn: async () => {
      const [ven, wrk] = await Promise.all([
        api.get("/api/platform/admin/vendors"),
        api.get("/api/platform/admin/workers"),
      ]);
      return { vendors: ven.data.data || [], workers: wrk.data.data || [] };
    },
  });

  const verifyVendor = async (id: string, verificationStatus: string) => {
    await api.put(`/api/platform/admin/vendors/${id}/verify`, { verificationStatus });
    await queryClient.invalidateQueries({ queryKey: ["admin-approvals"] });
    Alert.alert("Updated", `Vendor ${verificationStatus}`);
  };

  const verifyWorker = async (id: string, verificationStatus: string) => {
    await api.put(`/api/platform/admin/workers/${id}/verify`, { verificationStatus });
    await queryClient.invalidateQueries({ queryKey: ["admin-approvals"] });
    Alert.alert("Updated", `Worker ${verificationStatus}`);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      <Text style={styles.section}>Vendors ({data?.vendors?.length || 0})</Text>
      {data?.vendors?.map((v: any) => (
        <View key={v._id} style={styles.card}>
          <Text style={styles.title}>{v.businessName}</Text>
          <Text style={styles.sub}>
            {v.city} • {v.verificationStatus}
          </Text>
          <View style={styles.row}>
            <TouchableOpacity style={[styles.btn, { backgroundColor: COLORS.success }]} onPress={() => verifyVendor(v._id, "Approved")}>
              <Text style={styles.btnText}>Approve</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, { backgroundColor: COLORS.danger }]} onPress={() => verifyVendor(v._id, "Rejected")}>
              <Text style={styles.btnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <Text style={[styles.section, { marginTop: 14 }]}>Workers ({data?.workers?.length || 0})</Text>
      {data?.workers?.map((w: any) => (
        <View key={w._id} style={styles.card}>
          <Text style={styles.title}>{w.displayName}</Text>
          <Text style={styles.sub}>
            {w.categoryLabel} • {w.city} • {w.verificationStatus}
          </Text>
          <View style={styles.row}>
            <TouchableOpacity style={[styles.btn, { backgroundColor: COLORS.success }]} onPress={() => verifyWorker(w._id, "Approved")}>
              <Text style={styles.btnText}>Approve</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, { backgroundColor: COLORS.danger }]} onPress={() => verifyWorker(w._id, "Suspended")}>
              <Text style={styles.btnText}>Suspend</Text>
            </TouchableOpacity>
          </View>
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
  row: { flexDirection: "row", gap: 8, marginTop: 10 },
  btn: { flex: 1, paddingVertical: 9, borderRadius: RADII.sm, alignItems: "center" },
  btnText: { color: "#FFF", fontWeight: "700", fontSize: 12 },
});
