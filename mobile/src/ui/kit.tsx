import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import type { LucideIcon } from "lucide-react-native";

export const c = {
  ink: "#132F29",
  muted: "#52675F",
  green: "#105343",
  paper: "#F6F6F0",
  line: "#DAE2DA",
  pale: "#E3EEE6",
  orange: "#FFAC55",
  amber: "#834008",
  red: "#A03128",
  white: "#FFFFFF",
};
export const font = { normal: "Inter", bold: "InterBold", heavy: "InterExtra" };

export function T({
  children,
  size = 15,
  tone = c.ink,
  bold,
  style,
  heading,
}: {
  children: ReactNode;
  size?: number;
  tone?: string;
  bold?: boolean;
  style?: StyleProp<TextStyle>;
  heading?: boolean;
}) {
  return (
    <Text
      accessibilityRole={heading ? "header" : undefined}
      style={[
        {
          fontFamily: heading ? font.heavy : bold ? font.bold : font.normal,
          fontSize: size,
          color: tone,
          lineHeight: Math.ceil(size * (heading ? 1.15 : 1.38)),
          letterSpacing: heading ? -0.65 : 0,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Button({
  label,
  accessibilityLabel,
  icon: Icon,
  onPress,
  kind = "solid",
  selected,
  disabled,
}: {
  label: string;
  accessibilityLabel?: string;
  icon?: LucideIcon;
  onPress: () => void;
  kind?: "solid" | "plain" | "danger" | "accent";
  selected?: boolean;
  disabled?: boolean;
}) {
  const color = kind === "solid" ? c.white : kind === "danger" ? c.red : c.ink;
  const backgroundColor = { solid: c.green, plain: c.pale, danger: "#FBECE8", accent: c.orange }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      aria-pressed={selected}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.button, { backgroundColor, opacity: disabled ? 0.5 : pressed ? 0.74 : 1 }]}
    >
      {Icon && <Icon size={18} color={color} />}
      <T size={14} tone={color} bold style={{ flexShrink: 1, textAlign: "center" }}>
        {label}
      </T>
    </Pressable>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <T size={12} tone={c.muted}>
        {label}
      </T>
      <T size={19} bold>
        {value}
      </T>
    </View>
  );
}
export const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  spread: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  card: {
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 13,
    minHeight: 46,
    paddingVertical: 10,
    borderRadius: 14,
  },
  divider: { height: 1, backgroundColor: c.line },
  input: {
    color: c.ink,
    borderColor: "#879D91",
    backgroundColor: c.white,
    borderWidth: 1,
    fontSize: 16,
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 12,
    fontFamily: font.normal,
  },
});
