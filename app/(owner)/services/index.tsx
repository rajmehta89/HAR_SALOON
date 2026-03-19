import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme";
import Colors from "@/constants/colors";
import { getServices, getBookings } from "@/lib/storage";
import type { Service } from "@/lib/storage";
import { PieChart, type PieSlice } from "@/components/PieChart";

const CHART_COLORS = [
  Colors.primary,
  Colors.secondary,
  "#8B5CF6",
  "#F59E0B",
  "#10B981",
  "#EC4899",
];

export default function ServicesDashboard() {
  const { user } = useAuth();
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const salonId = user?.salonId ?? "salon-1";
  const { data: services = [], isLoading: servicesLoading } = useQuery({
    queryKey: ["services", salonId],
    queryFn: () => getServices(salonId),
  });
  const { data: bookings = [], isLoading: bookingsLoading } = useQuery({
    queryKey: ["bookings", salonId],
    queryFn: () => getBookings({ salonId }),
  });

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["services"] });
    queryClient.invalidateQueries({ queryKey: ["bookings"] });
  }, [queryClient]);

  // Revenue by service (completed only)
  const revenueByService = bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((acc, b) => {
      acc[b.serviceName] = (acc[b.serviceName] || 0) + b.price;
      return acc;
    }, {} as Record<string, number>);

  const pieData: PieSlice[] = Object.entries(revenueByService)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, value], i) => ({
      label,
      value,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));

  // Bookings count per service
  const bookingsByServiceId = bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((acc, b) => {
      acc[b.serviceId] = (acc[b.serviceId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

  const totalBookings = Object.values(bookingsByServiceId).reduce((a, b) => a + b, 0);
  const avgBookingsPerService =
    services.length > 0 ? totalBookings / services.length : 0;

  const totalRevenue = bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((sum, b) => sum + b.price, 0);
  const avgPrice =
    services.length > 0
      ? services.reduce((s, svc) => s + svc.price, 0) / services.length
      : 0;

  const filteredServices = services.filter((s) =>
    !search || s.name.toLowerCase().includes(search.toLowerCase())
  );

  const topByRevenue = Object.entries(revenueByService)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const topByBookings = Object.entries(bookingsByServiceId)
    .map(([id, count]) => {
      const svc = services.find((s) => s.id === id);
      return { name: svc?.name ?? id, count };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const getBadge = (svc: Service): "Popular" | "Low Booked" | null => {
    const count = bookingsByServiceId[svc.id] ?? 0;
    if (avgBookingsPerService <= 0) return null;
    if (count >= avgBookingsPerService * 1.5) return "Popular";
    if (count < avgBookingsPerService * 0.5 && avgBookingsPerService >= 1)
      return "Low Booked";
    return null;
  };

  if (servicesLoading && bookingsLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={false}
          onRefresh={onRefresh}
          tintColor={primary}
        />
      }
    >
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 16 }]}>
        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            Services
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [styles.allLink, { opacity: pressed ? 0.7 : 1 }]}
            onPress={() => router.push("/(owner)/services/all")}
          >
            <Text style={[styles.allLinkText, { color: primary }]}>All</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: primary, opacity: pressed ? 0.9 : 1 },
            ]}
            onPress={() => router.push("/service/edit")}
          >
            <Ionicons name="add" size={18} color="#FFF" />
            <Text style={styles.addBtnLabel} numberOfLines={1}>Add Service</Text>
          </Pressable>
        </View>
      </View>

      {/* Quick stats */}
      <View style={[styles.statsRow, { backgroundColor: colors.card }]}>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: primary }]}>
            {services.length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            Total Services
          </Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: colors.text }]}>
              ₹{Math.round(avgPrice)}
            </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            Avg Price
          </Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: Colors.secondary }]}>
              ₹{totalRevenue}
            </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            Revenue
          </Text>
        </View>
      </View>

      {/* Revenue pie chart */}
      {pieData.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Revenue by Service
          </Text>
          <View style={styles.chartRow}>
            <PieChart data={pieData} size={140} />
            <View style={styles.legend}>
              {pieData.slice(0, 5).map((s, i) => (
                <View
                  key={s.label}
                  style={[styles.legendRow, { borderBottomColor: colors.border }]}
                >
                  <View
                    style={[styles.legendDot, { backgroundColor: s.color }]}
                  />
                  <Text
                    style={[styles.legendLabel, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {s.label}
                  </Text>
                  <Text
                    style={[styles.legendValue, { color: colors.textSecondary }]}
                  >
                    ₹{s.value}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* Top performers */}
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          Top by Revenue
        </Text>
        {topByRevenue.length === 0 ? (
          <Text style={[styles.muted, { color: colors.textTertiary }]}>
            No bookings yet
          </Text>
        ) : (
          topByRevenue.map(([name, rev], i) => (
            <View
              key={name}
              style={[styles.topRow, { borderBottomColor: colors.border }]}
            >
              <View
                style={[
                  styles.rankBadge,
                  {
                    backgroundColor:
                      i === 0
                        ? "#F59E0B"
                        : i === 1
                          ? "#9CA3AF"
                          : "#CD7F32",
                  },
                ]}
              >
                <Text style={styles.rankText}>{i + 1}</Text>
              </View>
              <Text style={[styles.topName, { color: colors.text }]} numberOfLines={1}>
                {name}
              </Text>
              <Text style={[styles.topValue, { color: primary }]}>₹{rev}</Text>
            </View>
          ))
        )}
      </View>

      {/* Search */}
      <View
        style={[
          styles.searchBar,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <Ionicons name="search" size={18} color={colors.textTertiary} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          value={search}
          onChangeText={setSearch}
          placeholder="Search services..."
          placeholderTextColor={colors.textTertiary}
        />
      </View>

      {/* Services list with badges */}
      <View style={styles.listHeader}>
        <Text style={[styles.listTitle, { color: colors.text }]}>
          Services
        </Text>
        <Pressable onPress={() => router.push("/(owner)/services/categories")}>
          <Text style={[styles.categoriesLink, { color: primary }]}>
            Categories
          </Text>
        </Pressable>
      </View>

      {filteredServices.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="cut-outline" size={40} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {search ? "No services match" : "No services yet"}
          </Text>
        </View>
      ) : (
        <View style={styles.serviceList}>
          {filteredServices.map((svc) => {
            const badge = getBadge(svc);
            return (
              <Pressable
                key={svc.id}
                style={({ pressed }) => [
                  styles.serviceCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    opacity: pressed ? 0.95 : 1,
                  },
                ]}
                onPress={() =>
                  router.push({ pathname: "/service/edit", params: { id: svc.id } })
                }
              >
                <View
                  style={[
                    styles.serviceIcon,
                    {
                      backgroundColor: isDark
                        ? "rgba(255,107,157,0.18)"
                        : "#FFF0F5",
                    },
                  ]}
                >
                  <Ionicons
                    name={(svc.icon || "sparkles-outline") as any}
                    size={22}
                    color={primary}
                  />
                </View>
                <View style={styles.serviceContent}>
                  <Text
                    style={[styles.serviceName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {svc.name}
                  </Text>
                  <View style={styles.serviceMetaRow}>
                    <Text
                      style={[styles.serviceMetaText, { color: colors.textSecondary }]}
                    >
                      {svc.durationMinutes} min
                    </Text>
                    <View style={[styles.metaDot, { backgroundColor: colors.textTertiary }]} />
                    <Text
                      style={[styles.serviceMetaText, { color: colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {svc.category}
                    </Text>
                    {badge && (
                      <>
                        <View style={[styles.metaDot, { backgroundColor: colors.textTertiary }]} />
                        <View
                          style={[
                            styles.badge,
                            {
                              backgroundColor:
                                badge === "Popular"
                                  ? "rgba(16, 185, 129, 0.18)"
                                  : "rgba(245, 158, 11, 0.18)",
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.badgeText,
                              {
                                color:
                                  badge === "Popular"
                                    ? "#059669"
                                    : "#D97706",
                              },
                            ]}
                          >
                            {badge}
                          </Text>
                        </View>
                      </>
                    )}
                  </View>
                </View>
                <View style={styles.serviceRight}>
                  <Text style={[styles.servicePrice, { color: primary }]}>
                    ₹{svc.price}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
    marginRight: 10,
  },
  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 22,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 0,
  },
  allLink: {
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  allLinkText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 4,
  },
  addBtnLabel: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: "#FFF",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  statBox: { flex: 1, alignItems: "center" },
  statValue: { fontFamily: "Poppins_700Bold", fontSize: 20 },
  statLabel: { fontFamily: "Poppins_400Regular", fontSize: 11, marginTop: 2 },
  statDivider: { width: 1, height: 32 },
  card: {
    marginHorizontal: 20,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 16, marginBottom: 12 },
  chartRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  legend: { flex: 1 },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    borderBottomWidth: 1,
    gap: 8,
  },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, flex: 1 },
  legendValue: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12,
  },
  rankBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },
  rankText: { fontFamily: "Poppins_700Bold", fontSize: 12, color: "#FFF" },
  topName: { fontFamily: "Poppins_500Medium", fontSize: 14, flex: 1 },
  topValue: { fontFamily: "Poppins_700Bold", fontSize: 14 },
  muted: { fontFamily: "Poppins_400Regular", fontSize: 13 },
  filterRow: { marginBottom: 12 },
  filterScroll: { paddingHorizontal: 20, gap: 8, flexDirection: "row" },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  filterChipText: { fontFamily: "Poppins_500Medium", fontSize: 13 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    paddingHorizontal: 14,
    borderRadius: 14,
    gap: 8,
    marginBottom: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    paddingVertical: 12,
  },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  listTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 16 },
  categoriesLink: { fontFamily: "Poppins_500Medium", fontSize: 14 },
  empty: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  emptyText: { fontFamily: "Poppins_500Medium", fontSize: 14 },
  serviceList: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 12,
  },
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  serviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  serviceContent: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    gap: 4,
  },
  serviceName: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 15,
  },
  serviceMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  serviceMetaText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 10,
  },
  serviceRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  servicePrice: {
    fontFamily: "Poppins_700Bold",
    fontSize: 16,
  },
});
