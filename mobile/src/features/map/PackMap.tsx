import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { Users } from "lucide-react-native";
import { gpsRequest, type Fix } from "../../data/account";
import { resorts, type ResortID } from "../../data/resorts";
import grids from "../../data/terrain.json";
import { inside, project } from "./geometry";
import { Button, Card, T, c, s } from "../../ui/kit";

export type Pin = Fix & {
  nickname: string;
  expires: number;
  once_only: number;
};
type List = {
  choices: { key: string; label: string; granted: boolean }[];
  pins: Pin[];
  mine: null | { area: ResortID; until_ms: number; once_only: number };
  now: number;
};
const durations = [
  ["once", "Once · 15 min"],
  ["15", "15 min"],
  ["60", "1 hour"],
  ["day", "Until 6 pm IST"],
];
const clock = (n: number) =>
  new Date(n + 19800000).toISOString().slice(11, 16) + " IST";
const stop = () => gpsRequest({ op: "gps-stop" });
async function sample(area: ResortID): Promise<Fix> {
  const { coords, timestamp } = await new Promise<GeolocationPosition>(
    (resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 12000,
      }),
  );
  const { latitude: lat, longitude: lon, accuracy } = coords;
  if (
    !inside(project(grids[area], [lon, lat])) ||
    !Number.isFinite(accuracy) ||
    accuracy > 200 ||
    accuracy <= 0 ||
    Math.abs(Date.now() - timestamp) > 30000
  )
    throw Error("coverage");
  return { area, lat, lon, accuracy, measured: Math.round(timestamp) };
}

