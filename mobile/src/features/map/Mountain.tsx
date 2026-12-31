import type {Pin} from "./PackMap";
import { useEffect, useRef, useState } from "react";
import { AppState, Image, Pressable, StyleSheet, View } from "react-native";
import { Crosshair, LocateFixed, Minus, Plus, type LucideIcon } from "lucide-react-native";
import Svg, { Circle, G, Path, Rect, Text as Label } from "react-native-svg";
import grids from "../../data/terrain.json";
import type { ResortID } from "../../data/resorts";
import { c, T } from "../../ui/kit";
import {
  camera,
  distance,
  fit,
  frame,
  heightAt,
  home,
  inside,
  project,
  type Camera,
  type Point,
} from "./geometry";
import { colour, images, landmarks, layout, type Feature, type Layer } from "./layers";
import { position } from "./location";
import { useGestures } from "./useGestures";

function Tool({
  label,
  Icon,
  action,
  active = false,
}: {
  label: string;
  Icon: LucideIcon;
  action: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={action}
      style={({ pressed }) => ({
        width: 42,
        height: 42,
        borderRadius: 12,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: pressed ? c.orange : active ? c.green : c.white,
        borderWidth: 1,
        borderColor: "#D0DDD6",
      })}
    >
      <Icon size={20} color={active ? c.white : c.ink} />
    </Pressable>
  );
}

