import { useEffect, useRef } from "react";
import { Platform, type GestureResponderEvent } from "react-native";
import { frame, type Camera, type Point } from "./geometry";

function gesture(points: Point[]) {
  const [a, b] = points;
  const centre: Point = b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a;
  return { centre, gap: b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0 };
}

export function useGestures(
  name: string,
  w: number,
  h: number,
  current: Camera,
  change: (value: Camera) => void,
  tap: (p: Point) => void,
) {
  const start = useRef<{ centre: Point; gap: number; camera: Camera; drag: boolean } | null>(null);
  const latest = useRef(current);
  latest.current = current;
  const callbacks = {
    begin(points: Point[]) {
      if (!points.length) return;
      start.current = {
        ...gesture(points),
        camera: latest.current,
        drag: points.length > 1 || !!start.current?.drag,
      };
    },
    move(points: Point[]) {
      const prev = start.current;
      if (!prev || !points.length) return;
      const { centre, gap } = gesture(points);
      if (!!gap !== !!prev.gap) return callbacks.begin(points);
      if (!prev.drag && Math.hypot(centre[0] - prev.centre[0], centre[1] - prev.centre[1]) < 5) return;
      prev.drag = true;
      const next = frame(prev.camera, w, h).move(prev.centre, centre, prev.gap ? gap / prev.gap : 1);
      latest.current = next;
      change(next);
    },
    end() {
      if (start.current && !start.current.drag) tap(start.current.centre);
      start.current = null;
    },
    zoom(p: Point, factor: number) {
      change(frame(current, w, h).move(p, p, factor));
    },
    pan(delta: Point) {
      change(frame(current, w, h).move([0, 0], delta, 1));
    },
  };
  const f = useRef(callbacks);
  f.current = callbacks;
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const el = document.getElementById(name);
    if (!el) return;
    el.style.touchAction = "none";
    el.style.cursor = "grab";
    el.tabIndex = 0;
    const pointers = new Map<number, Point>();
    const point = (e: MouseEvent): Point => {
      const rect = el.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || pointers.size >= 2) return;
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, point(e));
      f.current.begin([...pointers.values()]);
    };
    const move = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, point(e));
      f.current.move([...pointers.values()]);
    };
    const up = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId)) return;
      if (pointers.size) f.current.begin([...pointers.values()]);
      else f.current.end();
    };
    const cancel = () => {
      pointers.clear();
      start.current = null;
    };
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      f.current.zoom(point(e), Math.exp(-e.deltaY * 0.01));
    };
    const key = (e: KeyboardEvent) => {
      const arrow: Record<string, Point> = {
        ArrowLeft: [45, 0],
        ArrowRight: [-45, 0],
        ArrowUp: [0, 45],
        ArrowDown: [0, -45],
      };
      if (e.key in arrow) f.current.pan(arrow[e.key]);
      else if (["+", "=", "-"].includes(e.key))
        f.current.zoom([el.clientWidth / 2, el.clientHeight / 2], e.key === "-" ? 1 / 1.5 : 1.5);
      else return;
      e.preventDefault();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("keydown", key);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      cancel();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", cancel);
      el.removeEventListener("keydown", key);
      el.removeEventListener("wheel", wheel);
    };
  }, [name]);

  const points = (e: GestureResponderEvent): Point[] =>
    e.nativeEvent.touches.map((t) => [t.locationX, t.locationY]);
  return Platform.OS === "web"
    ? {}
    : {
        onStartShouldSetResponder: () => true,
        onResponderGrant: (e: GestureResponderEvent) => callbacks.begin(points(e)),
        onResponderMove: (e: GestureResponderEvent) => callbacks.move(points(e)),
        onResponderRelease: callbacks.end,
        onResponderTerminationRequest: () => false,
        onResponderTerminate: () => {
          start.current = null;
        },
      };
}
