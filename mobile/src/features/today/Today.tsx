import { Advisories } from "./Advisories";
import { useState, type ReactNode } from "react";
import { ImageBackground, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { RefreshCw, Snowflake, Map as MapIcon, ChevronDown } from "lucide-react-native";
import { resorts, type ResortID } from "../../data/resorts";
import { cm, indiaTime, speed, duration, type ForecastPair, type Report } from "../../data/weather";
import { Button, Card, Stat, T, c, s } from "../../ui/kit";
import { External } from "../../ui/External";
import { Favourite } from "../explore/Explore";
import { Outlook } from "./Outlook";
import { Levels, type LevelsProps } from "./Levels";
import { Alerts, type AlertProps } from "./Alerts";
import { Ride } from "./Ride";

export function Today({
  id,
  now,
  report,
  pair,
  upper,
  selectUpper,
  expired,
  saved,
  current,
  configure,
  loading,
  error,
  load,
  counts,
  onMap,
  onSwitch,
  toggle,
  favourite,
  offline,
}: LevelsProps & AlertProps & {
  saved?: ForecastPair;
  id: ResortID;
  now: number;
  report?: Report;
  expired: boolean;
  loading: boolean;
  error: string;
  load: () => void;
  counts: ReactNode;
  onMap: () => void;
  onSwitch: () => void;
  toggle: () => void;
  favourite: boolean;
  offline: boolean;
}) {
  const area = resorts[id];
  const daylight = report?.forecast[0];
  const remaining = daylight
    ? Math.max(
        0,
        Math.min(
          daylight.daylight,
          (Date.parse(daylight.date + "T" + daylight.set + ":00+05:30") - now) / 1000,
        ),
      )
    : null;
  const [archive, setArchive] = useState(false);
  const minutes = report ? Math.max(0, Math.floor((now - report.received) / 60000)) : 0;
  const [history, setHistory] = useState(false);
  return (
    <>
      <ImageBackground
        source={require("../../../assets/ridge.jpg")}
        resizeMode="cover"
        style={{ borderRadius: 22, overflow: "hidden", backgroundColor: c.green }}
      >
        <LinearGradient
          colors={["rgba(6,29,35,.38)", "rgba(6,29,35,.15)", "rgba(3,30,26,.95)"]}
          style={{ padding: 17, minHeight: 190, justifyContent: "space-between", gap: 18 }}
        >
          <View style={s.spread}>
            <Button label="Change resort" icon={ChevronDown} kind="plain" onPress={onSwitch} />
            <Favourite active={favourite} id={id} toggle={toggle} />
          </View>
          <View style={{ gap: 3 }}>
            <T tone="white" size={13} bold>
              {area.region}
            </T>
            <T heading tone="white" size={30}>
              {area.name}
            </T>
            {report && (
              <T tone="white" bold>
                {report.temperature === null ? "—" : Math.round(report.temperature) + "°C"} · Wind{" "}
                {speed(report.wind)} km/h · {upper ? "Upper lift" : "Resort"} · {report.elevation} m
              </T>
            )}
          </View>
        </LinearGradient>
      </ImageBackground>
      {report && (
        <View style={{gap: 6}}>
          <T bold size={13} tone={c.green}>
            {minutes ? "Updated " + minutes + " min ago" : "Updated just now"} · {offline ? "Offline copy" : "Pull down to refresh"}
          </T>
          <Button label={loading ? "Refreshing…" : "Refresh forecast"} icon={RefreshCw} kind="plain"
            disabled={offline || loading} onPress={load} />
        </View>
      )}
      <Advisories key={id} id={id} now={now} offline={offline} />
      <Alerts id={id} pair={pair} now={now} current={current} configure={configure} offline={offline} />
      <Levels pair={pair} upper={upper} selectUpper={selectUpper} />
      {report && <Outlook report={report} />}
      {report && (
        <Card>
          <View style={s.row}>
            <Snowflake color={c.green} size={20} />
            <T heading size={20}>
              Estimated snow
            </T>
          </View>
          <View style={s.row}>
            <Stat label="On ground" value={cm(report.depth)} />
            <Stat label="Past 24 h" value={cm(report.past[0])} />
            <Stat label="Next 24 h" value={cm(report.next)} />
          </View>
          {history && (
            <View style={s.row}>
              {["Past 48 h", "Past 72 h", "Past week"].map((label, i) => (
                <Stat key={label} label={label} value={cm(report.past[i + 1])} />
              ))}
            </View>
          )}
          <T size={13} tone={c.muted}>
            Daylight left · {duration(remaining)} · Sunset {daylight?.set} IST
          </T>
          <T size={13} tone={c.muted}>
            Last snowy hour · {report.last ?? "Unknown"}
            {report.last?.includes("·") ? " IST" : ""}
          </T>
          <T size={12} tone={c.muted}>
            Windows from {report.asOf} IST · Retrieved {indiaTime(report.received).slice(11)} IST
            {offline ? " · Offline" : ""}
          </T>
          <Button
            kind="plain"
            label={history ? "Hide history" : "Show 48 h, 72 h and weekly snow"}
            onPress={() => setHistory(!history)}
          />
        </Card>
      )}
      {!report && (
        <Card>
          <T heading size={22}>
            Snow, sun and wind
          </T>
          <T>
            Compare the resort and upper lift by altitude. Tap any of the next seven days for two-hour
            sunshine, snow and wind.
          </T>
          {expired && (
            <T tone={c.amber} bold>
              Forecast expired. Refresh for current estimates.
            </T>
          )}
          {saved && (
            <>
              <Button kind="plain" label={archive ? "Hide old forecast" : "View old forecast"}
                onPress={() => setArchive(!archive)} />
              {archive && (
                <View style={{gap: 6, padding: 12, backgroundColor: "#FFF1D9", borderRadius: 12}}>
                  <T bold tone={c.amber}>Outdated · Saved {indiaTime(saved.resort.received).replace("T"," ")} IST</T>
                  <T size={13}>Historical estimates only. Do not use for current decisions.</T>
                  {[saved.resort, saved.upper].map((r,i) => r && (
                    <View key={i}>
                      <T bold>{i ? "Upper lift" : "Resort"} · {r.elevation} m</T>
                      <T size={14}>Depth {cm(r.depth)} · Previous 24 h {cm(r.past[0])}</T>
                      <T size={14}>Next 24 h at that time · {cm(r.next)} snow · Gusts {speed(r.gust)} km/h</T>
                    </View>
                  ))}
                </View>
              )}
            </>
          )}
          <T size={13} tone={c.muted}>
            On request, Open-Meteo receives your IP address and two fixed resort points. No GPS.
          </T>
          <Button
            label={loading ? "Loading forecast…" : "Load " + area.name + " forecast"}
            disabled={loading || offline}
            onPress={load}
          />
          {offline && <T tone={c.amber}>Reconnect for forecasts. Maps and favourites work offline.</T>}
        </Card>
      )}
      {!!error && <T tone={c.red}>{error}</T>}
      <Button icon={MapIcon} label="Pistes and lifts" onPress={onMap} />
      {counts}
      <Ride id={id} now={now} />
      <T tone={c.muted} size={13}>
        Open-Meteo · Model estimates, aggregated in IST. Conditions can vary by slope and altitude. Lift
        status and avalanche risk are unconfirmed.
      </T>
      <View style={s.wrap}>
        <External label="Open-Meteo" url="https://open-meteo.com/" />
        <External label="CC BY 4.0" url="https://creativecommons.org/licenses/by/4.0/" />
      </View>
    </>
  );
}
