import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Alert,
  Platform,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme";
import { getServices, deleteService, type Service } from "@/lib/storage";
import * as Haptics from "expo-haptics";

export default function AllServicesScreen() {
  const { user } = useAuth();
  const { colors, isDark, primary } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const salonId = user?.salonId ?? "salon-1";
  const { data: services = [], isLoading } = useQuery({
    queryKey: ["services", salonId],
    queryFn: () => getServices(salonId),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteService,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });

  const filtered = services.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (svc: Service) => {
    Alert.alert(
      "Delete Service",
      `Remove "${svc.name}" from your services?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            deleteMutation.mutate(svc.id);
          },
        },
      ]
    );
  };

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["services"] });
  }, [queryClient]);

  const renderService = ({ item }: { item: Service }) => (
    <Pressable
      style={({ pressed }) => [
        styles.serviceCard,
        { backgroundColor: colors.card, opacity: pressed ? 0.95 : 1 },
      ]}
      onPress={() =>
        router.push({ pathname: "/service/edit", params: { id: item.id } })
      }
    >
      <View
        style={[
          styles.serviceIcon,
          { backgroundColor: isDark ? "rgba(255,107,157,0.15)" : "#FFF0F5" },
        ]}
      >
        <Ionicons
          name={(item.icon || "sparkles-outline") as any}
          size={22}
          color={primary}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.serviceName, { color: colors.text }]}>
          {item.name}
        </Text>
        <View style={styles.serviceMeta}>
          <Text
            style={[styles.serviceMetaText, { color: colors.textSecondary }]}
          >
            {item.durationMinutes}min
          </Text>
          <View style={styles.dot} />
          <Text
            style={[styles.serviceMetaText, { color: colors.textSecondary }]}
          >
            {item.category}
          </Text>
          <View style={styles.dot} />
          <Ionicons name="star" size={12} color="#F59E0B" />
          <Text
            style={[styles.serviceMetaText, { color: colors.textSecondary }]}
          >
            {item.rating}
          </Text>
        </View>
      </View>
      <Text style={[styles.servicePrice, { color: primary }]}>₹{item.price}</Text>
      <Pressable onPress={() => handleDelete(item)} hitSlop={12}>
        <Ionicons name="trash-outline" size={18} color={colors.error} />
      </Pressable>
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>All Services</Text>
        <Pressable
          style={[styles.addBtn, { backgroundColor: primary }]}
          onPress={() => router.push("/service/edit")}
        >
          <Ionicons name="add" size={24} color="#FFF" />
        </Pressable>
      </View>

      <View
        style={[
          styles.searchBar,
          { backgroundColor: colors.card, borderColor: colors.border },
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

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={primary} />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="cut-outline" size={48} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {search ? "No services found" : "No services added yet"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderService}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={onRefresh}
              tintColor={primary}
            />
          }
        />
      )}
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
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 20,
    flex: 1,
    textAlign: "center",
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    paddingHorizontal: 14,
    borderRadius: 14,
    gap: 8,
    marginBottom: 8,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    paddingVertical: 12,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  emptyText: { fontFamily: "Poppins_500Medium", fontSize: 16 },
  serviceCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  serviceIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  serviceName: { fontFamily: "Poppins_600SemiBold", fontSize: 14 },
  serviceMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  serviceMetaText: { fontFamily: "Poppins_400Regular", fontSize: 11 },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "#D1D5DB",
  },
  servicePrice: { fontFamily: "Poppins_700Bold", fontSize: 16, marginRight: 8 },
});
