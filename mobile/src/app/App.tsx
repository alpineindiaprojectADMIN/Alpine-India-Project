import { useEffect, useState } from "react";
import { AppState, BackHandler, Image, Platform, Pressable, RefreshControl, ScrollView, StatusBar, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { CircleUserRound, Compass, Map as MapIcon, MountainSnow, Phone } from "lucide-react-native";
import { useFonts } from "expo-font";
import { useNetworkState } from "expo-network";
import { BetaCounts } from "./BetaCounts";
import { choice, setChoice, signal, watchMetrics } from "../data/metrics";
import { Today } from "../features/today/Today";
import { AreaMap } from "../features/map/AreaMap";
import { Profile } from "../features/profile/Profile";
import { Explore } from "../features/explore/Explore";
import { device, unsubscribe } from "../data/push";
import { usePull } from "./usePull";
import { useAccount } from "./useAccount";
import { forgetAccount } from "../data/account";
import { useForecast } from "./useForecast";
import { Help } from "../features/help/Help";
import { Button, T, c, s } from "../ui/kit";
import { ids, decode, type Preferences, type ResortID } from "../data/resorts";
import * as storage from "../data/storage";

const tabs = [
  ["Forecast", MountainSnow],
  ["Map", MapIcon],
  ["Resorts", Compass],
  ["Profile", CircleUserRound],
] as const;
type Tab = (typeof tabs)[number][0];

function restore() {
  try {
    const prefs = decode(storage.load());
    if (Platform.OS === "web" && typeof location !== "undefined") {
      const linked = ids.find(id => location.hash === "#weather=" + id);
      if (linked) {
        prefs.selected = linked;
        window.history.replaceState(null, "", location.pathname);
      }
    }
    return { prefs, message: "" };
  } catch {
    return { prefs: decode(null), message: "Saved resorts unavailable. You can still explore." };
  }
}
function Companion() {
  const [counts, setCounts] = useState(choice);
  useEffect(() => watchMetrics(setCounts), []);
  const settings = counts !== "unavailable" && (
    <BetaCounts key={counts} mode={counts} change={value => setCounts(setChoice(value))} />
  );
  const [initial] = useState(restore);
  const [guest, setPrefs] = useState<Preferences>(initial.prefs);
  const [error, setError] = useState(initial.message);
  const [cache, setCache] = useState(storage.readyLabel);
  const [tab, setTab] = useState<Tab>(() =>
    Platform.OS === "web" && typeof location !== "undefined" && location.hash === "#profile"
      ? "Profile" : "Forecast");
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const back = () => {
      if (location.hash === "#profile") {
        window.history.replaceState(null, "", location.pathname);
        setTab("Profile");
        setHelp(false);
      }
    };
    back();
    window.addEventListener("hashchange", back);
    return () => window.removeEventListener("hashchange", back);
  }, []);
  const [clear, setClear] = useState(false);
  useEffect(() => {
    setClear(false);
  }, [tab]);
  useEffect(() => storage.watchCache(setCache), []);
  const [help, setHelp] = useState(false);
  const id = guest.selected;
  const [now, setNow] = useState(Date.now);
  const network = useNetworkState();
  const offline = network.isConnected === false || network.isInternetReachable === false;
  const auth=useAccount(offline);
  const prefs:Preferences=auth.account ? {selected:id, favourites:auth.account.favourites,rider:auth.account.rider} : guest;
  const [active, setActive] = useState(AppState.currentState === "active");
  const viewing = tab === "Forecast" && !help;
  const forecast = useForecast(id, now, active && !help, offline);
  const pull = usePull(viewing && !offline && !forecast.loading, forecast.load);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 5000);
    const sub = AppState.addEventListener("change", state => { setActive(state === "active"); tick(); });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (help) {
        setHelp(false);
        return true;
      }
      if (tab !== "Forecast") {
        setTab("Forecast");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [tab, help]);

  function update(next: Preferences, reset = false) {
    try {
      if (reset) {
        forecast.resetWeather();
        storage.clear();
        if (Platform.OS === "web") setCounts(setChoice("ask"));
      } else storage.save(JSON.stringify(next));
      setError("");
    } catch {
      setError(
        reset
          ? "Could not clear device storage."
          : "Changes are for this session only. Device storage unavailable.",
      );
      if (reset) return;
    }
    setPrefs(next);
  }
  function choose(selected: ResortID) {
    void signal(selected);
    update({ ...guest, selected });
    setTab("Forecast");
  }
  function toggle(area: ResortID) {
    if(auth.restoring || auth.busy)return;
    if(auth.account){
      void auth.run({op:prefs.favourites.includes(area)?"unpin":"pin",area});
      return;
    }
    const favourites = prefs.favourites.includes(area)
      ? prefs.favourites.filter((v) => v !== area)
      : [...prefs.favourites, area];
    update({ ...prefs, favourites });
  }

  return (
    <SafeAreaView style={{ flex: 1, alignItems: "center", backgroundColor: "#DEE7E0" }}>
      <StatusBar barStyle="dark-content" />
      <View style={{ flex: 1, width: "100%", maxWidth: 540, backgroundColor: c.paper }}>
        <View style={[s.spread, { paddingHorizontal: 16, paddingVertical: 10 }]}>
          <View style={[s.row, { flex: 1 }]}>
            <Image source={require("../../assets/logo.png")} style={{ width: 42, height: 42 }} />
            <View style={{ flex: 1 }}>
              <T bold size={15}>
                Alpine India Project
              </T>
              <T size={12} tone={c.amber} bold>
                {offline ? "Offline · " : ""}Resort preview
              </T>
            </View>
          </View>
          <Button
            label={help ? "Close" : "Help"}
            icon={help ? undefined : Phone}
            kind="danger"
            onPress={() => setHelp(!help)}
          />
        </View>
        {(error || auth.error) !== "" && (
          <View accessibilityRole="alert" style={{ padding: 12, backgroundColor: "#FBECE8" }}>
            <T tone={c.red}>{error || auth.error}</T>
          </View>
        )}
        <ScrollView
          key={tab}
          nativeID={tab === "Forecast" ? "forecast-scroll" : undefined}
          refreshControl={Platform.OS !== "web" && viewing && !offline
            ? <RefreshControl refreshing={forecast.loading} onRefresh={forecast.load} tintColor={c.green} />
            : undefined}
          style={{ flex: 1, display: help ? "none" : "flex" }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 28, gap: 14 }}
        >
          {viewing && !!(pull || forecast.loading) && (
            <View accessibilityLiveRegion="polite" style={{ alignItems: "center" }}>
              <T bold tone={c.green}>{forecast.loading ? "Updating weather…" : pull}</T>
            </View>
          )}
          {tab === "Forecast" && (
            <Today
              key={id}
              id={id}
              now={now}
              {...forecast}
              offline={offline}
              counts={counts === "ask" ? settings : null}
              onMap={() => {
                void signal("map");
                setTab("Map");
              }}
              onSwitch={() => setTab("Resorts")}
              toggle={() => toggle(id)}
              favourite={prefs.favourites.includes(id)}
            />
          )}
          {tab === "Map" && <AreaMap connected={!!auth.account?.rider && !help} key={id} id={id} report={forecast.report} upper={forecast.upper} />}
          {tab === "Profile" && auth.restoring && <T>Checking account…</T>}
          {tab === "Profile" && !auth.restoring && (
            <Profile prefs={prefs} now={now} choose={choose} auth={auth} guest={guest}
              key={auth.account?"account":"guest"}
              save={async rider => {
                if(auth.account)return rider ? auth.run({op:"profile",...rider}) : false;
                update({ ...guest, rider });
                return true;
              }} />
          )}
          {tab === "Resorts" && (
            <>
              <Explore available={forecast.available} prefs={prefs} choose={choose} toggle={toggle} />
              <T size={13} tone={c.muted}>
                {cache}
              </T>
              {Platform.OS === "web" && (
                <View style={{ gap: 6 }}>
                  <T heading size={19}>Add AIP to your home screen</T>
                  <T size={14}>iPhone · In Safari, tap Share, then Add to Home Screen.</T>
                  <T size={14}>Android · In Chrome, open the menu and choose Add to Home screen or Install app.</T>
                  <T size={13} tone={c.muted}>
                    Open the app once while connected and wait for offline readiness. Maps and guest favourites
                    work offline. Account sync and new forecasts need a connection. Help is a simulation.
                  </T>
                </View>
              )}
              {settings}
              {clear && (
                <T>Remove your rider profile, favourites, weather settings, saved forecasts, the selected resort, phone alerts, beta count settings and any local notes from the older demo? This removes the device key. A connected profile also signs out everywhere. Your online AIP account will remain.</T>
              )}
              <Button
                disabled={auth.busy || auth.restoring}
                label={clear ? "Confirm clear" : "Clear local data"}
                kind="danger"
                onPress={async () => {
                  if (!clear) {
                    setClear(true);
                    return;
                  }
                  if (device()) {
                    try { await unsubscribe(); }
                    catch {
                      setError("Reconnect to remove phone alerts before clearing device data.");
                      return;
                    }
                  }
                  if(auth.account && !await auth.run({op:"logout"}))return;
                  try {await forgetAccount();} catch {setError("Could not clear the device sign-in.");return;}
                  update(decode(null), true);
                  setClear(false);
                }}
              />
              {clear && <Button label="Cancel" kind="plain" onPress={() => setClear(false)} />}
            </>
          )}
        </ScrollView>
        {help && (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 18, gap: 16 }}>
            <Help close={() => setHelp(false)} />
          </ScrollView>
        )}
        {!help && (
          <View
            accessibilityRole="tablist"
            accessibilityLabel="Main navigation"
            style={[
              s.row,
              { padding: 8, gap: 2, backgroundColor: c.white, borderTopWidth: 1, borderColor: c.line },
            ]}
          >
            {tabs.map(([name, Icon]) => {
              const active = name === tab;
              const color = active ? c.green : c.muted;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="tab"
                  aria-selected={active}
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={name}
                  onPress={() => {
                    if (!active && name === "Map") void signal("map");
                    setTab(name);
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 8,
                    gap: 3,
                    alignItems: "center",
                    borderRadius: 14,
                    backgroundColor: active ? c.pale : c.white,
                  }}
                >
                  <Icon color={color} size={22} strokeWidth={active ? 2.5 : 1.8} />
                  <T tone={color} bold size={12} style={{ textAlign: "center" }}>
                    {name}
                  </T>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  const [ready, error] = useFonts({
    Inter: require("@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf"),
    InterBold: require("@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf"),
    InterExtra: require("@expo-google-fonts/inter/800ExtraBold/Inter_800ExtraBold.ttf"),
  });
  if (!ready && !error) return null;
  return (
    <SafeAreaProvider>
      <Companion />
    </SafeAreaProvider>
  );
}
