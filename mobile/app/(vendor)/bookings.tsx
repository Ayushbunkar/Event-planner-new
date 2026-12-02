import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { formatINR, formatDateIN } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";
import type { BookingSummary } from "../../../shared/types";

export default function VendorBookingsScreen() {
  const queryClient = useQueryClient();
  const [quoteTarget, setQuoteTarget] = useState<BookingSummary | null>(null);
  const [serviceName, setServiceName] = useState("Event Service");
  const [priceRupees, setPriceRupees] = useState("5000");
  const [advanceRupees, setAdvanceRupees] = useState("1500");

  const { data: bookings = [], refetch, isRefetching } = useQuery({
    queryKey: ["vendor-bookings"],
    queryFn: async () => {
      const res = await api.get("/api/bookings/vendor");
      return (res.data.data || []) as BookingSummary[];
    },
  });

  const handleSendQuote = async () => {
    if (!quoteTarget) return;
    try {
      await api.post(`/api/bookings/${quoteTarget._id}/quotations`, {
        items: [
          {
            serviceName,
            quantity: 1,
            unitPricePaise: Number(priceRupees || 0) * 100,
          },
        ],
        advanceRequiredPaise: Number(advanceRupees || 0) * 100,
      });
      await queryClient.invalidateQueries({ queryKey: ["vendor-bookings"] });
      Alert.alert("Sent", "Quotation sent to customer (synced with Web)!");
      setQuoteTarget(null);
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.message || "Failed to send quote");
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
      >
        {bookings.map((b) => (
          <View key={b._id} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.code}>{b.bookingCode}</Text>
              <Text style={styles.status}>{b.status}</Text>
            </View>
            <Text style={styles.title}>{b.customerId?.name || "Customer"}</Text>
            <Text style={styles.sub}>
              {formatDateIN(b.eventDate)} • {b.eventLocation} • {b.guestCount} guests
            </Text>
            <Text style={styles.price}>Total: {formatINR(b.pricing?.totalPaise)}</Text>
            <TouchableOpacity style={styles.btn} onPress={() => setQuoteTarget(b)}>
              <Text style={styles.btnText}>Send / Revise Quotation</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <Modal visible={Boolean(quoteTarget)} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.title}>Send Quotation ({quoteTarget?.bookingCode})</Text>
            <TextInput style={styles.input} value={serviceName} onChangeText={setServiceName} placeholder="Service" />
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={priceRupees}
              onChangeText={setPriceRupees}
              placeholder="Total Price (₹)"
            />
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={advanceRupees}
              onChangeText={setAdvanceRupees}
              placeholder="Advance Required (₹)"
            />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                style={[styles.btn, { flex: 1, backgroundColor: COLORS.border }]}
                onPress={() => setQuoteTarget(null)}
              >
                <Text style={[styles.btnText, { color: COLORS.ink }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={handleSendQuote}>
                <Text style={styles.btnText}>Send Quote</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, gap: 10 },
  card: { backgroundColor: "#FFF", padding: SPACING.md, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.border },
  row: { flexDirection: "row", justifyContent: "space-between" },
  code: { fontSize: 11, fontWeight: "700", color: COLORS.brand },
  status: { fontSize: 11, fontWeight: "700", color: COLORS.inkMuted },
  title: { fontSize: 16, fontWeight: "700", color: COLORS.ink, marginTop: 4 },
  sub: { fontSize: 12, color: COLORS.inkSubtle, marginTop: 2 },
  price: { fontSize: 14, fontWeight: "700", color: COLORS.ink, marginTop: 6 },
  btn: { marginTop: 10, backgroundColor: COLORS.brand, paddingVertical: 10, borderRadius: RADII.sm, alignItems: "center" },
  btnText: { color: "#FFF", fontWeight: "700", fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: "#FFF", borderTopLeftRadius: RADII.lg, borderTopRightRadius: RADII.lg, padding: SPACING.xl, gap: 10 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADII.sm, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
});