type Props = {
  friends: Pin[];
  id: ResortID;
  layer: Layer;
  names: boolean;
  features: Feature[];
  focus: number | null;
  select: (way: number) => void;
  manual?: Camera;
  setManual: (v: Camera | undefined) => void;
  full: boolean;
  snow?: { point: Point; text: string };
  clear: () => void;
};
export function Mountain({
  friends,
  id,
  layer,
  names,
  features,
  focus,
  select,
  full,
  snow,
  clear,
  manual,
  setManual,
}: Props) {
  const grid = grids[id];
  const [shape, setShape] = useState({ width: 320, height: 320 });
  const { width: w, height: h } = shape;

  const [probe, setProbe] = useState<Point>();
  const [user, setUser] = useState<{ point: Point; accuracy: number | null }>();
  const [status, setStatus] = useState("");
  const request = useRef(0);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function resetLocation() {
    request.current++;
    clearTimeout(timeout.current);
    setUser(undefined);
    setStatus("");
  }
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background") resetLocation();
    });
    return () => {
      request.current++;
      clearTimeout(timeout.current);
      sub.remove();
    };
  }, []);
  const selected = features.find((f) => f.way === focus);
  const view = camera(
    manual ??
      (selected
        ? fit(
            selected.points.map((p) => project(grid, p)),
            w,
            h,
          )
        : home),
    w,
    h,
  );
  const map = frame(view, w, h);
  const screen = (p: number[]) => map.screen(project(grid, p));
  const shapes = features.map((f) => ({ f, points: f.points.map(screen) }));
  function tap(point: Point) {
    let nearest = 14;
    let way: number | undefined;
    for (const shape of shapes) {
      for (let i = 1; i < shape.points.length; i++) {
        const d = distance(point, shape.points[i - 1], shape.points[i]);
        if (d < nearest) {
          nearest = d;
          way = shape.f.way;
        }
      }
    }
    if (way !== undefined) select(way);
    else setProbe(map.world(point));
  }
  const name = full ? "mountain-expanded" : "mountain-map";
  const events = useGestures(name, w, h, view, setManual, tap);
  async function locate() {
    if (user || status === "Locating…") {
      resetLocation();
      setManual(undefined);
      return;
    }
    const ticket = ++request.current;
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => {
      request.current++;
      setStatus("Could not get a fix. Try again.");
    }, 20000);
    setStatus("Locating…");
    try {
      const { longitude, latitude, accuracy } = await position();
      if (ticket !== request.current) return;
      clearTimeout(timeout.current);
      const point = project(grid, [longitude, latitude]);
      if (!inside(point)) {
        setStatus("Outside this resort map.");
        return;
      }
      setProbe(undefined);
      setUser({ point, accuracy });
      setManual({ u: point[0], v: point[1], zoom: Math.max(2, view.zoom) });
      setStatus("One-time fix" + (accuracy === null ? "" : " · ±" + Math.ceil(accuracy) + " m"));
      timeout.current = setTimeout(() => {
        resetLocation();
        setManual(undefined);
      }, 60000);
    } catch {
      if (ticket === request.current) {
        clearTimeout(timeout.current);
        setStatus("Location unavailable. Check permission.");
      }
    }
  }
  const badges = layout(
    [
      ...(snow ? [{ text: snow.text, point: screen(snow.point) }] : []),
      ...(names ? landmarks(id) : [])
        .filter((p) => !p.detail || view.zoom >= 1.35)
        .map((p) => ({ text: p.title, point: screen(p.point), peak: p.peak })),
    ],
    w,
    h,
  );
  const metres =
    [2000, 1000, 500, 250, 100, 50, 25].find((n) => (n * map.size) / grid.width < w * 0.27) ?? 10;
  const px = (metres * map.size) / grid.width;
  const zoom = (factor: number) => setManual(map.move([w / 2, h / 2], [w / 2, h / 2], factor));
  const point = user && map.screen(user.point);
  const pin = probe && map.screen(probe);
  return (
    <View style={{ flex: full ? 1 : undefined, gap: 6 }}>
      <View
        style={{
          flex: full ? 1 : undefined,
          aspectRatio: full ? undefined : 1,
          borderRadius: 18,
          overflow: "hidden",
          backgroundColor: c.pale,
        }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) setShape({ width, height });
        }}
      >
        <View
          nativeID={name}
          style={StyleSheet.absoluteFill}
          {...events}
          accessibilityRole="image"
          accessibilityLabel="Mountain map. Drag to pan, pinch to zoom or use arrows and plus or minus."
        >
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Image
              source={images[id][layer]}
              resizeMode="stretch"
              fadeDuration={0}
              style={{
                position: "absolute",
                left: map.left,
                top: map.top,
                width: map.size,
                height: map.size,
              }}
            />
            <View style={StyleSheet.absoluteFill}>
              <Svg width={w} height={h} accessible={false}>
                {shapes.map(({ f, points }) => {
                  const d = "M" + points.map((p) => p.join(",")).join("L") + (f.area ? "Z" : "");
                  const lift = f.kind !== "piste";
                  const stroke = lift ? 2.7 : 4.5;
                  return (
                    <G key={f.way} opacity={!focus || focus === f.way ? 1 : 0.32}>
                      <Path
                        d={d}
                        stroke="#fff"
                        strokeWidth={stroke + 2.6}
                        strokeLinejoin="round"
                        fill={f.area ? "#A7DBA2" : "none"}
                      />
                      <Path
                        d={d}
                        stroke={colour(f)}
                        strokeWidth={stroke}
                        strokeLinejoin="round"
                        strokeDasharray={lift ? "6 3" : undefined}
                        fill="none"
                      />
                      {[points[0], points[points.length - 1]].map(([x, y], i) => (
                        <Circle
                          key={i}
                          cx={x}
                          cy={y}
                          r={lift ? 4 : 3}
                          fill={colour(f)}
                          stroke="white"
                          strokeWidth={1.5}
                        />
                      ))}
                    </G>
                  );
                })}
                {badges.map(({ x, y, text, left, top, width, peak }) => (
                  <G key={text}>
                    <Path
                      d={"M" + x + " " + y + "L" + (left + width / 2) + " " + (top + 11)}
                      stroke={c.ink}
                      strokeWidth={1.2}
                    />
                    {peak && (
                      <Path
                        d={"M" + x + " " + (y - 6) + "l-6 10h12Z"}
                        fill={c.ink}
                        stroke="white"
                        strokeWidth={1.5}
                      />
                    )}
                    <Rect
                      x={left}
                      y={top}
                      width={width}
                      height={22}
                      rx={6}
                      fill={snow?.text === text ? "#124D80" : peak ? c.ink : "#FFFDF6"}
                    />
                    <Label
                      fontFamily="InterBold"
                      x={left + width / 2}
                      y={top + 15}
                      fontSize={11}
                      textAnchor="middle"
                      fill={peak || snow?.text === text ? "white" : c.ink}
                    >
                      {text}
                    </Label>
                  </G>
                ))}
                {friends.map((friend,index)=>{
                  const [x,y]=screen([friend.lon,friend.lat]);
                  return <G key={index}>
                    <Circle cx={x} cy={y} r={13} fill="#793896" stroke="white" strokeWidth={2}/>
                    <Label x={x} y={y+4} fontSize={12} fontFamily="InterBold" textAnchor="middle" fill="white">{index+1}</Label>
                  </G>;
                })}
                {pin && (
                  <Circle cx={pin[0]} cy={pin[1]} r={6} fill={c.orange} stroke={c.ink} strokeWidth={2} />
                )}
                {user && point && (
                  <G>
                    <Circle
                      cx={point[0]}
                      cy={point[1]}
                      r={((user.accuracy ?? 0) * map.size) / grid.width}
                      fill="#1165ef"
                      fillOpacity={0.16}
                      stroke="#1165ef"
                    />
                    <Circle cx={point[0]} cy={point[1]} r={7} fill="#1165ef" stroke="white" strokeWidth={3} />
                  </G>
                )}
                <Rect x={9} y={9} width={30} height={42} fill={c.white} rx={10} />
                <Path d="M24 14L17 31L24 27L31 31Z" fill={c.green} />
                <Label fontFamily="InterBold" x={24} y={44} fontSize={11} textAnchor="middle">
                  N
                </Label>
                <Rect x={9} y={h - 35} width={Math.max(px + 16, 70)} height={29} rx={7} fill="white" />
                <Label fontFamily="InterBold" x={17} y={h - 21} fontSize={10} fontWeight="bold">
                  {metres >= 1000 ? metres / 1000 + " km" : metres + " m"}
                </Label>
                <Path d={"M17 " + (h - 17) + "v4h" + px + "v-4"} fill="none" stroke={c.ink} strokeWidth={2} />
              </Svg>
            </View>
          </View>
        </View>
        <View style={{ position: "absolute", right: 7, top: 8, gap: 4 }}>
          <Tool label="Zoom in" Icon={Plus} action={() => zoom(1.5)} />
          <Tool label="Zoom out" Icon={Minus} action={() => zoom(1 / 1.5)} />
          <Tool
            label="Reset map"
            Icon={Crosshair}
            action={() => {
              resetLocation();
              setManual(undefined);
              setProbe(undefined);
              clear();
            }}
          />
          <Tool
            label={user ? "Hide location" : "My location"}
            Icon={LocateFixed}
            action={() => void locate()}
            active={!!user}
          />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: 7,
            right: 7,
            borderRadius: 6,
            backgroundColor: "#FFFEFA",
            padding: 4,
          }}
        >
          <T size={10}>© OpenStreetMap · Copernicus</T>
        </View>
      </View>
      <View accessibilityLiveRegion="polite">
        <T size={12} bold tone={c.green}>
          {status ||
            (probe
              ? "Pin · ≈ " + heightAt(grid, probe) + " m"
              : selected
                ? selected.title
                : "Tap terrain for elevation")}{" "}
          · {view.zoom.toFixed(1)}×
        </T>
      </View>
    </View>
  );
}
