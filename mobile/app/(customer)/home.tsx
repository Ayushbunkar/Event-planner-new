import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Search, MapPin, Star, ShieldCheck } from "lucide-react-native";
import { api } from "@/services/api";
import { formatINR } from "../../../shared/constants";
import { COLORS, RADII, SPACING } from "../../../shared/designTokens";
import type { ServiceCategory, VendorSummary, WorkerSummary } from "../../../shared/types";

export default function CustomerHomeScreen() {
  const router = useRouter();
  const [searchText, setSearchText] = useState("");
  const [city, setCity] = useState("");

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["customer-home"],
    queryFn: async () => {
      const [catRes, venRes, wrkRes, pkgRes] = await Promise.all([
        api.get("/api/marketplace/categories"),
        api.get("/api/marketplace/vendors?limit=6"),
        api.get("/api/workers"),
        api.get("/api/marketplace/packages"),
      ]);
      return {
        categories: (catRes.data.data || []) as ServiceCategory[],
        vendors: (venRes.data.data || []) as VendorSummary[],
        workers: ((wrkRes.data.data || []) as WorkerSummary[]).slice(0, 5),
        packages: pkgRes.data.data || [],
      };
    },
  });

  const handleSearch = () => {
    router.push({
      pathname: "/(customer)/explore",
      params: { q: searchText.trim(), city: city.trim() },
    });
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={COLORS.brand} />}
    >
      {/* Hero Banner */}
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>Har Khushi, Har Budget Mein.</Text>
        <Text style={styles.heroSub}>
          Book verified pandits, bais, waiters, caterers, tents & gardens on one platform.
        </Text>

        <View style={styles.searchBox}>
          <View style={styles.inputRow}>
            <Search size={18} color={COLORS.inkSubtle} />
            <TextInput
              style={styles.searchInput}
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Search pandit, bai, waiter, DJ, garden..."
              placeholderTextColor={COLORS.inkSubtle}
              returnKeyType="search"
              onSubmitEditing={handleSearch}
            />
          </View>
          <View style={styles.cityRow}>
            <MapPin size={16} color={COLORS.brand} />
            <TextInput
              style={styles.cityInput}
              value={city}
              onChangeText={setCity}
              placeholder="City (Indore, Jaipur...)"
              placeholderTextColor={COLORS.inkSubtle}
            />
            <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
              <Text style={styles.searchBtnText}>Search</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={COLORS.brand} style={{ marginTop: 32 }} />
      ) : (
        <View style={styles.body}>
          {/* Categories */}
          <Text style={styles.sectionTitle}>Categories</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
            {data?.categories.slice(0, 10).map((cat) => (
              <TouchableOpacity
                key={cat._id}
                style={styles.catChip}
                onPress={() =>
                  router.push({ pathname: "/(customer)/explore", params: { q: cat.nameEn } })
                }
              >
                <Text style={styles.catChipText}>{cat.nameEn}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Event Workers */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Book Event Workers</Text>
            <TouchableOpacity onPress={() => router.push("/(customer)/explore")}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
            {data?.workers.map((w) => (
              <TouchableOpacity
                key={w._id}
                style={styles.workerCard}
                onPress={() =>
                  router.push({ pathname: "/(customer)/explore", params: { tab: "workers" } })
                }
              >
                <Text style={styles.badgeText}>{w.categoryLabel}</Text>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {w.displayName}
                </Text>
                <Text style={styles.cardSub}>
                  {w.locality ? `${w.locality}, ` : ""}
                  {w.city}
                </Text>
                <Text style={styles.priceText}>
                  {formatINR(w.ratePaise)}/{w.pricingModel.replace("per_", "")}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Verified Local Vendors */}
          <Text style={[styles.sectionTitle, { marginTop: SPACING.lg }]}>
            Verified Local Vendors
          </Text>
          {data?.vendors.map((v) => (
            <TouchableOpacity
              key={v._id}
              style={styles.vendorCard}
              onPress={() => router.push(`/(customer)/vendor/${v.slug || v._id}`)}
            >
              <View style={styles.vendorTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.badgeText}>{v.vendorType}</Text>
                  <Text style={styles.cardTitle}>{v.businessName}</Text>
                  <Text style={styles.cardSub}>
                    {v.locality ? `${v.locality}, ` : ""}
                    {v.city} • {v.experienceYears}y exp
                  </Text>
                </View>
                <View style={styles.ratingBox}>
                  <Star size={12} color={COLORS.success} fill={COLORS.success} />
                  <Text style={styles.ratingText}>{v.ratingAvg || "New"}</Text>
                </View>
              </View>
              <View style={styles.vendorBottom}>
                <View style={styles.verifiedRow}>
                  <ShieldCheck size={14} color={COLORS.success} />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
                <Text style={styles.priceText}>From {formatINR(v.startingPricePaise)}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  hero: {
    backgroundColor: COLORS.brandLight,
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: "#FED7AA",
  },
  heroTitle: { fontSize: 22, fontWeight: "800", color: COLORS.ink },
  heroSub: { fontSize: 13, color: COLORS.inkMuted, marginTop: 4, marginBottom: SPACING.md },
  searchBox: {
    backgroundColor: "#FFF",
    borderRadius: RADII.md,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 6 },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.ink, paddingVertical: 6 },
  cityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 6,
  },
  cityInput: { flex: 1, fontSize: 13, color: COLORS.ink, paddingVertical: 4 },
  searchBtn: {
    backgroundColor: COLORS.brand,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.sm,
  },
  searchBtnText: { color: "#FFF", fontWeight: "700", fontSize: 13 },
  body: { padding: SPACING.lg, paddingBottom: 32 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: SPACING.md },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: COLORS.ink, marginBottom: SPACING.sm },
  seeAll: { fontSize: 13, fontWeight: "600", color: COLORS.brand },
  hScroll: { marginBottom: SPACING.sm },
  catChip: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    marginRight: 8,
  },
  catChipText: { fontSize: 12, fontWeight: "600", color: COLORS.ink },
  workerCard: {
    width: 185,
    backgroundColor: "#FFF",
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 10,
  },
  vendorCard: {
    backgroundColor: "#FFF",
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  vendorTop: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  vendorBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  badgeText: { fontSize: 11, fontWeight: "700", color: COLORS.brand, marginBottom: 4 },
  cardTitle: { fontSize: 15, fontWeight: "700", color: COLORS.ink },
  cardSub: { fontSize: 12, color: COLORS.inkSubtle, marginTop: 2 },
  priceText: { fontSize: 14, fontWeight: "800", color: COLORS.ink, marginTop: 6 },
  ratingBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.sm,
    height: 26,
  },
  ratingText: { fontSize: 12, fontWeight: "700", color: COLORS.success },
  verifiedRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  verifiedText: { fontSize: 12, fontWeight: "600", color: COLORS.success },
});
