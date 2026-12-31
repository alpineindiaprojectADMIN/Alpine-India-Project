import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { ChevronDown, ChevronUp, type LucideIcon } from "lucide-react-native";
import { T, c, s } from "./kit";

export function Disclosure({ title, icon: Icon, label, children }: {
  title: string;
  icon: LucideIcon;
  label?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ?? title}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [s.row, { minHeight: 46, opacity: pressed ? 0.7 : 1 }]}
      >
        <Icon size={20} color={c.green} />
        <T bold size={14} style={{ flex: 1 }}>{title}</T>
        <Chevron size={18} color={c.green} />
      </Pressable>
      {open && <View style={{ gap: 10, paddingVertical: 8 }}>{children}</View>}
    </View>
  );
}
