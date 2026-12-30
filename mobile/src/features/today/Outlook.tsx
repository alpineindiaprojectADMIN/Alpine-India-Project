import { useState } from "react";
import { View } from "react-native";
import { Week, DayHeading } from "./Week";
import { bearing, cm, duration, speed, type Report } from "../../data/weather";
import { T, c, s, Card } from "../../ui/kit";

type Day = Report["forecast"][number];
function Details({ day }: { day: Day }) {
  return (
    <View style={{ gap: 10 }}>
      <DayHeading day={day} />
      <View style={{ backgroundColor: "#FFF2DC", padding: 12, borderRadius: 13, gap: 5 }}>
        <T bold tone={c.amber}>
          Sunshine {duration(day.sun)} · Daylight {duration(day.daylight)}
        </T>
        <View
          style={{ flexDirection: "row", gap: 3, height: 36, marginTop: 9, marginBottom: 3 }}
          accessibilityRole="image"
          accessibilityLabel="Sunshine by two-hour interval. Exact totals are in the table below."
        >
          {day.slots.map((slot) => (
            <View
              key={slot.from}
              style={{
                flex: 1,
                borderRadius: 4,
                overflow: "hidden",
                justifyContent: "flex-end",
                backgroundColor: slot.sun === null ? "#BFC5C6" : "#F2DFB7",
              }}
            >
              {slot.sun !== null && (
                <View style={{ backgroundColor: "#E18A05", height: (slot.sun / 72 + "%") as `${number}%` }} />
              )}
            </View>
          ))}
        </View>
        <View style={[s.spread, { marginBottom: 8 }]}>
          {["00", "06", "12", "18", "24"].map((time) => (
            <T key={time} size={11} tone={c.amber}>
              {time}
            </T>
          ))}
        </View>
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
export function Outlook({ report }: { report: Report }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const selected = report.forecast.find((day) => day.date === expanded);
  return (
    <Card style={{ padding: 13, gap: 9 }}>
      <Week
        report={report}
        expanded={expanded}
        toggle={(date) => setExpanded(expanded === date ? null : date)}
      />
      {selected && <Details day={selected} />}
      <T size={12} tone={c.muted}>
        Full days include earlier hours. Icons show the day's strongest weather. Gold shows sunshine as a
        share of daylight. Blue fills at 10 cm of new snow. A dash means unknown.
      </T>
    </Card>
  );
}