export function PackMap({
  area,
  setPins,
}: {
  area: ResortID;
  setPins: (pins: Pin[]) => void;
}) {
  const [open, show] = useState(false);
  const [list, set] = useState<List>();
  const [selected, choose] = useState<string[]>([]);
  const [duration, select] = useState("once");
  const [review, confirm] = useState(false);
  const [busy, wait] = useState(false);
  const [error, message] = useState("");
  const sending = useRef(false);
  const generation = useRef(0);
  const live = useRef<{ ticket: string; until: number } | null>(null);
  const sequence = useRef(0);
  async function refresh() {
    const index = ++sequence.current;
    try {
      const requested = Date.now();
      const next = await gpsRequest<List>({ op: "gps-list" });
      if (index !== sequence.current || document.hidden) return;
      // Start the server's remaining lifetime at request time. A slow
      // connection or a slow device clock must never prolong a shared pin.
      next.pins = next.pins
        .map((p) => ({
          ...p,
          expires: requested + (p.expires - next.now),
        }))
        .filter((p) => p.expires > Date.now());
      set(next);
      setPins(
        next.pins.filter((p) => p.area === area && p.expires > Date.now()),
      );
      if (!next.mine) live.current = null;
      choose((prev) =>
        prev.filter((k) => next.choices.some((c) => c.key === k)),
      );
    } catch {
      if (index !== sequence.current) return;
      setPins([]);
      set(undefined);
      message("Unable to check the latest positions. Reconnect and refresh.");
    }
  }
  function pause() {
    generation.current++;
    sequence.current++;
    if (live.current) {
      live.current = null;
      void stop().catch(() => {});
    }
    setPins([]);
    set(undefined);
    choose([]);
    confirm(false);
    show(false);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", pause);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", pause);
      pause();
    };
  }, [area]);
  useEffect(() => {
    if (!open) return;
    const poll = setInterval(() => {
      if (!document.hidden && !sending.current) void refresh();
    }, 60000);
    return () => clearInterval(poll);
  }, [open]);
  useEffect(() => {
    if (!list) return;
    const until = Math.min(
      ...list.pins.map((p) => p.expires),
      list.mine?.until_ms ?? Infinity,
    );
    if (!Number.isFinite(until)) return;
    const timer = setTimeout(
      () => {
        setPins([]);
        set(undefined);
        void refresh();
      },
      Math.max(1000, until - Date.now() + 10),
    );
    return () => clearTimeout(timer);
  }, [list]);
  const updating = !!live.current;
  useEffect(() => {
    if (!updating) return;
    const interval = setInterval(async () => {
      const current = live.current;
      if (
        !current ||
        sending.current ||
        document.hidden ||
        current.until <= Date.now()
      )
        return;
      try {
        const fix = await sample(area);
        if (current !== live.current || document.hidden) return;
        await gpsRequest({ op: "gps-update", ticket: current.ticket, ...fix });
      } catch {
        if (current === live.current) {
          live.current = null;
          message(
            "Updates stopped. Any last live point expires within two minutes.",
          );
          await refresh();
        }
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [updating, area]);
  async function start() {
    const current = generation.current;
    sending.current = true;
    wait(true);
    message("");
    try {
      const fix = await sample(area);
      if (current !== generation.current || document.hidden) return;
      const result = await gpsRequest<{ ticket: string; until: number }>({
        op: "gps-start",
        ...fix,
        targets: selected,
        duration,
        consent: true,
      });
      if (current !== generation.current || document.hidden) {
        await stop();
        return;
      }
      if (duration !== "once") live.current = result;
      choose([]);
      confirm(false);
      await refresh();
    } catch (e) {
      message(
        (e as Error).message === "coverage"
          ? "Choose the map you are on. A recent fix within 200 m accuracy is required."
          : "Sharing unconfirmed. Check permission, connection, recipients and pilot capacity. Refresh before retrying.",
      );
      confirm(false);
      await refresh();
    } finally {
      sending.current = false;
      wait(false);
    }
  }
  async function end() {
    live.current = null;
    generation.current++;
    sequence.current++;
    wait(true);
    message("");
    try {
      await stop();
      await refresh();
    } catch {
      message(
        "Stop unconfirmed. Reconnect and retry. Live points expire within two minutes, one-time points within 15 minutes.",
      );
    } finally {
      wait(false);
    }
  }
  const targets = list?.choices.filter((c) => selected.includes(c.key)) ?? [];
  const pins =
    list?.pins.filter((p) => p.area === area && p.expires > Date.now()) ?? [];
  return (
    <Card>
      <Button
        icon={Users}
        kind="plain"
        label={open ? "Close Snowpack map" : "Snowpack map"}
        disabled={busy}
        onPress={() => {
          if (open) {
            pause();
            return;
          }
          show(true);
          message("");
          void refresh();
        }}
      />
      {open && (
        <>
          <T bold>Snowpack · {resorts[area].name}</T>
          <T size={13}>
            Only selected people can see a point. Markers can be delayed. Never
            rely on them for rescue or navigation.
          </T>
          {pins.map((p, i) => (
            <T key={i} size={14}>
              {i + 1} · {p.nickname} · {p.once_only ? "Snapshot" : "Last fix"}{" "}
              {clock(p.measured)} · ±{p.accuracy} m
            </T>
          ))}
          {list && !pins.length && (
            <T size={13}>No current points shared with you here.</T>
          )}
          <Button
            label="Refresh positions"
            kind="plain"
            disabled={busy}
            onPress={() => {
              message("");
              void refresh();
            }}
          />
          {error !== "" && <T tone={c.red}>{error}</T>}
          {(list?.mine || updating || !!error) && (
            <>
              {list?.mine && (
                <T bold>
                  {list.mine.once_only
                    ? "One-time point"
                    : updating
                      ? "Sharing while Map is visible"
                      : "Recent point"}{" "}
                  · {resorts[list.mine.area].name} · Ends by{" "}
                  {clock(list.mine.until_ms)}
                </T>
              )}
              {list?.mine && (
                <T size={14}>
                  Recipients ·{" "}
                  {list.choices
                    .filter((c) => c.granted)
                    .map((c) => c.label)
                    .join(", ") || "None"}
                </T>
              )}
              <Button
                label="Stop GPS sharing"
                kind="danger"
                disabled={busy}
                onPress={() => void end()}
              />
            </>
          )}
          {list && !list.mine && !updating && (
            <>
              <T heading size={18}>
                Share my position
              </T>
              <T size={13}>
                Up to 19 people. Select each rider once. GPS is off by default.
                Choose individual friends or pack members. Confirm their
                identity first. New members never inherit access.
              </T>
              {!list.choices.length && (
                <T size={14}>
                  Open Snowpack in Profile to add a friend or join a pack.
                </T>
              )}
              {!review &&
                list.choices.map(({ key, label }) => (
                  <Button
                    key={key}
                    label={label}
                    selected={selected.includes(key)}
                    kind={selected.includes(key) ? "solid" : "plain"}
                    onPress={() =>
                      choose((prev) =>
                        prev.includes(key)
                          ? prev.filter((k) => k !== key)
                          : [...prev, key],
                      )
                    }
                  />
                ))}
              {targets.length > 0 && !review && (
                <>
                  <View style={s.wrap}>
                    {durations.map(([k, v]) => (
                      <Button
                        key={k}
                        label={v}
                        selected={duration === k}
                        kind={duration === k ? "solid" : "plain"}
                        onPress={() => select(k)}
                      />
                    ))}
                  </View>
                  <Button
                    label="Review sharing"
                    disabled={selected.length > 19}
                    onPress={() => confirm(true)}
                  />
                </>
              )}
              {review && (
                <>
                  <T bold>
                    {targets.map((t) => t.label).join(", ")} ·{" "}
                    {durations.find((d) => d[0] === duration)?.[1]}
                  </T>
                  <T size={14}>
                    Send my precise GPS point, accuracy and time to AIP on
                    Cloudflare for these recipients. They can copy it. Only the
                    latest point is kept in the active database. Recovery copies
                    may remain.
                  </T>
                  <T size={14}>
                    {duration === "once"
                      ? "One fix stays visible for 15 minutes, even if you leave Map."
                      : "Update about once a minute while this map is open. Hiding or leaving Map stops updates. Last point expires within two minutes."}
                  </T>
                  <Button
                    label="Confirm GPS sharing"
                    disabled={busy || !targets.length || targets.length > 19}
                    onPress={() => void start()}
                  />
                  <Button
                    kind="plain"
                    label="Cancel"
                    disabled={busy}
                    onPress={() => confirm(false)}
                  />
                </>
              )}
            </>
          )}
        </>
      )}
    </Card>
  );
}
