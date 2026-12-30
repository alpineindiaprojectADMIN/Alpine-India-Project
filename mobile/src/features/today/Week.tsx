import { useRef, useState } from "react";
import { Platform, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  CircleHelp,
  Snowflake,
  Sun,
  Wind,
} from "lucide-react-native";
import { altitude, cm, dateLabel, degrees, duration, speed, type Report } from "../../data/weather";
import { T, c, s } from "../../ui/kit";

type Day = Report["forecast"][number];
function condition(code: Day["code"]) {
  if (code === 0 || code === 1)
    return { Icon: Sun, name: code === 0 ? "Clear" : "Mainly clear", color: "#B36100" };
  if (code === 2) return { Icon: CloudSun, name: "Partly cloudy", color: "#AB5900" };
  if (code === 3) return { Icon: Cloud, name: "Overcast", color: c.muted };
  if (code === 45 || code === 48) return { Icon: CloudFog, name: "Fog", color: c.muted };
  if (code !== null && [71, 73, 75, 77, 85, 86].includes(code))
    return { Icon: CloudSnow, name: "Snow", color: "#145A92" };
  if (code !== null && [95, 96, 99].includes(code))
    return { Icon: CloudLightning, name: "Thunderstorm", color: "#873950" };
  if (code !== null && [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return {
      Icon: CloudRain,
      name: [56, 57, 66, 67].includes(code) ? "Freezing precipitation" : "Rain or drizzle",
      color: "#145A92",
    };
  return { Icon: CircleHelp, name: "Condition unknown", color: c.muted };
}

function band(value: number | null, scale: number, label: string, colour: string) {
  return (
    <View
      style={{
        width: "100%",
        borderRadius: 6,
        overflow: "hidden",
        backgroundColor: value === null ? "#EFF1EE" : colour + "24",
        paddingVertical: 6,
        alignItems: "center",
      }}
    >
      {value !== null && (
        <View
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: (Math.min(1, value / scale) * 100 + "%") as `${number}%`,
            backgroundColor: colour,
          }}
        />
      )}
      <T bold size={12}>
        {label}
      </T>
    </View>
  );
}

