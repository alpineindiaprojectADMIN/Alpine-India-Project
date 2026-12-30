import { useState } from "react";
import { View } from "react-native";
import { Bell } from "lucide-react-native";
import { Button, Card, T, c, s } from "../../ui/kit";
import { evaluate, keys, thresholds, type Rule, type Rules } from "../../data/alerts";
import { device, prepare, subscribe, supported, unsubscribe } from "../../data/push";
import { type ResortID, resorts } from "../../data/resorts";
import { indiaTime, type ForecastPair } from "../../data/weather";
import type { Options } from "../../data/weatherStore";

const labels = {
  fresh: "Fresh snow · past 24 h ≥", snow: "Forecast snow · next 24 h ≥",
  gust: "Peak gust · next 24 h ≥", cold: "Lowest temperature · next 24 h ≤", morning: "Morning report · IST",
};
function unit(key: Rule, n: number) {
  return key === "morning" ? "0" + n + ":00" : n + (key === "cold" ? "°C" : key === "gust" ? " km/h" : " cm");
}
export type AlertProps = { current: Options; configure: (next: Options) => void };
export function Alerts({id, pair, now, current, configure, offline}: AlertProps & {
  id: ResortID; pair?: ForecastPair; now: number; offline: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const { rules, auto } = current;
  const enabled = keys.some(k => k !== "morning" && rules[k] !== null);
  const level = rules.upper ? "Upper lift" : "Resort";
  const result = evaluate(rules, rules.upper ? pair?.upper : pair?.resort, Math.max(now, Date.now()));
  const set = (patch: Partial<Rules>) => configure({ auto, rules: {...rules, ...patch} });
  return (
    <>
      {enabled && (
        <Card style={{backgroundColor: result.matches.length ? "#FFF1D9" : c.pale}}>
          <T bold>{level} · Model alerts</T>
          <View accessibilityLiveRegion="polite">
            {!result.active ? <T>Load a current forecast for this height to check alerts.</T> :
              result.matches.map(text => <T key={text} bold tone={c.amber}>{text}</T>)}
            {result.active && !result.matches.length && !result.missing.length && <T>No thresholds reached.</T>}
            {!!result.missing.length && <T>Missing data · {result.missing.join(", ")}</T>}
          </View>
          <T size={12} tone={c.muted}>Personal estimates only. Check official warnings separately.</T>
        </Card>
      )}
      <Button kind="plain" icon={Bell} label={expanded ? "Close weather settings" : "Weather alerts & refresh"}
        onPress={() => setExpanded(!expanded)} />
      {expanded && (
        <Card>
          <T heading size={20}>{resorts[id].name} · Weather settings</T>
          <T size={14}>Auto-refresh checks this resort on opening and when the forecast expires while
            AIP is active. Open-Meteo receives two fixed points and your IP address.</T>
          <Button label={auto ? "Auto-refresh on · Turn off" : "Turn on auto-refresh"} selected={auto}
            kind={auto ? "solid" : "plain"} onPress={() => configure({rules, auto: !auto})} />
          <T bold>My alert height</T>
          <View style={s.wrap}>
            {["Resort", "Upper lift"].map((name, i) => (
              <Button key={name} label={name + " alerts"} selected={rules.upper === !!i}
                kind={rules.upper === !!i ? "solid" : "plain"} onPress={() => set({upper: !!i})} />
            ))}
          </View>
          <T size={13}>In-app alerts use the latest valid forecast. Settings apply to this resort on this device.
            The morning report needs phone notifications.</T>
          {keys.map(k => (
            <View key={k} style={{gap:6}}>
              <T bold size={14}>{labels[k]}</T>
              <View style={s.wrap}>
                {[null, ...thresholds[k]].map(n => (
                  <Button key={String(n)} label={n === null ? "Off" : unit(k,n)}
                    accessibilityLabel={labels[k] + " " + (n === null ? "Off" : unit(k,n))}
                    selected={rules[k] === n} kind={rules[k] === n ? "solid" : "plain"}
                    onPress={() => set({[k]: n})} />
                ))}
              </View>
            </View>
          ))}
          <PhoneAlerts id={id} rules={rules} offline={offline} />
        </Card>
      )}
    </>
  );
}

function PhoneAlerts({id, rules, offline}: {id: ResortID; rules: Rules; offline: boolean}) {
  const [setup,setSetup] = useState<Awaited<ReturnType<typeof prepare>>>();
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const current = device();
  const saved = current?.id && current.expires && current.expires > Date.now();
  const changed = saved && (current.id !== id || JSON.stringify(current.rules) !== JSON.stringify(rules));
  async function run(action: "prepare" | "enable" | "stop") {
    setBusy(true);
    setMessage("");
    try {
      if (action === "prepare") setSetup(await prepare());
      if (action === "enable" && setup) {
        await subscribe(setup, id, rules);
        setSetup(undefined);
        setMessage("Phone settings saved.");
      }
      if (action === "stop") {
        await unsubscribe();
        setSetup(undefined);
        setMessage("Phone alerts removed.");
      }
    } catch (error) {
      setMessage(action === "stop" ? "Removal incomplete. Reconnect and retry." :
        (error as Error).message === "capacity" ? "This beta is full or your subscription has changed. Try removing it first." :
        "Couldn’t save notifications. Check browser permission, storage and connection.");
    } finally { setBusy(false); }
  }
  return (
    <>
      <T heading size={18}>Phone notifications</T>
      <T size={13}>One resort per device. Cloudflare stores your private push subscription, resort and rules
        for 90 days. Updates replace previous phone settings. Remove them here at any time.</T>
      <T size={13}>Checks roughly every 30 minutes. Threshold alerts are limited to one per six hours.
        Morning reports arrive during the selected hour in India. Delivery can be delayed or missed.</T>
      {saved && current?.id && <T bold>Saved for {resorts[current.id].name} until {indiaTime(current.expires!).slice(0,10)} IST</T>}
      {!!changed && <T tone={c.amber}>Changes apply in the app only until you update phone alerts.</T>}
      {!supported() ? <T>Open the published app in a supported browser. On iPhone, add it to your Home Screen
        and launch it there.</T> : (
        <Button disabled={offline || busy || !keys.some(k => rules[k] !== null)}
          label={setup ? "Confirm phone alerts" : saved ? "Update phone alerts" : "Set up phone alerts"}
          onPress={() => void run(setup ? "enable" : "prepare")} />
      )}
      {current && <Button kind="plain" label="Remove phone alerts" disabled={busy || offline} onPress={() => void run("stop")} />}
      {!!message && <View accessibilityLiveRegion="polite"><T>{message}</T></View>}
    </>
  );
}
