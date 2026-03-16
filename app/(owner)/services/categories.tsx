import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme";
import { getServices } from "@/lib/storage";
import type { Service } from "@/lib/storage";

const CATEGORY_ORDER = ["Hair", "Skin", "Nails", "Beauty", "Wellness"];

export default function ServicesCategoriesScreen() {
  const { user } = useAuth();
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const salonId = user?.salonId ?? "salon-1";
  const { data: services = [] } = useQuery({
    queryKey: ["services", salonId],
    queryFn: () => getServices(salonId),
  });

  const byCategory = useMemo(() => {
    const map: Record<string, Service[]> = {};
    for (const s of services) {
      const cat = s.category || "Other";
      if (!map[cat]) map[cat] = [];
      map[cat].push(s);
    }
    const ordered: { category: string; services: Service[] }[] = [];
    for (const cat of CATEGORY_ORDER) {
      if (map[cat]?.length) ordered.push({ category: cat, services: map[cat] });
    }
    for (const cat of Object.keys(map)) {
      if (!CATEGORY_ORDER.includes(cat))
        ordered.push({ category: cat, services: map[cat] });
    }
    return ordered;
  }, [services]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Categories</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {byCategory.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="folder-open-outline" size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No categories yet. Add services and set their category.
            </Text>
          </View>
        ) : (
          byCategory.map(({ category, services: list }) => (
            <View
              key={category}
              style={[styles.categoryBlock, { backgroundColor: colors.card }]}
            >
              <View style={styles.categoryHeader}>
                <Text style={[styles.categoryName, { color: colors.text }]}>
                  {category}
                </Text>
                <Text style={[styles.categoryCount, { color: colors.textSecondary }]}>
                  {list.length} service{list.length !== 1 ? "s" : ""}
                </Text>
              </View>
              {list.map((svc) => (
                <Pressable
                  key={svc.id}
                  style={({ pressed }) => [
                    styles.serviceRow,
                    {
                      borderBottomColor: colors.border,
                      opacity: pressed ? 0.9 : 1,
                    },
                  ]}
                  onPress={() =>
                    router.push({
                      pathname: "/service/edit",
                      params: { id: svc.id },
                    })
                  }
                >
                  <View
                    style={[
                      styles.serviceIcon,
                      {
                        backgroundColor: isDark
                          ? "rgba(255,107,157,0.15)"
                          : "#FFF0F5",
                      },
                    ]}
                  >
                    <Ionicons
                      name={(svc.icon || "sparkles-outline") as any}
                      size={18}
                      color={primary}
                    />
                  </View>
                  <Text
                    style={[styles.serviceName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {svc.name}
                  </Text>
                  <Text
                    style={[styles.serviceMeta, { color: colors.textSecondary }]}
                  >
                    {svc.durationMinutes}min · ₹{svc.price}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.textTertiary}
                  />
                </Pressable>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  title: { fontFamily: "Poppins_700Bold", fontSize: 20, flex: 1, textAlign: "center" },
  empty: {
    alignItems: "center",
    paddingVertical: 48,
    gap: 12,
  },
  emptyText: { fontFamily: "Poppins_500Medium", fontSize: 14, textAlign: "center" },
  categoryBlock: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.06)",
  },
  categoryName: { fontFamily: "Poppins_600SemiBold", fontSize: 16 },
  categoryCount: { fontFamily: "Poppins_400Regular", fontSize: 13 },
  serviceRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  serviceIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  serviceName: { fontFamily: "Poppins_500Medium", fontSize: 14, flex: 1 },
  serviceMeta: { fontFamily: "Poppins_400Regular", fontSize: 12 },
});
