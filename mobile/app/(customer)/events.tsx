import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { useAuthStore } from "@/services/authStore";
import { formatINR, formatDateIN } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";
import type { EventSummary } from "../../../shared/types";

export default function CustomerEventsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [eventCategory, setEventCategory] = useState("Birthdays");
  const [eventDate, setEventDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [city, setCity] = useState("Indore");
  const [budgetRupees, setBudgetRupees] = useState("25000");

  const { data: events = [], refetch, isRefetching } = useQuery({
    queryKey: ["customer-events"],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await api.get("/api/events");
      return (res.data.data || []) as EventSummary[];
    },
  });

  const handleCreate = async () => {
    if (!name.trim() || !city.trim()) {
      return Alert.alert("Required", "Event name and city are required.");
    }
    try {
      await api.post("/api/events", {
        name: name.trim(),
        eventCategory,
        eventDate,
        city: city.trim(),
        budgetPaise: Number(budgetRupees || 0) * 100,
      });
      await queryClient.invalidateQueries({ queryKey: ["customer-events"] });
      setShowCreate(false);
      setName("");
      Alert.alert("Created", "Event synced with Web & Mobile!");
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.message || "Failed to create event");
    }
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.centerBox}>
        <Text style={styles.title}>Manage Your Family Events</Text>
        <Text style={styles.sub}>Login to create events and sync them across Web & Mobile.</Text>
        <TouchableOpacity style={styles.btn} onPress={() => router.push("/(auth)/login")}>
          <Text style={styles.btnText}>Login / Register</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
      >
        <TouchableOpacity style={styles.btn} onPress={() => setShowCreate(true)}>
          <Text style={styles.btnText}>+ Create New Event</Text>
        </TouchableOpacity>

        {events.map((ev) => (
          <TouchableOpacity
            key={ev._id}
            style={styles.card}
            onPress={() => router.push(`/(customer)/event/${ev._id}`)}
          >
            <Text style={styles.badge}>{ev.eventCategory}</Text>
            <Text style={styles.title}>{ev.name}</Text>
            <Text style={styles.sub}>
              {formatDateIN(ev.eventDate)} • {ev.city} • {ev.guestCount} guests
            </Text>
            <Text style={styles.budget}>
              Budget: {formatINR(ev.budgetPaise)} • Tap for Workspace →
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal visible={showCreate} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.title}>New Family Event</Text>
            <TextInput
              style={styles.input}
              placeholder="Event Name (e.g., Sister's Wedding)"
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Category (Weddings, Birthdays, Griha Pravesh)"
              value={eventCategory}
              onChangeText={setEventCategory}
            />
            <TextInput
              style={styles.input}
              placeholder="Date (YYYY-MM-DD)"
              value={eventDate}
              onChangeText={setEventDate}
            />
            <TextInput style={styles.input} placeholder="City" value={city} onChangeText={setCity} />
            <TextInput
              style={styles.input}
              placeholder="Budget (₹)"
              keyboardType="numeric"
              value={budgetRupees}
              onChangeText={setBudgetRupees}
            />
            <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
              <TouchableOpacity
                style={[styles.btn, { flex: 1, backgroundColor: COLORS.border }]}
                onPress={() => setShowCreate(false)}
              >
                <Text style={[styles.btnText, { color: COLORS.ink }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={handleCreate}>
                <Text style={styles.btnText}>Save Event</Text>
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
  centerBox: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, gap: 10 },
  list: { padding: SPACING.md, gap: 12 },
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
  budget: { fontSize: 13, fontWeight: "700", color: COLORS.success, marginTop: 8 },
  btn: { backgroundColor: COLORS.brand, paddingVertical: 12, paddingHorizontal: 18, borderRadius: RADII.md, alignItems: "center" },
  btnText: { color: "#FFF", fontWeight: "700", fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: "#FFF", borderTopLeftRadius: RADII.lg, borderTopRightRadius: RADII.lg, padding: SPACING.xl, gap: 10 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADII.sm, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
});
