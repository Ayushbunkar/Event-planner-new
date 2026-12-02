import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search } from "lucide-react-native";
import { api } from "@/services/api";
import { useAuthStore } from "@/services/authStore";
import { formatINR } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";
import type { VendorSummary, WorkerSummary } from "../../../shared/types";

export default function ExploreScreen() {
  const params = useLocalSearchParams<{ q?: string; city?: string; tab?: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [q, setQ] = useState(params.q || "");
  const [city, setCity] = useState(params.city || "");
  const [activeTab, setActiveTab] = useState<"vendors" | "workers">(
    params.tab === "workers" ? "workers" : "vendors"
  );

  // Quick Worker Booking Modal
  const [selectedWorker, setSelectedWorker] = useState<WorkerSummary | null>(null);
  const [dateKey, setDateKey] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [workerCount, setWorkerCount] = useState("1");
  const [durationUnits, setDurationUnits] = useState("4");
  const [exactAddress, setExactAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["unified-search", q, city],
    queryFn: async () => {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (city.trim()) sp.set("city", city.trim());
      const res = await api.get(`/api/marketplace/search?${sp.toString()}`);
      return res.data.data as {
        vendors: VendorSummary[];
        workers: WorkerSummary[];
      };
    },
  });

  const handleBookWorker = async () => {
    if (!isAuthenticated) {
      setSelectedWorker(null);
      return router.push("/(auth)/login");
    }
    if (!exactAddress.trim()) {
      return Alert.alert("Required", "Please enter your event/home address.");
    }
    setSubmitting(true);
    try {
      await api.post("/api/workers/bookings", {
        workerId: selectedWorker?._id,
        dateKey,
        workerCount: Number(workerCount) || 1,
        durationUnits: Number(durationUnits) || 4,
        exactAddress: exactAddress.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ["customer-bookings"] });
      Alert.alert("Success", "Worker booking request sent!");
      setSelectedWorker(null);
      setExactAddress("");
      router.push("/(customer)/bookings");
    } catch (err: any) {
      Alert.alert("Booking Failed", err?.response?.data?.message || "Try again");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Search size={16} color={COLORS.inkSubtle} />
        <TextInput
          style={styles.input}
          value={q}
          onChangeText={setQ}
          placeholder="e.g. 2 bai Vijay Nagar, pandit, 3 waiter..."
          onSubmitEditing={() => refetch()}
        />
        <TextInput
          style={[styles.input, { maxWidth: 95, borderLeftWidth: 1, borderLeftColor: COLORS.border, paddingLeft: 8 }]}
          value={city}
          onChangeText={setCity}
          placeholder="City"
          onSubmitEditing={() => refetch()}
        />
        <TouchableOpacity style={styles.goBtn} onPress={() => refetch()}>
          <Text style={styles.goBtnText}>Go</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === "vendors" && styles.tabBtnActive]}
          onPress={() => setActiveTab("vendors")}
        >
          <Text style={[styles.tabText, activeTab === "vendors" && styles.tabTextActive]}>
            Vendors ({data?.vendors?.length || 0})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === "workers" && styles.tabBtnActive]}
          onPress={() => setActiveTab("workers")}
        >
          <Text style={[styles.tabText, activeTab === "workers" && styles.tabTextActive]}>
            Workers ({data?.workers?.length || 0})
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={COLORS.brand} style={{ marginTop: 32 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {activeTab === "vendors"
            ? data?.vendors?.map((v) => (
                <TouchableOpacity
                  key={v._id}
                  style={styles.card}
                  onPress={() => router.push(`/(customer)/vendor/${v.slug || v._id}`)}
                >
                  <Text style={styles.badge}>{v.vendorType}</Text>
                  <Text style={styles.title}>{v.businessName}</Text>
                  <Text style={styles.sub}>
                    {v.locality ? `${v.locality}, ` : ""}
                    {v.city} • From {formatINR(v.startingPricePaise)}
                  </Text>
                </TouchableOpacity>
              ))
            : data?.workers?.map((w) => (
                <View key={w._id} style={styles.card}>
                  <Text style={styles.badge}>{w.categoryLabel}</Text>
                  <Text style={styles.title}>{w.displayName}</Text>
                  <Text style={styles.sub}>
                    {w.locality ? `${w.locality}, ` : ""}
                    {w.city} • {formatINR(w.ratePaise)}/{w.pricingModel.replace("per_", "")}
                  </Text>
                  <TouchableOpacity
                    style={styles.bookBtn}
                    onPress={() => setSelectedWorker(w)}
                  >
                    <Text style={styles.bookBtnText}>Book Worker</Text>
                  </TouchableOpacity>
                </View>
              ))}
        </ScrollView>
      )}

      <Modal visible={Boolean(selectedWorker)} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.title}>Book {selectedWorker?.displayName}</Text>
            <Text style={styles.sub}>
              Rate: {formatINR(selectedWorker?.ratePaise || 0)}/
              {selectedWorker?.pricingModel.replace("per_", "")}
            </Text>

            <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
            <TextInput style={styles.modalInput} value={dateKey} onChangeText={setDateKey} />

            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Workers</Text>
                <TextInput
                  style={styles.modalInput}
                  keyboardType="numeric"
                  value={workerCount}
                  onChangeText={setWorkerCount}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Hours / Units</Text>
                <TextInput
                  style={styles.modalInput}
                  keyboardType="numeric"
                  value={durationUnits}
                  onChangeText={setDurationUnits}
                />
              </View>
            </View>

            <Text style={styles.label}>Full Venue / Home Address</Text>
            <TextInput
              style={styles.modalInput}
              value={exactAddress}
              onChangeText={setExactAddress}
              placeholder="House no, Street, Locality"
            />

            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={[styles.tabBtn, { flex: 1 }]}
                onPress={() => setSelectedWorker(null)}
              >
                <Text style={styles.tabText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.goBtn, { flex: 1, alignItems: "center", paddingVertical: 12 }]}
                onPress={handleBookWorker}
                disabled={submitting}
              >
                <Text style={styles.goBtnText}>{submitting ? "Booking..." : "Confirm Request"}</Text>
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
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    margin: SPACING.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  input: { flex: 1, fontSize: 13, color: COLORS.ink, paddingVertical: 6 },
  goBtn: { backgroundColor: COLORS.brand, paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADII.sm },
  goBtnText: { color: "#FFF", fontWeight: "700", fontSize: 13 },
  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: SPACING.md, marginBottom: SPACING.sm },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  tabBtnActive: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  tabText: { fontSize: 13, fontWeight: "600", color: COLORS.ink },
  tabTextActive: { color: "#FFF" },
  list: { padding: SPACING.md, gap: 10 },
  card: {
    backgroundColor: "#FFF",
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badge: { fontSize: 11, fontWeight: "700", color: COLORS.brand, marginBottom: 4 },
  title: { fontSize: 16, fontWeight: "700", color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.inkMuted, marginTop: 2 },
  bookBtn: {
    marginTop: 10,
    backgroundColor: COLORS.brand,
    paddingVertical: 9,
    borderRadius: RADII.sm,
    alignItems: "center",
  },
  bookBtnText: { color: "#FFF", fontWeight: "700", fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  modalCard: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: RADII.lg,
    borderTopRightRadius: RADII.lg,
    padding: SPACING.xl,
  },
  label: { fontSize: 12, fontWeight: "600", color: COLORS.inkMuted, marginTop: 10, marginBottom: 4 },
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
});
