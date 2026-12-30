import { useState } from "react";
import { View, Pressable } from "react-native";
import Svg, { G, Circle, Path, Text as Label } from "react-native-svg";
import { CableCar, MountainSnow } from "lucide-react-native";
import { altitude, cm, type Report } from "../../data/weather";
import data from "../../data/osm.json";
import { resorts, satelliteURL, type ResortID } from "../../data/resorts";
import { Button, Card, T, c, s } from "../../ui/kit";
import { External } from "../../ui/External";

type Feature = (typeof data.areas)[ResortID][number];
function colour(f: Feature) {
  return f.kind !== "piste" ? "#7C3C13" : f.grade === "novice" ? "#087045" : "#145AAF";
}
const typeLabel = (f: Feature) => (f.kind === "piste" ? (f.grade === "novice" ? "Novice" : "Easy") : "Lift");

// Separate nearby markers while keeping each leader anchored to its mapped feature.
function placeLabels(features: Feature[], project: (p: number[]) => number[]) {
  const placed: { x: number; y: number; anchorX: number; anchorY: number }[] = [];
  for (const feature of features) {
    const [anchorX, anchorY] = project(feature.points[Math.floor(feature.points.length / 2)]);
    let x = anchorX,
      y = anchorY;
    search: for (let radius = 0; radius <= 120; radius += 24) {
      for (let step = 0; step < 16; step++) {
        const px = anchorX + radius * Math.cos((step * Math.PI) / 8);
        const py = anchorY + radius * Math.sin((step * Math.PI) / 8);
        if (
          px >= 13 &&
          px <= 307 &&
          py >= 14 &&
          py <= 235 &&
          placed.every((p) => Math.hypot(p.x - px, p.y - py) >= 23)
        ) {
          x = px;
          y = py;
          break search;
        }
      }
    }
    placed.push({ x, y, anchorX, anchorY });
  }
  return placed;
}

