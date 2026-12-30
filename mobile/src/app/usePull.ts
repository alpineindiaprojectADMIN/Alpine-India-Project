import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

// Web ScrollView scrolls inside the document. Capture a deliberate downward drag only at its top.
export function usePull(enabled: boolean, refresh: () => void) {
  const action = useRef(refresh);
  action.current = refresh;
  const [hint, setHint] = useState("");
  useEffect(() => {
    if (Platform.OS !== "web" || !enabled) return;
    const view = document.getElementById("forecast-scroll");
    if (!view) return;
    let start: Touch | undefined;
    let distance = 0;
    const reset = () => { start = undefined; distance = 0; setHint(""); };
    const begin = (e: TouchEvent) => {
      reset();
      if (view.scrollTop <= 0 && e.touches.length === 1) start = e.touches[0];
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      const touch = e.touches[0];
      if (e.touches.length !== 1 || view.scrollTop > 0 || !e.cancelable) return reset();
      const dy = touch.clientY - start.clientY;
      if (dy < 0 || Math.abs(touch.clientX - start.clientX) > Math.max(10,dy)) return reset();
      e.preventDefault();
      distance = dy;
      setHint(dy >= 72 ? "Release to refresh" : "Pull down to refresh");
    };
    const end = () => {
      if (distance >= 72) action.current();
      reset();
    };
    view.style.overscrollBehaviorY = "contain";
    view.addEventListener("touchstart", begin, { passive: true });
    view.addEventListener("touchmove", move, { passive: false });
    view.addEventListener("touchend", end);
    view.addEventListener("touchcancel", reset);
    return () => {
      reset();
      view.removeEventListener("touchstart", begin);
      view.removeEventListener("touchmove", move);
      view.removeEventListener("touchend", end);
      view.removeEventListener("touchcancel", reset);
    };
  }, [enabled]);
  return hint;
}
