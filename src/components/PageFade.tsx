import { useCallback, type ReactNode } from "react";
import { useFocusEffect } from "expo-router";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

const FADE_MS = 560;

/** Fades page content in and lifts it 18px, matching the clinic-connect page transition. */
export function PageFade({ children, play = true }: { children: ReactNode; play?: boolean }) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(18);

  useFocusEffect(
    useCallback(() => {
      opacity.value = 0;
      translateY.value = 18;
      if (!play) return;
      opacity.value = withTiming(1, { duration: FADE_MS, easing: Easing.out(Easing.cubic) });
      translateY.value = withTiming(0, { duration: FADE_MS, easing: Easing.out(Easing.cubic) });
    }, [opacity, play, translateY]),
  );

  const style = useAnimatedStyle(() => ({
    flex: 1,
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={style}>{children}</Animated.View>;
}