// Local equirectangular projection, north up. Preserve relative distances and fit the selected shapes.
function Plot({
  features,
  numbers,
  select,
}: {
  features: Feature[];
  numbers: number[];
  select: (way: number) => void;
}) {
  const points = features.flatMap((f) => f.points);
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2,
    cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const cos = Math.cos((cy * Math.PI) / 180);
  const scale = Math.min(
    270 / ((Math.max(...xs) - Math.min(...xs)) * cos),
    206 / (Math.max(...ys) - Math.min(...ys)),
  );
  const project = ([x, y]: number[]) => [160 + (x - cx) * cos * scale, 126 - (y - cy) * scale];
  const markers = placeLabels(features, project);
  const metres = [1000, 500, 200, 100, 50, 20, 10].find((n) => (n * scale) / 111320 <= 80) ?? 5;
  return (
    <View
      style={{ backgroundColor: "#E6EFE9", borderRadius: 18, overflow: "hidden", aspectRatio: 320 / 270 }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 320 270" accessible={false}>
        {Array.from({ length: 9 }, (_, i) => (
          <Path key={i} d={"M" + i * 40 + " 0v270 M0 " + i * 40 + "h320"} stroke="#D4E2D9" />
        ))}
        <Path d="M20 15L14 31L20 28L26 31Z" fill={c.ink} />
        <Label x={20} y={45} fontSize={11} textAnchor="middle">
          N
        </Label>
        {features.map((f) => {
          const path = "M" + f.points.map((p) => project(p).join(",")).join(" L") + (f.area ? " Z" : "");
          const lift = f.kind !== "piste";
          return (
            <G key={f.way}>
              <Path d={path} stroke="white" strokeWidth={lift ? 4 : 7} fill="none" />
              <Path
                d={path}
                stroke={colour(f)}
                strokeWidth={lift ? 2 : 4}
                strokeDasharray={lift ? "5 3" : undefined}
                fill={f.area ? "#98D6AE" : "none"}
              />
            </G>
          );
        })}
        {markers.map(({ x, y, anchorX, anchorY }, i) => (
          <Path
            key={i}
            d={"M" + anchorX + " " + anchorY + "L" + x + " " + y}
            stroke={c.ink}
            strokeWidth={1.5}
          />
        ))}
        {features.map((f, i) => {
          const { x, y } = markers[i];
          return (
            <G onPress={() => select(f.way)} key={f.way} transform={"translate(" + x + " " + y + ")"}>
              <Circle r={10} stroke="#fff" strokeWidth={2} fill={colour(f)} />
              <Label y={4} fontSize={11} textAnchor="middle" fontWeight="bold" fill="white">
                {numbers[i]}
              </Label>
            </G>
          );
        })}
        <Path stroke={c.ink} strokeWidth={2} d={"M16 246v4h" + (metres * scale) / 111320 + "v-4"} />
        <Label x={16} y={264} fontSize={11}>
          {metres + " m"}
        </Label>
        <Label x={308} y={264} textAnchor="end" fontSize={10} fill={c.ink}>
          © OpenStreetMap contributors
        </Label>
      </Svg>
    </View>
  );
}

export function AreaMap({ id, report, upper }: { id: ResortID; report?: Report; upper: boolean }) {
  const [hours, setHours] = useState(24);
  const area = resorts[id];
  const [filter, setFilter] = useState("All");
  const [focus, setFocus] = useState<number | null>(null);
  const [show, setShow] = useState(true);
  const all: Feature[] = data.areas[id];
  const filtered = all.filter((f) => filter === "All" || typeLabel(f) === filter);
  const visible = focus === null ? filtered : filtered.filter((f) => f.way === focus);
  const numbers = visible.map((f) => all.indexOf(f) + 1);
  function select(way: number) {
    setShow(true);
    setFocus(focus === way ? null : way);
  }
  return (
    <>
      <T heading size={26}>
        {area.name}
      </T>
      <T tone={c.muted} size={14}>
        Community map · Partial coverage. Grades are map tags. Opening and grooming are unconfirmed. Never use
        for navigation.
      </T>
      {!all.some((f) => f.kind === "piste") && (
        <T bold tone={c.amber}>
          Ropeway only. No reviewed piste geometry available.
        </T>
      )}
      <View style={s.wrap}>
        {["All", ...new Set(all.map(typeLabel))].map((k) => (
          <Button
            key={k}
            label={k}
            selected={k === filter}
            kind={k === filter ? "solid" : "plain"}
            onPress={() => {
              setFilter(k);
              setFocus(null);
            }}
          />
        ))}
      </View>
      {report && (
        <Card style={{ padding: 12, gap: 8 }}>
          <View style={s.spread}>
            <View style={{ flex: 1 }}>
              <T bold>New snow · Next {hours} h</T>
              <T size={12} tone={c.muted}>
                {upper ? "Upper lift" : "Resort"} · {altitude(report.elevation)} · From {report.asOf} IST
              </T>
            </View>
            <T bold size={20} tone="#145A92">
              {cm(report.accumulation.find((w) => w.hours === hours)?.snow ?? null)}
            </T>
          </View>
          <View style={[s.wrap, { gap: 4 }]}>
            {report.accumulation.map((w) => (
              <Button
                key={w.hours}
                label={w.hours + " h"}
                selected={hours === w.hours}
                kind={hours === w.hours ? "solid" : "plain"}
                onPress={() => setHours(w.hours)}
              />
            ))}
          </View>
          <T size={12} tone={c.muted}>
            Open-Meteo estimate for one point. Change altitude in Forecast.
          </T>
        </Card>
      )}
      {show && <Plot features={visible} numbers={numbers} select={select} />}
      <View style={s.wrap}>
        <Button label={show ? "List only" : "Show map"} kind="plain" onPress={() => setShow(!show)} />
        {focus !== null && <Button label="Show all" onPress={() => setFocus(null)} />}
        <External label="Satellite view" url={satelliteURL(id)} />
      </View>
      <Card>
        <T size={13} tone={c.muted}>
          Select a feature to fit the map to it. Lift lines are dashed.
        </T>
        {visible.map((f, i) => {
          const Icon = f.kind === "piste" ? MountainSnow : CableCar;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Fit this feature to the map"
              key={f.way}
              style={[s.row, { minHeight: 46 }]}
              onPress={() => select(f.way)}
            >
              <T tone={colour(f)} bold>
                {numbers[i]}
              </T>
              <Icon color={colour(f)} size={18} />
              <T style={{ flex: 1 }} bold>
                {f.title}
              </T>
              <T size={13}>{typeLabel(f)}</T>
            </Pressable>
          );
        })}
        {focus !== null && (
          <External label="View original map record" url={"https://www.openstreetmap.org/way/" + focus} />
        )}
      </Card>
      <External label={area.sourceName} url={area.source} />
      <T size={13} tone={c.muted}>
        Selected ways · {data.snapshot.slice(0, 10)} UTC. Satellite opens Google Maps. No map tiles or GPS are
        requested in the app.
      </T>
      <External label="© OpenStreetMap contributors · ODbL" url={data.license} />
    </>
  );
}
