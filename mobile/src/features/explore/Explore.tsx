import { ResortInfo } from "./ResortInfo";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { BookOpen, ChevronRight, Heart } from "lucide-react-native";
import { ids, resorts, type Preferences, type ResortID } from "../../data/resorts";
import { altitude, cm, duration, type ForecastPair } from "../../data/weather";
import { Button, Card, T, c, s } from "../../ui/kit";

export function Favourite({ active, toggle, id }: { active: boolean; toggle: () => void; id: ResortID }) {
  return (
    <Pressable
      accessibilityRole="button"
      aria-pressed={active}
      accessibilityState={{ selected: active }}
      accessibilityLabel={(active ? "Remove " : "Favourite ") + resorts[id].name}
      onPress={toggle}
      style={{
        width: 46,
        height: 46,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: c.paper,
        borderRadius: 23,
      }}
    >
      <Heart color={c.green} fill={active ? c.green : "transparent"} size={22} />
    </Pressable>
  );
}

export function Explore({
  prefs,
  available,
  choose,
  toggle,
}: {
  prefs: Preferences;
  available: (id: ResortID) => ForecastPair | undefined;
  choose: (id: ResortID) => void;
  toggle: (id: ResortID) => void;
}) {
  const [answer, setAnswer] = useState("");
  const listed = [...prefs.favourites, ...ids.filter((k) => !prefs.favourites.includes(k))];
  return (
    <>
      <T heading size={28}>
        Resorts
      </T>
      <T tone={c.muted}>Tap a heart to pin a favourite on this device.</T>
      {listed.map((id) => (
        <Card key={id}>
          <View style={s.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Select this resort"
              style={[s.row, { flex: 1 }]}
              onPress={() => choose(id)}
            >
              <View style={{ flex: 1, gap: 3 }}>
                {id === prefs.selected && (
                  <T size={12} tone={c.green} bold>
                    SELECTED
                  </T>
                )}
                <T heading size={21}>
                  {resorts[id].name}
                </T>
                <T tone={c.muted} size={13}>
                  {resorts[id].region}
                </T>
              </View>
              <ChevronRight size={20} color={c.muted} />
            </Pressable>
            <Favourite id={id} active={prefs.favourites.includes(id)} toggle={() => toggle(id)} />
          </View>
          <Summary pair={available(id)} />
          <View style={s.divider} />
          <ResortInfo id={id} />
        </Card>
      ))}
      <Card>
        <BookOpen color={c.green} size={24} />
        <T heading size={20}>
          Learn · Reading the snow
        </T>
        <T>If there are 82 cm on the ground and 0 cm of fresh snow in 24 hours, what does that mean?</T>
        {["All the snow melted", "Older snow remains"].map((label) => (
          <Button
            key={label}
            label={label}
            kind={answer === label ? "solid" : "plain"}
            onPress={() => setAnswer(label)}
          />
        ))}
        {!!answer && (
          <T bold>
            {answer === "Older snow remains" ? "Correct." : "Try again."} Depth includes older layers. Fresh
            snow measures recent snowfall.
          </T>
        )}
      </Card>
    </>
  );
}

function Summary({ pair }: { pair?: ForecastPair }) {
  if (!pair) return null;
  return (
    <View style={{ gap: 6 }}>
      <T bold tone={c.muted} size={12}>
        TODAY · MODEL ESTIMATES
      </T>
      {[pair.resort, pair.upper].map(
        (r, i) =>
          r && (
            <View key={i} style={[s.wrap, { alignItems: "center", justifyContent: "space-between" }]}>
              <T size={13} bold>
                {i ? "Upper" : "Resort"} · {altitude(r.elevation)}
              </T>
              <T size={13} tone={c.amber}>
                {duration(r.forecast[0].sun)} sun
              </T>
              <T size={13} tone="#145A92">
                {cm(r.depth)} depth
              </T>
            </View>
          ),
      )}
    </View>
  );
}
