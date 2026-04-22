import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";

import { useColors } from "@/hooks/useColors";

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: colors.radius,
          padding: 14,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  disabled,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Feather.glyphMap;
  disabled?: boolean;
  variant?: "primary" | "ghost" | "danger";
}) {
  const colors = useColors();
  const bg =
    variant === "primary"
      ? colors.primary
      : variant === "danger"
      ? colors.destructive
      : "transparent";
  const fg =
    variant === "ghost" ? colors.foreground : colors.primaryForeground;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderColor: variant === "ghost" ? colors.border : "transparent",
          borderWidth: variant === "ghost" ? 1 : 0,
          borderRadius: colors.radius,
          paddingHorizontal: 16,
          paddingVertical: 12,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {icon ? <Feather name={icon} size={16} color={fg} /> : null}
      <Text style={{ color: fg, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function FieldInput(props: TextInputProps & { label?: string }) {
  const colors = useColors();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Text style={{ color: colors.mutedForeground, fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase" }}>
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.mutedForeground}
        {...rest}
        style={[
          {
            backgroundColor: colors.input,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: colors.radius,
            paddingHorizontal: 12,
            paddingVertical: 10,
            color: colors.foreground,
            fontFamily: "Inter_400Regular",
            fontSize: 14,
          },
          style,
        ]}
      />
    </View>
  );
}

export function Pill({ label, color, onPress, active }: { label: string; color?: string; onPress?: () => void; active?: boolean }) {
  const colors = useColors();
  const bg = active ? color || colors.primary : colors.secondary;
  const fg = active ? colors.primaryForeground : colors.foreground;
  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: bg,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Text style={{ color: fg, fontSize: 12, fontFamily: "Inter_500Medium" }}>{label}</Text>
    </Pressable>
  );
}

export function SectionHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 12 }}>
      <View>
        <Text style={{ color: colors.foreground, fontSize: 22, fontFamily: "Inter_700Bold" }}>{title}</Text>
        {subtitle ? (
          <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }}>{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function Empty({ title, hint, icon = "inbox" }: { title: string; hint?: string; icon?: keyof typeof Feather.glyphMap }) {
  const colors = useColors();
  return (
    <View style={{ alignItems: "center", paddingVertical: 40, gap: 8 }}>
      <Feather name={icon} size={28} color={colors.mutedForeground} />
      <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 15 }}>{title}</Text>
      {hint ? (
        <Text style={{ color: colors.mutedForeground, fontSize: 12, textAlign: "center", paddingHorizontal: 30 }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export const styles = StyleSheet.create({});
