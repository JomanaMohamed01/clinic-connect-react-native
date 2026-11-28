import { ActivityIndicator, Platform, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@/constants/theme";

export function LoadingScreen() {
  return (
    <View style={styles.root}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.text}>Loading...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    ...(Platform.OS === "web" ? { position: "fixed" as const } : null),
  },
  text: {
    fontFamily: fonts.sansMedium,
    color: colors.ink,
    fontSize: 16,
  },
});
