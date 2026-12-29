import { useState } from "react";
import { View, Pressable } from "react-native";
import { ChevronDown, ChevronUp, Sun, Snowflake, Wind } from "lucide-react-native";
import { bearing, cm, dateLabel, duration, speed, type Report } from "../../data/weather";
import { T, c, s, Card } from "../../ui/kit";

type Day = Report["forecast"][number];
function Details({ day }: { day: Day }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={{ backgroundColor: "#FFF2DC", padding: 12, borderRadius: 13, gap: 5 }}>
        <T bold tone={c.amber}>
          Sunshine {duration(day.sun)} · Daylight {duration(day.daylight)}
        </T>
        <T size={14}>
          Sunrise {day.rise} · Sunset {day.set} IST
        </T>
      </View>
      <T size={13} tone={c.muted}>
        Peak wind {speed(day.wind)} km/h · Gust {speed(day.gust)} km/h
      </T>
      <View style={[s.row, { gap: 2 }]}>
        {["Time IST", "Sun", "Wind", "Snow"].map((t, i) => (
          <T
            key={t}
            size={12}
            bold
            tone={c.muted}
            style={{ flex: i === 0 ? 1.3 : 1, textAlign: i === 0 ? "left" : "right" }}
          >
            {t}
          </T>
        ))}
      </View>
      {day.slots.map((slot) => (
        <View key={slot.from} style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 8 }}>
          <View style={[s.row, { gap: 2 }]}>
            <View style={{ flex: 1.3 }}>
              <T bold size={13}>
                {slot.from.slice(0, 2)}–{slot.until.slice(0, 2)} h
              </T>
              <T size={12} tone={c.muted}>
                {slot.temp === null ? "—" : Math.round(slot.temp) + "°C"}
              </T>
            </View>
            <View style={{ flex: 1, alignItems: "flex-end", gap: 4 }}>
              <T size={13} bold tone={slot.sun ? c.amber : c.muted}>
                {duration(slot.sun)}
              </T>
              {slot.sun !== null && (
                <View style={{ height: 4, width: "88%", backgroundColor: c.line, borderRadius: 2 }}>
                  <View
                    style={{
                      height: 4,
                      width: (slot.sun / 72 + "%") as `${number}%`,
                      backgroundColor: "#DC820A",
                      borderRadius: 2,
                    }}
                  />
                </View>
              )}
            </View>
            <View style={{ flex: 1, alignItems: "flex-end" }}>
              <T size={13} bold>
                {speed(slot.wind)} {slot.wind === null ? "" : bearing(slot.direction)}
              </T>
              <T size={12} tone={c.muted}>
                G {speed(slot.gust)}
              </T>
            </View>
            <T size={13} bold style={{ flex: 1, textAlign: "right" }}>
              {cm(slot.snow)}
            </T>
          </View>
        </View>
      ))}
      <T size={12} tone={c.muted}>
        Each row covers two hours. Sun and snow are totals. Wind is the highest hourly speed and its
        direction. G is peak gust. Speeds in km/h. Temperature at the start. A dash means unknown.
      </T>
    </View>
  );
}
export function Outlook({ days }: { days: Report["forecast"] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <Card style={{ padding: 13, gap: 6 }}>
      <T heading size={20}>
        7-day forecast
      </T>
      <T size={13} tone={c.muted}>
        Tap a date for two-hour intervals · IST · Wind in km/h
      </T>
      <View style={[s.row, { paddingVertical: 7, gap: 4 }]}>
        <View style={{ flex: 1.05 }}>
          <T bold size={12}>
            Date
          </T>
        </View>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Sun color={c.amber} size={18} />
          <T bold size={12}>
            Sun
          </T>
        </View>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Wind color={c.green} size={18} />
          <T bold size={12}>
            Wind
          </T>
        </View>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Snowflake color="#165BA5" size={18} />
          <T bold size={12}>
            Snow
          </T>
        </View>
        <View style={{ width: 16 }} />
      </View>
      {days.map((day, i) => {
        const open = expanded === day.date;
        const Arrow = open ? ChevronUp : ChevronDown;
        const name = dateLabel(day.date);
        const title = i === 0 ? "Today" : name.slice(0, 3),
          short = name.replace(/^[^ ]+ /, "");
        return (
          <View
            key={day.date}
            style={{ borderTopWidth: 1, borderColor: c.line, paddingBottom: open ? 10 : 0 }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              aria-expanded={open}
              accessibilityHint="Sunshine, peak wind in km/h, snow. Toggle two-hour details."
              onPress={() => setExpanded(open ? null : day.date)}
              style={[s.row, { gap: 4, minHeight: 56, paddingVertical: 6 }]}
            >
              <View style={{ flex: 1.05 }}>
                <T size={14} bold>
                  {title}
                </T>
                <T size={12} tone={c.muted}>
                  {short}
                </T>
              </View>
              <T size={13} style={{ flex: 1, textAlign: "center" }} bold tone={c.amber}>
                {duration(day.sun)}
              </T>
              <T size={14} style={{ flex: 1, textAlign: "center" }} bold>
                {speed(day.wind)}
              </T>
              <T size={13} style={{ flex: 1, textAlign: "center" }} bold>
                {cm(day.snow)}
              </T>
              <Arrow size={16} color={c.green} />
            </Pressable>
            {open && <Details day={day} />}
          </View>
        );
      })}
      <T size={12} tone={c.muted}>
        Whole calendar days, including hours already past. Forecast sunshine can differ from daylight and from
        sun on a shaded slope.
      </T>
    </Card>
  );
}
