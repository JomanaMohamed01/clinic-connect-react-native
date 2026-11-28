import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, ChevronRight } from "lucide-react-native";
import { AppHeader } from "@/components/AppHeader";
import { PageFade } from "@/components/PageFade";
import { SiteFooter } from "@/components/SiteFooter";
import { BootScreen } from "@/components/BootScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { colors, fonts, shadow } from "@/constants/theme";
import { loadDoctors } from "@/lib/doctors";
import { getSpecialty, SPECIALTY_DESCRIPTIONS } from "@/lib/specialties";
import type { Doctor } from "@/lib/types";
import { useClinic } from "@/providers/ClinicProvider";

export default function SpecialtyDoctorsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 640;
  const { specialty: slug } = useLocalSearchParams<{ specialty: string }>();
  const specialty = slug ? getSpecialty(slug) : undefined;
  const { ready, user, isReception } = useClinic();
  const [doctors, setDoctors] = useState<Doctor[] | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!specialty) return;
    let cancelled = false;
    setDoctors(null);
    setLoadError("");
    void loadDoctors()
      .then((all) => {
        if (cancelled) return;
        setDoctors(all.filter((doctor) => doctor.specialty === specialty.name));
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Could not load doctors");
        setDoctors([]);
      });
    return () => {
      cancelled = true;
    };
  }, [specialty]);

  if (!ready) return <BootScreen />;
  if (!user) return <Redirect href="/auth" />;
  if (isReception) return <Redirect href="/reception" />;
  if (!specialty) return <Redirect href="/doctors" />;

  const Icon = specialty.icon;
  const loading = doctors === null;

  return (
    <View style={styles.root}>
      <AppHeader />
      <PageFade play={!loading}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
        >
          <Pressable onPress={() => router.push("/doctors")} style={styles.back}>
            <ArrowLeft color={colors.muted} size={16} />
            <Text style={styles.backText}>All specializations</Text>
          </Pressable>

          <View style={styles.heading}>
            <View style={[styles.icon, { backgroundColor: specialty.color }]}>
              <Icon color={specialty.ink} size={28} />
            </View>
            <View style={styles.headingCopy}>
              <Text style={styles.title}>{specialty.name}</Text>
              <Text style={styles.sub}>{SPECIALTY_DESCRIPTIONS[specialty.name] ?? "Choose your doctor."}</Text>
            </View>
          </View>

          {loadError ? (
            <Text style={styles.error}>{loadError}</Text>
          ) : doctors && doctors.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No doctors in this specialization yet</Text>
              <Text style={styles.emptyBody}>Choose another specialization to see who is available.</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {doctors?.map((doctor) => (
                <Pressable
                  key={doctor.id}
                  onPress={() => router.push({ pathname: "/book/[doctorId]", params: { doctorId: doctor.id } })}
                  style={[styles.card, shadow, wide && styles.cardWide]}
                >
                  <View style={[styles.avatar, { backgroundColor: doctor.color }]}>
                    <Icon color={doctor.ink} size={28} />
                  </View>
                  <View style={styles.copy}>
                    <Text style={styles.name}>{doctor.name}</Text>
                    <Text style={styles.specialty}>{doctor.specialty}</Text>
                  </View>
                  <ChevronRight color={colors.muted} size={20} />
                </Pressable>
              ))}
            </View>
          )}
          <View style={styles.spacer} />
          <SiteFooter bleed={20} />
        </ScrollView>
      </PageFade>
      {loading ? <LoadingScreen /> : null}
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
  back: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 24,
  },
  backText: {
    fontFamily: fonts.sans,
    color: colors.muted,
    fontSize: 14,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 32,
  },
  headingCopy: {
    flex: 1,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 36,
    color: colors.ink,
  },
  sub: {
    marginTop: 4,
    fontFamily: fonts.sans,
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  card: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 16,
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 20,
  },
  cardWide: {
    width: "48.5%",
  },
  avatar: {
    width: 56,
    height: 56,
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
  specialty: {
    marginTop: 2,
    fontFamily: fonts.sansMedium,
    color: colors.primary,
    fontSize: 14,
  },
  empty: {
    borderRadius: 24,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.line,
    backgroundColor: colors.card,
    padding: 40,
    alignItems: "center",
  },
  emptyTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: colors.ink,
    textAlign: "center",
  },
  emptyBody: {
    marginTop: 4,
    fontFamily: fonts.sans,
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  error: {
    fontFamily: fonts.sans,
    color: colors.danger,
    fontSize: 14,
  },
});
