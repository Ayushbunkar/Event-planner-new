import React from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { formatINR } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";

export default function VendorServicesScreen() {
  const { data, refetch, isRefetching } = useQuery({
    queryKey: ["vendor-dashboard"],
    queryFn: async () => {
      const res = await api.get("/api/vendor/me");
      return res.data.data;
    },
  });

  const services = data?.services || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      {services.map((s: any) => (
        <View key={s._id} style={styles.card}>
          <Text style={styles.cat}>{s.categoryId?.nameEn || "Service"}</Text>
          <Text style={styles.title}>{s.title}</Text>
          <Text style={styles.price}>
            {formatINR(s.basePricePaise)} ({s.pricingModel})
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, gap: 10 },
  card: { backgroundColor: "#FFF", padding: SPACING.md, borderRadius: RADII.md, borderWidth: 1, borderColor: COLORS.border },
  cat: { fontSize: 11, fontWeight: "700", color: COLORS.brand },
  title: { fontSize: 16, fontWeight: "700", color: COLORS.ink, marginTop: 4 },
  price: { fontSize: 14, fontWeight: "700", color: COLORS.success, marginTop: 4 },
});
