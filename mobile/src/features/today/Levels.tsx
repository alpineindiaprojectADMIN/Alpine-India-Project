import { Pressable, View } from "react-native";
import { CheckCircle2, Mountain, Trees } from "lucide-react-native";
import { altitude, cm, degrees, type ForecastPair } from "../../data/weather";
import { Card, T, c, s } from "../../ui/kit";

export type LevelsProps = { pair?: ForecastPair; upper: boolean; selectUpper: (upper: boolean) => void };

export function Levels({ pair, upper, selectUpper }: LevelsProps) {
  if (!pair) return null;
  return (
    <Card style={{ gap: 9, padding: 13 }}>
      <T heading size={19}>
        Forecast altitude
      </T>
      <View style={[s.row, { alignItems: "stretch", gap: 8 }]}>
        {[pair.resort, pair.upper].map((r, i) => {
          const active = upper === (i === 1);
          const label = i === 0 ? "Resort" : "Upper lift";
          const Icon = i === 0 ? Trees : Mountain;
          const ink = active ? c.white : c.green;
          const muted = active ? "#D8F2E5" : c.muted;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: !r }}
              aria-pressed={active}
              disabled={!r}
              accessibilityHint="Select this altitude for snow, sun and wind"
              onPress={() => selectUpper(i === 1)}
              style={{
                flex: 1,
                gap: 4,
                borderRadius: 14,
                padding: 10,
                backgroundColor: active ? c.green : c.paper,
              }}
            >
              <View style={[s.row, { gap: 5, flexWrap: "wrap" }]}>
                <Icon color={ink} size={16} />
                <T tone={ink} bold size={13}>
                  {label}
                </T>
                {active && <CheckCircle2 color="#FFCC81" size={15} />}
              </View>
              {r ? (
                <>
                  <T heading tone={ink} size={22}>
                    {altitude(r.elevation)}
                  </T>
                  <T tone={muted} size={13}>
                    {r.temperature === null ? "—" : degrees(r.temperature) + "C"} · {cm(r.depth)}
                  </T>
                </>
              ) : (
                <T size={13} tone={c.muted}>
                  Unavailable
                </T>
              )}
            </Pressable>
          );
        })}
      </View>
      <T tone={c.muted} size={12}>
        Model altitude above sea level · Temperature and snow depth
        {pair.upper?.grid === pair.resort.grid ? ". Both heights share a weather grid cell." : ""}
      </T>
    </Card>
  );
}
