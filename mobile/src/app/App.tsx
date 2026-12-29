import { useEffect, useState } from "react";
import { AppState, BackHandler, Image, Pressable, ScrollView, StatusBar, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Bookmark, Compass, Map as MapIcon, MountainSnow, Phone } from "lucide-react-native";
import { useFonts } from "expo-font";
import { useNetworkState } from "expo-network";
import { Today } from "../features/today/Today";
import { AreaMap } from "../features/map/AreaMap";
import { Explore } from "../features/explore/Explore";
import { Saved } from "../features/saved/Saved";
import { Help } from "../features/help/Help";
import { Button, T, c, s } from "../ui/kit";
import {
  clockStart,
  minutes,
  freshTime,
  expiredTime,
  decodeTrip,
  type AreaID,
  type Trip,
} from "../data/demo";
import * as storage from "../data/storage";

const tabs = [
  ["Today", MountainSnow],
  ["Map", MapIcon],
  ["Explore", Compass],
  ["Saved", Bookmark],
] as const;
type Tab = (typeof tabs)[number][0];

function restore() {
  try {
    const raw = storage.load();
    const trip = decodeTrip(raw);
    return { trip, message: raw && !trip ? "Saved trip unreadable. Prepare a new trip." : "" };
  } catch {
    return { trip: null, message: "Device storage unavailable. You can still explore." };
  }
}

function Companion() {
  const [initial] = useState(restore);
  const [trip, setTrip] = useState(initial.trip);
  const [error, setError] = useState(initial.message);
  const [cache, setCache] = useState(storage.readyLabel);
  useEffect(() => storage.watchCache(setCache), []);
  const [tab, setTab] = useState<Tab>("Today");
  const [help, setHelp] = useState(false);
  const [id, setId] = useState<AreaID>(trip?.area ?? 0);
  const [start, setStart] = useState(() => trip?.clockStart ?? clockStart(freshTime));
  const [now, setNow] = useState(Date.now);
  const minute = minutes(start, now);
  const network = useNetworkState();

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 5000);
    const sub = AppState.addEventListener("change", tick);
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
      if (tab !== "Today") {
        setTab("Today");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [tab, help]);

  function update(next: Trip | null) {
    try {
      if (next) storage.save(JSON.stringify(next));
      else storage.remove();
      setTrip(next);
      setError("");
      return true;
    } catch {
      setError("Could not change device storage. Your changes were not saved.");
      return false;
    }
  }
  function choose(area: AreaID) {
    setId(area);
    setTab("Today");
  }
  function changeTime() {
    const instant = Date.now();
    const next = clockStart(minute >= 540 ? freshTime : expiredTime, instant);
    if (trip && !update({ ...trip, clockStart: next })) return;
    setNow(instant);
    setStart(next);
  }
  const offline = network.isConnected === false || network.isInternetReachable === false;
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
                {offline ? "Offline · " : ""}Fictional demo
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
        {error !== "" && (
          <View accessibilityRole="alert" style={{ padding: 12, backgroundColor: "#FBECE8" }}>
            <T tone={c.red}>{error}</T>
          </View>
        )}
        <ScrollView
          key={tab}
          style={{ flex: 1, display: help ? "none" : "flex" }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 28, gap: 14 }}
        >
          {tab === "Today" && (
            <Today
              id={id}
              minute={minute}
              onMap={() => setTab("Map")}
              onSave={() => setTab("Saved")}
              saved={trip?.area === id}
              onTime={changeTime}
            />
          )}
          {tab === "Map" && <AreaMap id={id} minute={minute} />}
          {tab === "Explore" && <Explore id={id} choose={choose} />}
          {tab === "Saved" && (
            <>
              <T size={13} tone={c.muted}>
                {cache}
              </T>
              <Saved trip={trip} selected={id} start={start} update={update} view={choose} />
            </>
          )}
        </ScrollView>
        {help && (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 18, gap: 16 }}>
            <Help trip={trip} close={() => setHelp(false)} />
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
                  onPress={() => setTab(name)}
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
