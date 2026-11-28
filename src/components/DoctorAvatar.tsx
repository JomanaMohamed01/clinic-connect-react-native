import { StyleSheet, View } from "react-native";
import { Stethoscope } from "lucide-react-native";
import { specialtyByName } from "@/lib/specialties";
import type { Doctor } from "@/lib/types";

export function DoctorAvatar({ doctor, size = 56 }: { doctor: Doctor; size?: number }) {
  const Icon = specialtyByName(doctor.specialty)?.icon ?? Stethoscope;

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size > 48 ? 16 : 14,
          backgroundColor: doctor.color,
        },
      ]}
    >
      <Icon color={doctor.ink} size={Math.round(size * 0.5)} />
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    justifyContent: "center",
  },
});
