import { useCallback } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { AppHeader } from "@/components/AppHeader";
import { PageFade } from "@/components/PageFade";
import { SiteFooter } from "@/components/SiteFooter";
import { BootScreen } from "@/components/BootScreen";
import { colors, fonts, shadow } from "@/constants/theme";
import { clearInstantDoctorsOpen } from "@/lib/appointmentNotice";
import { SPECIALTIES, SPECIALTY_GROUPS } from "@/lib/specialties";
import { useClinic } from "@/providers/ClinicProvider";

export default function DoctorsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 640;
  const { ready, user, isReception } = useClinic();

  useFocusEffect(
    useCallback(() => {
      return () => clearInstantDoctorsOpen();
    }, []),
  );

  if (!ready) return <BootScreen />;
  if (!user) return <Redirect href="/auth" />;
  if (isReception) return <Redirect href="/reception" />;

  return (
    <View style={styles.root}>
      <AppHeader />
      <PageFade>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
        >
          <Text style={styles.title}>Choose a specialization</Text>
          <Text style={styles.sub}>Pick the area of care you need.</Text>
          <View style={styles.groups}>
            {SPECIALTY_GROUPS.map((group) => (
              <View key={group}>
                <Text style={styles.group}>{group}</Text>
                <View style={styles.grid}>
                  {SPECIALTIES.filter((item) => item.group === group).map((item) => {
                    const Icon = item.icon;
                    return (
                      <Pressable
                        key={item.slug}
                        onPress={() =>
                          router.push({ pathname: "/doctors/[specialty]", params: { specialty: item.slug } })
                        }
                        style={[styles.card, shadow, wide && styles.cardWide]}
                      >
                        <View style={[styles.icon, { backgroundColor: item.color }]}>
                          <Icon color={item.ink} size={24} />
                        </View>
                        <View style={styles.copy}>
                          <Text style={styles.name}>{item.name}</Text>
                          {item.detail ? <Text style={styles.detail}>{item.detail}</Text> : null}
                        </View>
                        <ChevronRight color={colors.muted} size={20} />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
          <View style={styles.spacer} />
          <SiteFooter bleed={20} />
        </ScrollView>
      </PageFade>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 0,
  },
  spacer: {
    flexGrow: 1,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 36,
    color: colors.ink,
  },
  sub: {
    marginTop: 8,
    marginBottom: 32,
    fontFamily: fonts.sans,
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  groups: {
    gap: 32,
  },
  group: {
    marginBottom: 12,
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.ink,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  card: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
  },
  cardWide: {
    width: "48.5%",
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.ink,
  },
  detail: {
    marginTop: 2,
    fontFamily: fonts.sans,
    color: colors.muted,
    fontSize: 14,
  },
});
