import {PackMap,type Pin} from "./PackMap";
import { useState } from "react";
import { Modal, View, Pressable, ScrollView, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CableCar, Maximize2, MountainSnow, X } from "lucide-react-native";
import { altitude, cm, type Report } from "../../data/weather";
import data from "../../data/osm.json";
import grids from "../../data/terrain.json";
import { resorts, satelliteURL, type ResortID } from "../../data/resorts";
import { Button, Card, T, c, s } from "../../ui/kit";
import { External } from "../../ui/External";
import { Mountain } from "./Mountain";
import { colour, typeLabel, type Feature, type Layer } from "./layers";
import { heightAt, project, type Point, type Camera } from "./geometry";

export function AreaMap({ id, report, upper, connected }: { connected:boolean; id: ResortID; report?: Report; upper: boolean }) {
  const [pins,setPins]=useState<Pin[]>([]);
  const [hours, setHours] = useState(24);
  const area = resorts[id];
  const [filter, setFilter] = useState("All");
  const [names, setNames] = useState(true);
  const [focus, setFocus] = useState<number | null>(null);
  const [show, setShow] = useState(true);
  const [manual, setManual] = useState<Camera>();
  const [full, setFull] = useState(false);
  const [layer, setLayer] = useState<Layer>("Terrain");
  const [snow, setSnow] = useState(false);
  const { width, height } = useWindowDimensions();
  const wide = width > height;
  const all: Feature[] = data.areas[id];
  const filtered = all.filter((f) => filter === "All" || typeLabel(f) === filter);
  const selected = filtered.find((f) => f.way === focus);
  const visible = selected ? [selected] : filtered;
  const grid = grids[id];
  const when = grid.scene.split("_")[2];
  const capture = [when.slice(0, 4), when.slice(4, 6), when.slice(6)].join("-");
  function select(way: number) {
    setShow(true);
    setManual(undefined);
    setFocus(focus === way ? null : way);
  }
  function reset() {
    setManual(undefined);
    setFocus(null);
    setFilter("All");
  }
  const types = ["All", ...new Set(all.map(typeLabel))];
  const filters = (
    <View style={s.wrap}>
      {types.map((k) => (
        <Button
          key={k}
          label={k}
          kind={filter === k ? "solid" : "plain"}
          selected={filter === k}
          onPress={() => {
            setFilter(k);
            setFocus(null);
            setManual(undefined);
          }}
        />
      ))}
    </View>
  );
  const layers = (
    <View style={s.wrap}>
      {(["Terrain", "Satellite"] as const).map((k) => (
        <Button
          key={k}
          label={k}
          kind={layer === k ? "solid" : "plain"}
          selected={layer === k}
          onPress={() => {
            setLayer(k);
            setShow(true);
          }}
        />
      ))}
      {!full && (
        <Button
          label="Expand"
          icon={Maximize2}
          kind="plain"
          onPress={() => {
            setShow(true);
            setFull(true);
          }}
        />
      )}
    </View>
  );
  const depth = report?.accumulation.find((w) => w.hours === hours)?.snow;
  const point: Point = upper ? [area.upper.lon, area.upper.lat] : [area.lon, area.lat];
  const info =
    layer === "Satellite"
      ? "Sentinel-2 · " + capture + " · Historical imagery"
      : "Shaded relief · 100 m contours · Heights approximate";
  const plot = (
    <Mountain
      friends={connected?pins:[]}
      key={String(focus) + filter}
      manual={manual}
      setManual={setManual}
      id={id}
      names={names}
      layer={layer}
      features={filtered}
      focus={focus}
      full={full}
      snow={snow && depth != null ? { point, text: cm(depth) + " / " + hours + " h" } : undefined}
      select={select}
      clear={reset}
    />
  );
  const legend = (
    <View style={s.wrap}>
      {types.slice(1).map((k) => (
        <T size={13} key={k} bold tone={colour(all.find((f) => typeLabel(f) === k)!)}>
          {k === "Lift" ? "┄ Lift" : k === "Easy" ? "━ Easy" : "▰ Novice"}
        </T>
      ))}
      {show && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setNames((value) => !value)}
          style={{ minHeight: 44, justifyContent: "center", marginLeft: "auto", paddingHorizontal: 3 }}
        >
          <T bold size={13} tone={c.green} style={{ textDecorationLine: "underline" }}>
            {names ? "Hide labels" : "Show labels"}
          </T>
        </Pressable>
      )}
    </View>
  );
  const weather = report && (
    <Card style={{ padding: 12, gap: 8 }}>
      <View style={s.spread}>
        <View style={{ flex: 1 }}>
          <T bold>New snow · Next {hours} h</T>
          <T size={12} tone={c.muted}>
            {upper ? "Upper lift" : "Resort"} · {altitude(report.elevation)} · From {report.asOf} IST
          </T>
        </View>
        <T bold size={20} tone="#145A92">
          {cm(depth ?? null)}
        </T>
      </View>
      <View style={s.wrap}>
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
      <Button
        kind="plain"
        label={snow ? "Hide snow estimate" : "Show snow estimate"}
        disabled={depth == null}
        onPress={() => setSnow(!snow)}
      />
      <T size={12} tone={c.muted}>
        Open-Meteo estimate for one point. Change altitude in Forecast.
      </T>
    </Card>
  );
  const details = (
    <>
      {selected && (
        <Button
          label="Show all"
          onPress={() => {
            setFocus(null);
            setManual(undefined);
          }}
        />
      )}
      <Card>
        <T size={13} tone={c.muted}>
          Tap a line or select a feature to zoom. Heights come from the terrain model.
        </T>
        {visible.map((f) => {
          const Icon = f.kind === "piste" ? MountainSnow : CableCar;
          const heights = f.points.map((p) => heightAt(grid, project(grid, p))!);
          const lo = Math.min(...heights),
            hi = Math.max(...heights);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Fit this feature to the map"
              key={f.way}
              style={[s.row, { minHeight: 50 }]}
              onPress={() => select(f.way)}
            >
              <Icon color={colour(f)} size={20} />
              <View style={{ flex: 1 }}>
                <T bold>{f.title}</T>
                <T size={12} tone={c.muted}>
                  ≈ {lo === hi ? altitude(lo) : lo.toLocaleString("en-GB") + "–" + altitude(hi)}
                </T>
              </View>
              <T size={13} tone={colour(f)} bold>
                {typeLabel(f)}
              </T>
            </Pressable>
          );
        })}
        {focus !== null && (
          <External label="View original map record" url={"https://www.openstreetmap.org/way/" + focus} />
        )}
      </Card>
    </>
  );
  const caution = (
    <T tone={c.muted} size={13}>
      Partial coverage · Community grades. Opening and grooming unconfirmed. Never use for navigation.
    </T>
  );
  return (
    <>
      <View style={s.spread}>
        <T heading size={25}>
          {area.name}
        </T>
        <T tone={c.green} bold size={12}>
          Resort map
        </T>
      </View>
      {caution}
      {!all.some((f) => f.kind === "piste") && (
        <T bold tone={c.amber}>
          Ropeway only. No reviewed piste geometry available.
        </T>
      )}
      {layers}
      {!full && show && plot}
      {show && (
        <T size={12} tone={c.muted}>
          {info}
        </T>
      )}
      {legend}
      {filters}
      <T size={13} tone={c.muted}>
        Drag or pinch to explore. My location shows one private fix on your device for a minute.
      </T>
      {connected&&<PackMap area={id} setPins={setPins}/>}
      {weather || (
        <T size={13} tone={c.muted}>
          Load weather in Forecast to add a snow estimate here.
        </T>
      )}
      {details}
      <View style={s.wrap}>
        <Button label={show ? "List only" : "Show map"} kind="plain" onPress={() => setShow(!show)} />
        <External label="Google Maps" url={satelliteURL(id)} />
      </View>
      <External label={area.sourceName} url={area.source} />
      <T size={12} tone={c.muted}>
        Selected ways · {data.snapshot.slice(0, 10)} UTC. Google Maps opens externally. Contains modified
        Copernicus Sentinel data 2024. Relief produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and
        © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA;
        all rights reserved.
      </T>
      <External label="© OpenStreetMap contributors · ODbL" url={data.license} />
      <External label="Copernicus elevation data" url="https://registry.opendata.aws/copernicus-dem/" />
      {full && (
        <Modal
          visible
          animationType="none"
          supportedOrientations={["portrait", "landscape"]}
          onRequestClose={() => setFull(false)}
        >
          <SafeAreaView
            style={{
              flex: 1,
              backgroundColor: c.paper,
              padding: 8,
              gap: 8,
              flexDirection: wide ? "row" : "column",
            }}
          >
            <View style={wide ? { flex: 1, minWidth: 0 } : { flex: 1, maxHeight: width * 1.38 }}>{plot}</View>
            <ScrollView
              style={
                wide
                  ? { flexGrow: 0, flexShrink: 0, width: Math.max(220, width - height * 1.4 - 24) }
                  : { flexGrow: 0, flexShrink: 0, maxHeight: height * 0.35 }
              }
              contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
            >
              <View style={s.spread}>
                <T heading size={18} style={{ flexShrink: 1 }}>
                  {area.name}
                </T>
                <Button icon={X} label="Exit map" onPress={() => setFull(false)} />
              </View>
              {layers}
              <T size={12}>{info}</T>
              {filters}
              {legend}
              {caution}
              {weather}
              {details}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}
