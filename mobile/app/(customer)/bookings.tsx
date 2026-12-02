import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { useAuthStore } from "@/services/authStore";
import { formatINR, formatDateIN } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";
import type { BookingSummary, WorkerBookingSummary } from "../../../shared/types";

export default function CustomerBookingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [subTab, setSubTab] = useState<"vendors" | "workers" | "cart" | "rfq">("vendors");

  const { data, refetch, isRefetching } = useQuery({
    queryKey: ["customer-bookings"],
    enabled: isAuthenticated,
    queryFn: async () => {
      const [bkRes, wbRes, cartRes, rfqRes] = await Promise.all([
        api.get("/api/bookings/my"),
        api.get("/api/workers/bookings/my"),
        api.get("/api/commerce/cart").catch(() => ({ data: { data: { cart: { items: [] }, combinedEstimatedPaise: 0 } } })),
        api.get("/api/commerce/rfq").catch(() => ({ data: { data: [] } })),
      ]);
      return {
        vendorBookings: (bkRes.data.data || []) as BookingSummary[],
        workerBookings: (wbRes.data.data || []) as WorkerBookingSummary[],
        cartItems: (cartRes.data.data?.cart?.items || []) as any[],
        cartTotalPaise: (cartRes.data.data?.combinedEstimatedPaise || 0) as number,
        rfqs: (rfqRes.data.data || []) as any[],
      };
    },
  });

  const handleCheckoutCart = async () => {
    try {
      const res = await api.post("/api/commerce/cart/checkout", { eventLocation: "Indore" });
      await queryClient.invalidateQueries({ queryKey: ["customer-bookings"] });
      Alert.alert(
        "Checkout Complete",
        `Created ${res.data.data?.createdBookings?.length || 0} vendor enquiries.`
      );
      setSubTab("vendors");
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.message || "Checkout failed");
    }
  };

  const handleConfirmWorkerCompletion = async (id: string) => {
    try {
      await api.put(`/api/workers/bookings/${id}/action`, { action: "ConfirmCompletion" });
      await queryClient.invalidateQueries({ queryKey: ["customer-bookings"] });
      Alert.alert("Confirmed", "Work completion confirmed & payout released!");
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.message || "Failed");
    }
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Your Bookings & Quotations</Text>
        <TouchableOpacity style={styles.btn} onPress={() => router.push("/(auth)/login")}>
          <Text style={styles.btnText}>Login to View Bookings</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, subTab === "vendors" && styles.tabActive]}
          onPress={() => setSubTab("vendors")}
        >
          <Text style={[styles.tabText, subTab === "vendors" && styles.tabTextActive]}>
            Vendors ({data?.vendorBookings?.length || 0})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, subTab === "workers" && styles.tabActive]}
          onPress={() => setSubTab("workers")}
        >
          <Text style={[styles.tabText, subTab === "workers" && styles.tabTextActive]}>
            Workers ({data?.workerBookings?.length || 0})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, subTab === "cart" && styles.tabActive]}
          onPress={() => setSubTab("cart")}
        >
          <Text style={[styles.tabText, subTab === "cart" && styles.tabTextActive]}>
            Cart ({data?.cartItems?.length || 0})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, subTab === "rfq" && styles.tabActive]}
          onPress={() => setSubTab("rfq")}
        >
          <Text style={[styles.tabText, subTab === "rfq" && styles.tabTextActive]}>
            RFQ ({data?.rfqs?.length || 0})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
      >
        {subTab === "vendors" ? (
          data?.vendorBookings?.map((b) => (
            <View key={b._id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.code}>{b.bookingCode}</Text>
                <Text style={styles.status}>{b.status}</Text>
              </View>
              <Text style={styles.title}>{b.vendorId?.businessName || "Vendor"}</Text>
              <Text style={styles.sub}>
                {formatDateIN(b.eventDate)} • {b.eventLocation}
              </Text>
              <View style={[styles.row, { marginTop: 8 }]}>
                <Text style={styles.money}>Total: {formatINR(b.pricing?.totalPaise)}</Text>
                <Text style={styles.paid}>Paid: {formatINR(b.pricing?.paidPaise)}</Text>
              </View>
            </View>
          ))
        ) : subTab === "workers" ? (
          data?.workerBookings?.map((wb) => (
            <View key={wb._id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.code}>{wb.bookingCode}</Text>
                <Text style={styles.status}>{wb.status}</Text>
              </View>
              <Text style={styles.title}>
                {wb.workerId?.displayName} ({wb.workerCount} worker)
              </Text>
              <Text style={styles.sub}>
                {wb.dateKey} • {wb.shift} Shift • {formatINR(wb.pricing?.totalPaise)}
              </Text>
              {["Confirmed", "CheckedIn"].includes(wb.status) && (
                <TouchableOpacity
                  style={[styles.btn, { marginTop: 10, backgroundColor: COLORS.success }]}
                  onPress={() => handleConfirmWorkerCompletion(wb._id)}
                >
                  <Text style={styles.btnText}>Confirm Work Completed</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        ) : subTab === "cart" ? (
          <View style={{ gap: 10 }}>
            {data?.cartItems?.length === 0 ? (
              <Text style={styles.sub}>Your Event Cart is empty.</Text>
            ) : (
              <>
                {data?.cartItems?.map((ci) => (
                  <View key={ci._id} style={styles.card}>
                    <Text style={styles.code}>{ci.itemType}</Text>
                    <Text style={styles.title}>{ci.title}</Text>
                    <Text style={styles.money}>{formatINR(ci.estimatedPricePaise)}</Text>
                  </View>
                ))}
                <TouchableOpacity style={styles.btn} onPress={handleCheckoutCart}>
                  <Text style={styles.btnText}>
                    Checkout Split Enquiries ({formatINR(data?.cartTotalPaise || 0)})
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {data?.rfqs?.map((rfq) => (
              <View key={rfq._id} style={styles.card}>
                <Text style={styles.code}>{rfq.categorySlug} • {rfq.status}</Text>
                <Text style={styles.title}>{rfq.title}</Text>
                <Text style={styles.sub}>
                  {rfq.city} • Max Budget {formatINR(rfq.maxBudgetPaise)} • {rfq.bids?.length || 0} quotes
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, gap: 12 },
  tabs: { flexDirection: "row", gap: 8, padding: SPACING.md },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  tabActive: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  tabText: { fontSize: 13, fontWeight: "600", color: COLORS.ink },
  tabTextActive: { color: "#FFF" },
  list: { paddingHorizontal: SPACING.md, paddingBottom: 24, gap: 10 },
  card: {
    backgroundColor: "#FFF",
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  code: { fontSize: 11, fontWeight: "700", color: COLORS.brand },
  status: { fontSize: 11, fontWeight: "700", color: COLORS.inkMuted },
  title: { fontSize: 15, fontWeight: "700", color: COLORS.ink, marginTop: 4 },
  sub: { fontSize: 12, color: COLORS.inkSubtle, marginTop: 2 },
  money: { fontSize: 13, fontWeight: "700", color: COLORS.ink },
  paid: { fontSize: 13, fontWeight: "700", color: COLORS.success },
  btn: { backgroundColor: COLORS.brand, paddingVertical: 11, paddingHorizontal: 16, borderRadius: RADII.sm, alignItems: "center" },
  btnText: { color: "#FFF", fontWeight: "700", fontSize: 13 },
});
