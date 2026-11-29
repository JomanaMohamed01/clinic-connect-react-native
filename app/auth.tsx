import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
} from "react-native";
import { Redirect, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Eye, EyeOff, Heart, Stethoscope } from "lucide-react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BootScreen } from "@/components/BootScreen";
import { PageFade } from "@/components/PageFade";
import { SiteFooter } from "@/components/SiteFooter";
import { GradientButton } from "@/components/GradientButton";
import { colors, fonts, shadow } from "@/constants/theme";
import { RECEPTION_PASSWORD, isReceptionEmail } from "@/lib/api";
import { openDoctorsInstantly } from "@/lib/appointmentNotice";
import {
  EMPTY_FIELD_MESSAGE,
  INVALID_EMAIL_MESSAGE,
  PASSWORD_REQUIREMENTS_MESSAGE,
  getPasswordStrength,
  isAllowedSignupEmail,
  meetsPasswordCharacterRules,
  type PasswordStrength,
} from "@/lib/validation";
import { useClinic } from "@/providers/ClinicProvider";

type Mode = "signin" | "signup";
type FieldErrors = {
  name?: boolean;
  email?: "empty" | "invalid";
  password?: "empty" | "requirements";
};

const strengthLabel: Record<PasswordStrength, string> = {
  weak: "Weak",
  medium: "Medium",
  strong: "Strong",
};

const strengthColor: Record<PasswordStrength, string> = {
  weak: colors.danger,
  medium: colors.amber,
  strong: colors.success,
};

const strengthWidth: Record<PasswordStrength, `${number}%`> = {
  weak: "33%",
  medium: "66%",
  strong: "100%",
};

// Web draws a sharp black focus ring around inputs while typing.
const webInputOutline =
  Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as unknown as TextStyle) : null;

