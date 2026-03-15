import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";

// Solid pink background so splash is always pink when it opens
const SPLASH_PINK = Colors.primary; // #FF6B9D
const SPLASH_PINK_DARK = Colors.primaryDark; // #E5527F

export function AppSplash() {
  return (
    <View style={[styles.outer, { backgroundColor: SPLASH_PINK }]}>
      <LinearGradient
        colors={[SPLASH_PINK, SPLASH_PINK_DARK]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.inner}>
        <View style={styles.iconCircle}>
          <Ionicons name="sparkles" size={40} color="#FFF" />
        </View>
        <Text style={styles.appName}>Lumi</Text>
        <Text style={styles.tagline}>Your beauty, your schedule</Text>
      </View>
      {Platform.OS !== "web" && (
        <View style={styles.loader}>
          <ActivityIndicator size="small" color="rgba(255,255,255,0.9)" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    ...StyleSheet.absoluteFillObject,
    flex: 1,
  },
  inner: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.25)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  appName: {
    fontSize: 36,
    fontWeight: "700",
    color: "#FFF",
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 15,
    color: "rgba(255,255,255,0.9)",
    marginTop: 8,
    fontWeight: "400",
  },
  loader: {
    position: "absolute",
    bottom: 80,
    left: 0,
    right: 0,
    alignItems: "center",
  },
});