export function Week({
  report,
  expanded,
  toggle,
}: {
  report: Report;
  expanded: string | null;
  toggle: (date: string) => void;
}) {
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const [offset, setOffset] = useState(0);
  const days = report.forecast;
  const minWidth = Math.ceil(62 * Math.max(1, fontScale));
  const count = Math.max(1, Math.min(days.length, Math.floor(width / minWidth)));
  const cell = width ? width / count : minWidth;
  const end = (days.length - count) * cell;
  const pos = Math.max(0, Math.min(days.length - count, Math.round(offset / cell)));
  function arrow(forward: boolean) {
    const Icon = forward ? ChevronRight : ChevronLeft;
    const disabled = forward ? offset >= end - 1 : offset < 1;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={forward ? "Later days" : "Earlier days"}
        disabled={disabled}
        accessibilityState={{ disabled }}
        onPress={() =>
          scroller.current?.scrollTo({
            x: Math.max(0, Math.min(end, offset + (forward ? width : -width))),
            animated: false,
          })
        }
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          backgroundColor: disabled ? c.paper : c.pale,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon color={disabled ? c.muted : c.green} size={20} />
      </Pressable>
    );
  }
  return (
    <>
      <View style={s.spread}>
        <View style={{ flex: 1, gap: 3 }}>
          <T heading size={20}>
            7-day forecast
          </T>
          <T size={13} bold tone={c.green}>
            {altitude(report.elevation)} · IST
          </T>
        </View>
        {count < days.length && (
          <View style={[s.row, { gap: 4 }]}>
            {arrow(false)}
            {arrow(true)}
          </View>
        )}
      </View>
      <ScrollView
        horizontal
        ref={scroller}
        showsHorizontalScrollIndicator={false}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onScroll={(e) => setOffset(e.nativeEvent.contentOffset.x)}
        scrollEventThrottle={32}
        snapToInterval={cell}
        decelerationRate="fast"
      >
        {days.map((day, i) => {
          const open = day.date === expanded;
          const { Icon, name, color } = condition(day.code);
          const date = dateLabel(day.date);
          const weekday = i === 0 ? "Today" : date.slice(0, 3);
          const shortDate = date.replace(/^[^ ]+ /, "");
          const sun = duration(day.sun).replace(" 00m", "").replace(" ", "");
          const snow = cm(day.snow).replace(" ", "");
          const description = `${name}. High ${degrees(day.high)}, low ${degrees(day.low)}. Sunshine ${duration(day.sun)}, new snow ${cm(day.snow)}, peak wind ${speed(day.wind)} km/h.`;
          return (
            <Pressable
              key={day.date}
              accessibilityRole="button"
              aria-expanded={open}
              accessibilityState={{ expanded: open }}
              accessibilityLabel={
                Platform.OS === "web" ? undefined : weekday + " " + shortDate + ". " + description
              }
              aria-describedby={Platform.OS === "web" ? "weather-" + day.date : undefined}
              accessibilityHint="Toggle two-hour details"
              onPress={() => toggle(day.date)}
              style={{
                width: cell,
                paddingHorizontal: 1.5,
                paddingVertical: 4,
                gap: 4,
                alignItems: "center",
                borderRadius: 12,
                backgroundColor: open ? c.pale : c.white,
              }}
            >
              <View
                style={{
                  paddingVertical: 5,
                  width: "100%",
                  borderRadius: 9,
                  alignItems: "center",
                  backgroundColor: open ? c.green : i === 0 ? c.pale : c.paper,
                }}
              >
                <T size={13} bold tone={open ? c.white : c.green}>
                  {weekday}
                </T>
                <T size={11} tone={open ? c.white : c.muted}>
                  {shortDate}
                </T>
              </View>
              {Platform.OS === "web" && (
                <View nativeID={"weather-" + day.date} style={{ display: "none" }}>
                  <T>{description}</T>
                </View>
              )}
              <Icon color={color} size={28} strokeWidth={1.8} />
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  flexWrap: "wrap",
                }}
              >
                <T bold size={12}>
                  {degrees(day.high)}
                </T>
                <T size={12} tone="#185D8F">
                  /{degrees(day.low)}
                </T>
              </View>
              {band(day.sun, day.daylight, sun, "#FFD06B")}
              {band(day.snow, 10, snow, "#9CD6FF")}
              <T size={13} bold tone={c.green}>
                {speed(day.wind)}
              </T>
              <View
                style={{
                  height: 3,
                  width: "60%",
                  backgroundColor: open ? c.green : "transparent",
                  borderRadius: 3,
                }}
              />
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={[s.wrap, { justifyContent: "space-between" }]}>
        {(
          [
            [Sun, "Sunshine", "#995000"],
            [Snowflake, "Snow", "#145A92"],
            [Wind, "Wind km/h", c.green],
          ] as const
        ).map(([Icon, label, tone]) => (
          <View key={label} style={[s.row, { gap: 4 }]}>
            <Icon size={15} color={tone} />
            <T bold size={12} tone={tone}>
              {label}
            </T>
          </View>
        ))}
      </View>
      <T size={12} tone={c.muted}>
        Tap a day for two-hour details · High/low °C
        {count < days.length ? " · " + (pos + 1) + "–" + Math.min(pos + count, 7) + " of 7" : ""}
      </T>
    </>
  );
}

export function DayHeading({ day }: { day: Day }) {
  const { Icon, name, color } = condition(day.code);
  return (
    <View style={s.row}>
      <Icon size={22} color={color} />
      <T bold style={{ flex: 1 }}>
        {dateLabel(day.date)} · {name}
      </T>
    </View>
  );
}
