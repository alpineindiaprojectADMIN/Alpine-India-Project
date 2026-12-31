import { useEffect, useState } from "react";
import { View } from "react-native";
import { ShieldAlert } from "lucide-react-native";
import { endpoint } from "../../data/account";
import { resorts, type ResortID } from "../../data/resorts";
import { Button, Card, T, c, s } from "../../ui/kit";
import { External } from "../../ui/External";
import { Disclosure } from "../../ui/Disclosure";

const districts = { gulmarg: "Baramulla", auli: "Chamoli", solang: "Kullu" };
const official = "https://sachet.ndma.gov.in/";
type Notice = {
  id: string;
  event: string;
  headline: string;
  sender: string;
  sent: number;
  from: number;
  expires: number;
  resorts: ResortID[];
};
type Feed = { checked: number | null; partial: boolean; notices: Notice[] };
const time = (ms: number) =>
  new Date(ms + 19800000).toISOString().slice(0, 16).replace("T", " ") + " IST";
function Bulletin({
  id,
  now,
  offline,
}: {
  id: ResortID;
  now: number;
  offline: boolean;
}) {
  const [data, set] = useState<Feed>();
  const [retry, load] = useState(0);
  const [busy, wait] = useState(false);
  useEffect(() => {
    if (offline) {
      set(undefined);
      return;
    }
    const abort = new AbortController();
    let live = true;
    wait(true);
    const timer = setTimeout(() => abort.abort(), 12000);
    fetch(endpoint + "/advisories", {
      signal: abort.signal,
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      redirect: "error",
    })
      .then(async (res) => {
        if (!res.ok) throw Error();
        const body: Feed = await res.json();
        if (
          !Array.isArray(body.notices) ||
          body.notices.some(
            (n) =>
              !/^\d{12,22}$/.test(n.id) ||
              !Array.isArray(n.resorts) ||
              ![n.headline, n.event, n.sender].every(
                (s) => typeof s === "string",
              ) ||
              ![n.from, n.sent, n.expires].every(Number.isFinite),
          )
        )
          throw Error();
        if (live) set(body);
      })
      .catch(() => {
        if (live) set(undefined);
      })
      .finally(() => {
        clearTimeout(timer);
        if (live) wait(false);
      });
    return () => {
      live = false;
      clearTimeout(timer);
      abort.abort();
    };
  }, [retry, offline]);
  const current =
    !offline &&
    data?.checked &&
    now - data.checked < 1200000 &&
    data.checked <= Date.now() + 60000;
  const items = current
    ? data.notices.filter(
        (n) =>
          n.resorts.includes(id) &&
          n.from <= now &&
          n.sent <= now &&
          n.expires > now,
      )
    : [];
  return (
    <>
      <T bold>
        {districts[id]} district · {resorts[id].name}
      </T>
      <T size={13} tone={c.muted}>
        District notices may cover only certain elevations or areas. Check the
        original bulletin and local instructions. Missing information never
        means safe.
      </T>
      {busy ? (
        <T>Checking advisories…</T>
      ) : !current ? (
        <T bold tone={c.amber}>
          {offline ? "Offline. " : ""}Current feed unavailable.
        </T>
      ) : (
        <T size={13}>
          NDMA Sachet · Checked {time(data.checked!)}
          {data.partial ? " · Partial feed" : ""}
        </T>
      )}
      {!busy && !items.some((n) => /avalanche/i.test(n.event)) && (
        <T bold tone={c.amber}>
          No verified current avalanche bulletin available here.
        </T>
      )}
      {items.map((n) => (
        <View key={n.id} style={{ gap: 6 }}>
          <View style={s.divider} />
          <T bold tone={c.red}>
            {n.event} · District notice
          </T>
          <T>{n.headline}</T>
          <T size={13}>
            {n.sender} · Issued {time(n.sent)}
          </T>
          <T size={13}>
            Valid {time(n.from)} to {time(n.expires)}
          </T>
          <External
            label={"Open " + n.event + " bulletin"}
            url={
              official + "cap_public_website/FetchXMLFile?identifier=" + n.id
            }
          />
        </View>
      ))}
      <Button
        kind="plain"
        label="Check advisories again"
        onPress={() => load((x) => x + 1)}
        disabled={busy || offline}
      />
      <External label="Official alerts · NDMA Sachet" url={official} />
      <External
        label="Subscribe through Sachet"
        url={official + "DownloadMobileApp"}
      />
      <External
        label={districts[id] + " district administration"}
        url={
          id === "gulmarg"
            ? "https://baramulla.nic.in/"
            : id === "auli"
              ? "https://chamoli.gov.in/"
              : "https://hpkullu.nic.in/"
        }
      />
      <T size={13} tone={c.muted}>
        Coverage is partial. Confirm lift and road status with local
        authorities. AIP weather reminders do not deliver official warnings.
      </T>
    </>
  );
}
export function Advisories(props: {
  id: ResortID;
  now: number;
  offline: boolean;
}) {
  return (
    <Card style={{ paddingVertical: 5 }}>
      <Disclosure title="Avalanche & area advisories" icon={ShieldAlert}>
        <Bulletin {...props} />
      </Disclosure>
    </Card>
  );
}
