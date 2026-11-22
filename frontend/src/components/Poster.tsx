import Ionicons from "@react-native-vector-icons/ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, View, ViewStyle } from "react-native";

import { Movie } from "@/src/movies";
import { fonts } from "@/src/theme";

// Poster artwork is fixed per film; white ink stays identical in any theme.
const INK = "#ffffff";

export function Poster({ movie, size = "md", style }: { movie: Movie; size?: "sm" | "md" | "lg"; style?: ViewStyle }) {
  const icon = size === "lg" ? 140 : size === "md" ? 64 : 26;
  return (
    <LinearGradient colors={movie.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.root, style]}>
      <View style={styles.iconWrap}>
        <Ionicons name={movie.icon as any} size={icon} color={INK} style={styles.icon} />
      </View>
      {size === "md" && (
        <Text numberOfLines={2} style={[styles.title, size === "lg" ? styles.titleLg : styles.titleMd, size === "lg" && styles.titleTop]}>
          {movie.title.toUpperCase()}
        </Text>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { overflow: "hidden", justifyContent: "center", alignItems: "center" },
  iconWrap: { alignItems: "center", justifyContent: "center" },
  icon: { opacity: 0.85 },
  title: { color: INK, fontFamily: fonts.display, textAlign: "center", paddingHorizontal: 8, marginTop: 8 },
  titleMd: { fontSize: 20, lineHeight: 22 },
  titleLg: { fontSize: 40, lineHeight: 42 },
  titleTop: { position: "absolute", top: 56, left: 16, right: 16 },
});
