import { useState } from "react";
import { View } from "react-native";
import Svg, { Path, G, Circle, Text as Label } from "react-native-svg";
import { areas, conditions, type AreaID } from "../../data/demo";
import { Button, Card, T, c, s } from "../../ui/kit";

const runs = [
  {
    number: 1,
    title: "Birch Lane",
    level: "Beginner",
    color: "#11714B",
    path: "M146 112 Q83 120 93 154 T53 184 Q25 216 155 243",
  },
  {
    number: 2,
    title: "East Turn",
    level: "Intermediate",
    color: "#165BA5",
    path: "M197 40 Q175 71 221 92 T235 154 Q192 180 242 201 T155 243",
  },
  {
    number: 3,
    title: "The Spine",
    level: "Advanced",
    color: "#3F3B53",
    path: "M197 40 L146 112 Q131 144 161 168 T155 243",
  },
];
export function AreaMap({ id, minute }: { id: AreaID; minute: number }) {
  const [grade, setGrade] = useState("All");
  const [showLift, setShowLift] = useState(true);
  const [showMap, setShowMap] = useState(true);
  const filtered = runs.filter((r) => grade === "All" || r.level === grade);
  const lift = conditions(id, minute).lift;
  return (
    <>
      <T heading size={26}>
        {areas[id].name}
      </T>
      <T tone={c.muted}>Shared training diagram · Fictional marked runs. Never use for navigation.</T>
      <View style={s.wrap}>
        {["All", ...runs.map((r) => r.level)].map((level) => (
          <Button
            key={level}
            label={level}
            selected={grade === level}
            kind={grade === level ? "solid" : "plain"}
            onPress={() => setGrade(level)}
          />
        ))}
      </View>
      <View style={s.wrap}>
        <Button
          kind="plain"
          label={showLift ? "Hide lift" : "Show lift"}
          onPress={() => setShowLift(!showLift)}
        />
        <Button
          kind="plain"
          label={showMap ? "List only" : "Show map"}
          onPress={() => setShowMap(!showMap)}
        />
      </View>
      {showMap && (
        <View
          style={{ overflow: "hidden", borderRadius: 18, backgroundColor: "#E1ECE6", aspectRatio: 320 / 280 }}
        >
          <Svg viewBox="0 0 320 280" width="100%" height="100%" accessible={false}>
            <Path d="M0 0H320V110L283 126L242 66L202 27L112 100L50 84L0 152Z" fill="#BBD2C7" />
            <Path d="M0 170L88 105L197 17L320 180V257L150 249L35 218Z" fill="#F9FBF9" />
            <G stroke="#93ADA4" strokeOpacity={0.44} fill="none">
              {Array.from({ length: 21 }, (_, i) => (
                <Path
                  key={i}
                  transform={"translate(0 " + (i * 14 - 90) + ")"}
                  d="M-12 100 C35 60 57 98 112 35 S212 -49 251 15 S316 77 350 40"
                />
              ))}
            </G>
            {showLift && (
              <G>
                <Path d="M155 243 L197 40" stroke={c.amber} strokeWidth={3} strokeDasharray="6 4" />
                {[0, 1, 2, 3, 4].map((n) => (
                  <Circle key={n} cx={155 + n * 10.5} cy={243 - n * 50.75} r={4} fill={c.amber} />
                ))}
              </G>
            )}
            {filtered.map((r) => (
              <G key={r.title}>
                <Path d={r.path} stroke={r.color} strokeWidth={5} strokeLinecap="round" fill="none" />
                <G
                  transform={["translate(87 134)", "translate(239 142)", "translate(151 155)"][r.number - 1]}
                >
                  <Circle r={12} fill={r.color} stroke="white" strokeWidth={2} />
                  <Label y={4} fontSize={12} fontWeight="bold" textAnchor="middle" fill="white">
                    {r.number}
                  </Label>
                </G>
              </G>
            ))}
            <Label x={197} y={24} textAnchor="middle" fontSize={13} fontWeight="bold" fill={c.ink}>
              Summit
            </Label>
            <Label x={155} y={264} textAnchor="middle" fontSize={13} fontWeight="bold" fill={c.ink}>
              Base
            </Label>
          </Svg>
        </View>
      )}
      <Card>
        {filtered.map((r) => (
          <View key={r.title} style={s.row}>
            <T size={14} bold tone={r.color}>
              {r.number}
            </T>
            <T bold style={{ flex: 1 }}>
              {r.title}
            </T>
            <T size={13}>{r.level}</T>
          </View>
        ))}
        {showLift && (
          <>
            <View style={s.divider} />
            <T bold tone={c.amber}>
              {areas[id].lift} · {lift}
            </T>
            <T size={13}>Practice lift notice · 07:30–09:00 IST</T>
          </>
        )}
      </Card>
    </>
  );
}
