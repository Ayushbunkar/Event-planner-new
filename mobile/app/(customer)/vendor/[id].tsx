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
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { useAuthStore } from "@/services/authStore";
import { formatINR } from "../../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../../shared/designTokens";

export default function VendorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [eventDate, setEventDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [eventLocation, setEventLocation] = useState("");
  const [guestCount, setGuestCount] = useState("100");
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["vendor-detail", id],
    queryFn: async () => {
      const res = await api.get(`/api/marketplace/vendors/${id}`);
      const d = res.data.data;
      if (d?.services?.[0]?._id && !selectedServiceId) {
        setSelectedServiceId(d.services[0]._id);
      }
      return d;
    },
  });

  const handleBook = async () => {
    if (!isAuthenticated) return router.push("/(auth)/login");
    if (!eventLocation.trim()) return Alert.alert("Required", "Please enter venue/home location.");
    setSubmitting(true);
    try {
      const res = await api.post("/api/bookings", {
        vendorId: data.vendor._id,
        serviceId: selectedServiceId,
        eventDate,
        eventLocation: eventLocation.trim(),
        city: data.vendor.city,
        guestCount: Number(guestCount) || 50,
        mode: "enquiry",
      });
      await queryClient.invalidateQueries({ queryKey: ["customer-bookings"] });
      Alert.alert("Enquiry Sent", `Booking ${res.data.data.bookingCode} created!`);
      router.push("/(customer)/bookings");
    } catch (err: any) {
      Alert.alert("Failed", err?.response?.data?.message || "Could not submit booking");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) return router.push("/(auth)/login");
    try {
      const svc = data?.services?.find((s: any) => s._id === selectedServiceId);
      await api.post("/api/commerce/cart/items", {
        itemType: "vendor_service",
        vendorId: data.vendor._id,
        serviceId: selectedServiceId || null,
        title: svc ? `${data.vendor.businessName} — ${svc.title}` : data.vendor.businessName,
        eventDate,
        quantity: 1,
        estimatedPricePaise: svc?.basePricePaise || data.vendor.startingPricePaise || 0,
        eventLocation: eventLocation || data.vendor.city,
      });
      await queryClient.invalidateQueries({ queryKey: ["customer-cart"] });
      Alert.alert("Added to Cart", "Service added to your unified Event Cart!");
    } catch (err: any) {
      Alert.alert("Failed", err?.response?.data?.message || "Could not add to cart");
    }
  };

  if (isLoading) return <ActivityIndicator size="large" color={COLORS.brand} style={{ marginTop: 40 }} />;
  if (!data?.vendor) return <Text style={{ padding: 20 }}>Vendor not found.</Text>;

  const { vendor, services } = data;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: SPACING.lg, gap: 14 }}>
      <View style={styles.card}>
        <Text style={styles.badge}>{vendor.vendorType}</Text>
        <Text style={styles.title}>{vendor.businessName}</Text>
        <Text style={styles.sub}>
          {vendor.locality ? `${vendor.locality}, ` : ""}
          {vendor.city} • ★ {vendor.ratingAvg || "New"}
        </Text>
        <Text style={styles.desc}>{vendor.description}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Select Service</Text>
        {services.map((s: any) => (
          <TouchableOpacity
            key={s._id}
            style={[styles.svcRow, selectedServiceId === s._id && styles.svcActive]}
            onPress={() => setSelectedServiceId(s._id)}
          >
            <Text style={styles.svcTitle}>{s.title}</Text>
            <Text style={styles.svcPrice}>{formatINR(s.basePricePaise)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Request Quote / Book</Text>
        <Text style={styles.label}>Event Date (YYYY-MM-DD)</Text>
        <TextInput style={styles.input} value={eventDate} onChangeText={setEventDate} />
        <Text style={styles.label}>Venue / Home Address</Text>
        <TextInput
          style={styles.input}
          value={eventLocation}
          onChangeText={setEventLocation}
          placeholder="Full address & locality"
        />
        <Text style={styles.label}>Guest Count</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={guestCount}
          onChangeText={setGuestCount}
        />
        <TouchableOpacity
          style={[styles.btn, submitting && { opacity: 0.6 }]}
          onPress={handleBook}
          disabled={submitting}
        >
          <Text style={styles.btnText}>{submitting ? "Submitting..." : "Request Quotation"}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: COLORS.ink, marginTop: 8 }]}
          onPress={handleAddToCart}
        >
          <Text style={styles.btnText}>Add to Event Cart</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  card: { backgroundColor: "#FFF", padding: SPACING.md, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.border },
  badge: { fontSize: 11, fontWeight: "700", color: COLORS.brand, marginBottom: 4 },
  title: { fontSize: 20, fontWeight: "800", color: COLORS.ink },
  sub: { fontSize: 13, color: COLORS.inkMuted, marginTop: 2 },
  desc: { fontSize: 13, color: COLORS.ink, marginTop: 8, lineHeight: 19 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.ink, marginBottom: 8 },
  svcRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  svcActive: { borderColor: COLORS.brand, backgroundColor: COLORS.brandLight },
  svcTitle: { fontSize: 13, fontWeight: "600", color: COLORS.ink, flex: 1 },
  svcPrice: { fontSize: 14, fontWeight: "800", color: COLORS.brandDark },
  label: { fontSize: 12, fontWeight: "600", color: COLORS.inkMuted, marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADII.sm, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  btn: { backgroundColor: COLORS.brand, paddingVertical: 14, borderRadius: RADII.md, alignItems: "center", marginTop: 14 },
  btnText: { color: "#FFF", fontWeight: "700", fontSize: 15 },
});
