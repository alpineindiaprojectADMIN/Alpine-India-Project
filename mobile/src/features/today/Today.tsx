import { useState } from "react";
import { ImageBackground, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  Bookmark,
  BookmarkCheck,
  CableCar,
  Clock3,
  CloudSun,
  Snowflake,
  Sunset,
  TriangleAlert,
} from "lucide-react-native";
import { areas, conditions, duration, time, type AreaID } from "../../data/demo";
import { Button, Card, Stat, T, c, s } from "../../ui/kit";

const cm = (n: number | null) => (n === null ? "Unknown" : n + " cm");

export function Today({
  id,
  minute,
  onTime,
  onMap,
  onSave,
  saved,
}: {
  id: AreaID;
  minute: number;
  onTime: () => void;
  onMap: () => void;
  onSave: () => void;
  saved: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const area = areas[id];
  const { report, lift, daylight } = conditions(id, minute);
  return (
    <>
      <ImageBackground
        source={require("../../../assets/ridge.jpg")}
        resizeMode="cover"
        style={{ borderRadius: 23, overflow: "hidden", backgroundColor: c.green }}
      >
        <LinearGradient
          colors={["rgba(6,29,35,.38)", "rgba(6,29,35,.09)", "rgba(3,30,26,.95)"]}
          style={{ padding: 19, minHeight: 208, justifyContent: "space-between", gap: 20 }}
        >
          <View style={s.spread}>
            <T tone="white" size={13} bold>
              DEMO / {area.elevation}
            </T>
            <T tone="white" size={13} bold>
              {time(minute)} IST
            </T>
          </View>
          <View style={{ gap: 5 }}>
            <T heading tone="white" size={31}>
              {area.name}
            </T>
            {report ? (
              <View style={s.row}>
                <CloudSun color={c.orange} size={24} />
                <T tone="white" size={15} bold>
                  {area.temperature}°C · Wind {area.wind} km/h
                </T>
              </View>
            ) : (
              <T tone="white" bold>
                Forecast expired
              </T>
            )}
          </View>
        </LinearGradient>
      </ImageBackground>
      <Card>
        <View style={s.row}>
          <Snowflake color={c.green} size={21} />
          <T heading size={19}>
            Snow report
          </T>
        </View>
        {report ? (
          <>
            <View style={s.row}>
              <Stat label="On ground" value={cm(report.depth)} />
              <Stat label="Past 24 h" value={cm(report.past)} />
              <Stat label="Next 24 h" value={cm(report.next)} />
            </View>
            {expanded && (
              <View style={s.row}>
                <Stat label="Past 48 h" value={cm(report.twoDays)} />
                <Stat label="Past 72 h" value={cm(report.threeDays)} />
              </View>
            )}
            <T tone={c.muted} size={13}>
              Sample estimates · 08:05–08:35 IST
            </T>
            {expanded && (
              <T size={13}>
                Depth includes older layers. A missing hour makes the full snowfall total unknown.
              </T>
            )}
            <Button
              label={expanded ? "Hide history" : "See 48 h and 72 h snowfall"}
              kind="plain"
              onPress={() => setExpanded(!expanded)}
            />
          </>
        ) : (
          <T tone={c.amber}>No current estimate. The sample ended at 08:35 IST.</T>
        )}
      </Card>
      <Card>
        <View style={s.row}>
          <CableCar color={c.green} size={22} />
          <T bold style={{ flex: 1 }}>
            {area.lift}
          </T>
          <T size={14} bold tone={lift === "Open" ? c.green : c.amber}>
            {lift}
          </T>
        </View>
        <T tone={c.muted} size={13}>
          Sample notice · 07:30–09:00 IST
        </T>
        <View style={s.divider} />
        <View style={s.row}>
          <TriangleAlert color={c.amber} size={22} />
          <T bold style={{ flex: 1 }}>
            Avalanche bulletin
          </T>
          <T size={14} bold tone={c.amber}>
            Unknown
          </T>
        </View>
        <T size={13} tone={c.muted}>
          No bulletin in this exercise. Missing information gives no assurance of safety.
        </T>
        <Button label="View area map" kind="plain" onPress={onMap} />
      </Card>
      <Card>
        <View style={s.row}>
          <Sunset color={c.amber} size={22} />
          <T heading size={18}>
            Daylight
          </T>
        </View>
        <View style={s.row}>
          <Stat label="Sunrise" value={time(area.sunrise)} />
          <Stat label="Sunset" value={time(area.sunset)} />
          <Stat label="Remaining" value={daylight ?? "—"} />
        </View>
        <T size={13} tone={c.muted}>
          {duration(area.sunset - area.sunrise)} of daylight · Sample day in India
        </T>
      </Card>
      <Button
        icon={saved ? BookmarkCheck : Bookmark}
        label={saved ? "View saved trip" : "Prepare offline trip"}
        onPress={onSave}
      />
      <Button
        icon={Clock3}
        kind="plain"
        label={minute >= 540 ? "Restart demo at 08:10" : "Test expiry at 09:05"}
        onPress={onTime}
      />
    </>
  );
}