export default function AuthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { ready, user, isReception, configured, signIn, signUp, showToast } = useClinic();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const passwordStrength = getPasswordStrength(password);
  const panelOpacity = useSharedValue(1);
  const panelY = useSharedValue(0);
  const hasSwitchedMode = useRef(false);
  const scrollRef = useRef<ScrollView>(null);
  const [viewportH, setViewportH] = useState(0);
  const [panelTop, setPanelTop] = useState(0);
  const [panelH, setPanelH] = useState(0);

  useEffect(() => {
    if (!viewportH || !panelH) return;
    if (mode !== "signup") {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      return;
    }
    const hidden = panelTop + panelH - viewportH + 24;
    scrollRef.current?.scrollTo({ y: Math.max(0, hidden), animated: false });
  }, [mode, viewportH, panelH, panelTop]);

  useEffect(() => {
    if (!hasSwitchedMode.current) return;
    panelOpacity.value = withTiming(1, { duration: 560, easing: Easing.out(Easing.cubic) });
    panelY.value = withTiming(0, { duration: 560, easing: Easing.out(Easing.cubic) });
  }, [mode, panelOpacity, panelY]);

  const panelFade = useAnimatedStyle(() => ({
    opacity: panelOpacity.value,
    transform: [{ translateY: panelY.value }],
  }));

  if (!ready) return <BootScreen />;
  if (user) return <Redirect href={isReception ? "/reception" : "/doctors"} />;

  function clearField(field: keyof FieldErrors) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function onSubmit() {
    const inputState = TextInput.State as {
      currentlyFocusedInput?: () => unknown;
      blurTextInput?: (input: unknown) => void;
    };
    const focused = inputState.currentlyFocusedInput?.();
    if (focused) inputState.blurTextInput?.(focused);
    Keyboard.dismiss();
    if (Platform.OS === "web" && typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (mode === "signup") {
      if (!name.trim()) {
        showToast("Enter your full name", "error");
        return;
      }
      if (!email.trim()) {
        showToast("Enter your email", "error");
        return;
      }
      if (!isAllowedSignupEmail(email)) {
        showToast("Please enter your email correctly", "error");
        return;
      }
      if (!password) {
        showToast("Enter your password", "error");
        return;
      }
      if (!meetsPasswordCharacterRules(password) || passwordStrength !== "strong") {
        showToast("Please enter your password correctly", "error");
        return;
      }
    } else {
      const nextErrors: FieldErrors = {};
      if (!email.trim()) nextErrors.email = "empty";
      if (!password) nextErrors.password = "empty";
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        return;
      }
    }

    setSubmitting(true);
    try {
      const trimmedEmail = email.trim();
      if (mode === "signup") {
        if (isReceptionEmail(trimmedEmail)) {
          throw new Error("Reception staff should sign in, not create an account.");
        }
        await signUp(name.trim(), trimmedEmail, password);
        showToast(`Welcome, ${name.trim().split(" ")[0]}!`);
        router.replace("/doctors");
        return;
      }

      if (isReceptionEmail(trimmedEmail) && password !== RECEPTION_PASSWORD) {
        throw new Error("Invalid email or password.");
      }
      const signedIn = await signIn(trimmedEmail, password);
      if (signedIn.destination === "reception") {
        showToast("Welcome, reception desk.");
        router.replace("/reception");
        return;
      }
      const firstName = signedIn.name.trim().split(" ")[0];
      openDoctorsInstantly();
      showToast(`Welcome back, ${firstName}`);
      router.replace("/doctors");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Something went wrong", "error");
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.root}>
    <PageFade>
    <LinearGradient colors={["#F8EFE6", "#F6E4D8", "#E7F0E8"]} style={styles.root}>
      <View style={styles.blobTop} />
      <View style={styles.blobBottom} />
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          ref={scrollRef}
          onLayout={(event) => setViewportH(event.nativeEvent.layout.height)}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 28 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.panelSlot}>
          <Animated.View
            style={[panelFade, styles.panel]}
            onLayout={(event) => {
              setPanelTop(event.nativeEvent.layout.y);
              setPanelH(event.nativeEvent.layout.height);
            }}
          >
          <View style={styles.hero}>
            <LinearGradient colors={["#E59A7A", "#D47262"]} style={styles.logo}>
              <Stethoscope color={colors.primaryInk} size={32} />
            </LinearGradient>
            <Text style={styles.heroTitle}>Bloom Clinic</Text>
            <View style={styles.tagline}>
              <Heart color={colors.primary} size={16} />
              <Text style={styles.taglineText}>Care that feels like home</Text>
            </View>
          </View>

          <View style={[styles.card, shadow]}>
            <View style={styles.tabs}>
              {(["signin", "signup"] as const).map((value) => {
                const active = mode === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => {
                      if (value === mode) return;
                      const inputState = TextInput.State as {
                        currentlyFocusedInput?: () => unknown;
                        blurTextInput?: (input: unknown) => void;
                      };
                      const focused = inputState.currentlyFocusedInput?.();
                      if (focused) inputState.blurTextInput?.(focused);
                      Keyboard.dismiss();
                      if (
                        Platform.OS === "web" &&
                        typeof document !== "undefined" &&
                        document.activeElement instanceof HTMLElement
                      ) {
                        document.activeElement.blur();
                      }
                      setPasswordFocused(false);
                      hasSwitchedMode.current = true;
                      panelOpacity.value = 0;
                      panelY.value = 18;
                      setMode(value);
                      setFieldErrors({});
                    }}
                    style={[styles.tab, active && styles.tabActive]}
                  >
                    <Text style={[styles.tabText, active && styles.tabTextActive]}>
                      {value === "signin" ? "Sign in" : "Sign up"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {!configured ? (
              <Text style={styles.configNote}>
                Add the clinic-connect Supabase URL and anon key to .env before signing in. Both apps will share the same accounts and appointments.
              </Text>
            ) : null}

            {mode === "signup" ? (
              <Field
                mode={mode}
                label="Full name"
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  clearField("name");
                }}
                placeholder=""
                required
                error={fieldErrors.name ? EMPTY_FIELD_MESSAGE : undefined}
              />
            ) : null}

            <Field
              mode={mode}
              label="Email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                clearField("email");
              }}
              placeholder=""
              required={mode === "signup"}
              keyboardType="email-address"
              autoCapitalize="none"
              error={
                fieldErrors.email
                  ? fieldErrors.email === "invalid"
                    ? INVALID_EMAIL_MESSAGE
                    : EMPTY_FIELD_MESSAGE
                  : undefined
              }
            />

            <Text style={styles.label}>
              Password
              {mode === "signup" ? <Text style={styles.required}> *</Text> : null}
            </Text>
            <View
              style={[
                styles.passwordWrap,
                fieldErrors.password && styles.inputError,
                passwordFocused && !fieldErrors.password && styles.inputFocused,
              ]}
            >
              <TextInput
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  clearField("password");
                }}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                secureTextEntry={!showPassword}
                placeholder=""
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                style={[styles.passwordInput, webInputOutline]}
              />
              <Pressable onPress={() => setShowPassword((prev) => !prev)} style={styles.eye}>
                {showPassword ? (
                  <EyeOff color={colors.muted} size={18} />
                ) : (
                  <Eye color={colors.muted} size={18} />
                )}
              </Pressable>
            </View>
            {fieldErrors.password === "empty" ? (
              <Text style={styles.error}>{EMPTY_FIELD_MESSAGE}</Text>
            ) : null}
            {mode === "signup" ? (
              <Text style={styles.hint}>{PASSWORD_REQUIREMENTS_MESSAGE}</Text>
            ) : null}
            {mode === "signup" && passwordStrength ? (
              <View style={styles.strength}>
                <View style={styles.strengthTrack}>
                  <View
                    style={[
                      styles.strengthFill,
                      {
                        width: strengthWidth[passwordStrength],
                        backgroundColor: strengthColor[passwordStrength],
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.strengthLabel, { color: strengthColor[passwordStrength] }]}>
                  Password strength: {strengthLabel[passwordStrength]}
                </Text>
                {passwordStrength !== "strong" ? (
                  <Text style={styles.hint}>
                    Use 8+ characters with upper & lowercase, a number, and a symbol.
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View style={{ marginTop: 16 }}>
              <GradientButton
                label={mode === "signin" ? "Sign in" : "Create account"}
                onPress={() => void onSubmit()}
                disabled={submitting}
              />
            </View>
          </View>
          </Animated.View>
          </View>
          <SiteFooter />
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
    </PageFade>
    {submitting ? (
      <View style={styles.loadingOverlay}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>{mode === "signin" ? "Signing in..." : "Signing up..."}</Text>
      </View>
    ) : null}
    </View>
  );
}

function Field({
  mode,
  label,
  value,
  onChangeText,
  placeholder,
  error,
  required,
  keyboardType,
  autoCapitalize,
}: {
  mode: Mode;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  error?: string;
  required?: boolean;
  keyboardType?: "default" | "email-address";
  autoCapitalize?: "none" | "words";
}) {
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    setFocused(false);
  }, [mode]);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        style={[
          styles.input,
          webInputOutline,
          error && styles.inputError,
          focused && !error && styles.inputFocused,
        ]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loadingOverlay: {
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
  loadingText: {
    fontFamily: fonts.sansMedium,
    color: colors.ink,
    fontSize: 16,
  },
  blobTop: {
    position: "absolute",
    top: -80,
    right: -70,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(224, 139, 120, 0.28)",
  },
  blobBottom: {
    position: "absolute",
    bottom: -90,
    left: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(143, 203, 170, 0.35)",
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 22,
  },
  panelSlot: {
    flexGrow: 1,
    flexShrink: 0,
    justifyContent: "center",
  },
  panel: {
    flexShrink: 0,
  },
  hero: {
    alignItems: "center",
    marginBottom: 22,
  },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  heroTitle: {
    fontFamily: fonts.displayBold,
    fontSize: 40,
    color: colors.ink,
  },
  tagline: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  taglineText: {
    fontFamily: fonts.sans,
    color: colors.muted,
    fontSize: 14,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(234, 223, 214, 0.9)",
    padding: 18,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: "#F3EBE4",
    borderRadius: 999,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  tabActive: {
    backgroundColor: colors.card,
  },
  tabText: {
    fontFamily: fonts.sansMedium,
    color: colors.muted,
    fontSize: 14,
  },
  tabTextActive: {
    color: colors.ink,
  },
  configNote: {
    marginBottom: 12,
    fontFamily: fonts.sans,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  field: {
    marginBottom: 12,
  },
  label: {
    fontFamily: fonts.sansMedium,
    color: colors.ink,
    fontSize: 14,
    marginBottom: 6,
  },
  required: {
    color: colors.danger,
  },
  input: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    fontFamily: fonts.sans,
    color: colors.ink,
    fontSize: 15,
    outlineWidth: 0,
  },
  inputError: {
    borderColor: colors.danger,
  },
  inputFocused: {
    borderColor: "#FFBC9D",
  },
  passwordWrap: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
    flexDirection: "row",
    alignItems: "center",
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    fontFamily: fonts.sans,
    color: colors.ink,
    fontSize: 15,
    borderWidth: 0,
    borderColor: "transparent",
    outlineWidth: 0,
  },
  eye: {
    paddingHorizontal: 12,
    height: "100%",
    justifyContent: "center",
  },
  error: {
    marginTop: 4,
    fontFamily: fonts.sans,
    color: colors.danger,
    fontSize: 12,
  },
  hint: {
    marginTop: 4,
    fontFamily: fonts.sans,
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  strength: {
    marginTop: 8,
    gap: 4,
  },
  strengthTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: "#F3EBE4",
    overflow: "hidden",
  },
  strengthFill: {
    height: "100%",
    borderRadius: 999,
  },
  strengthLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
  },
});
