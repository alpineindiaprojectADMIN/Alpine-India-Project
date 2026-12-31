import { Platform } from "react-native";
import { ids, readRider, type Rider, type ResortID } from "./resorts";

export const endpoint = "https://aip-snowpack.alpine-india-project.workers.dev";
const site = "https://alpineindiaproject.com";
export const supported =
  Platform.OS === "web" &&
  typeof location !== "undefined" &&
  location.origin === site;
export type Account = {
  expires: number;
  rider?: Rider;
  favourites: ResortID[];
};
export type Operation =
  | { op: "read" | "logout" }
  | { op: "pin" | "unpin"; area: ResortID }
  | ({ op: "profile" } & Rider)
  | { op: "import"; favourites: ResortID[] };

// Only the public key leaves IndexedDB. A session is bound to its non-exportable
// signing key, never a login token in localStorage or in an app URL.
function keys(
  update?: CryptoKeyPair | null,
): Promise<CryptoKeyPair | undefined> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("aip-device", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("keys");
    open.onerror = open.onblocked = () => reject(Error("storage"));
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(
        "keys",
        update === undefined ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("keys");
      const req =
        update === undefined
          ? store.get("account")
          : update === null
            ? store.delete("account")
            : store.put(update, "account");
      tx.oncomplete = () => {
        db.close();
        resolve(update === undefined ? req.result : undefined);
      };
      tx.onabort = () => {
        db.close();
        reject(Error("storage"));
      };
    };
  });
}
const encode = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const utf8 = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value));

export type Fix = {
  area: ResortID;
  lat: number;
  lon: number;
  accuracy: number;
  measured: number;
};
type GPS =
  | { op: "gps-list" | "gps-stop" }
  | (Fix &
      (
        | {
            op: "gps-start";
            duration: string;
            targets: string[];
            consent: true;
          }
        | { op: "gps-update"; ticket: string }
      ));
async function sign(
  pair: CryptoKeyPair,
  path: string,
  action: Operation | GPS | { op: "connect" | "snowpack" },
) {
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  const header = encode(utf8({ alg: "ES256", typ: "aip-device+jwt", jwk }));
  const iat = Math.floor(Date.now() / 1000);
  const payload = encode(
    utf8({
      ...action,
      iat,
      exp: iat + 90,
      jti: crypto.randomUUID(),
      iss: site,
      aud: endpoint + path,
    }),
  );
  const data = header + "." + payload;
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    pair.privateKey,
    new TextEncoder().encode(data),
  );
  return data + "." + encode(new Uint8Array(signature));
}

export async function navigate(connected: boolean) {
  if (!supported) throw Error("unsupported");
  let pair = await keys();
  if (!connected) {
    pair = await crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign", "verify"],
    );
    await keys(pair);
  }
  if (!pair) throw Error("expired");
  const path = connected ? "/open" : "/connect";
  const form = document.createElement("form");
  const input = document.createElement("input");
  input.type = "hidden";
  input.name = "proof";
  input.value = await sign(pair, path, {
    op: connected ? "snowpack" : "connect",
  });
  form.hidden = true;
  form.method = "post";
  form.action = endpoint + path;
  form.append(input);
  document.body.append(form);
  try {
    form.submit();
  } finally {
    form.remove();
  }
}
export async function forgetAccount() {
  if (supported) await keys(null);
}
async function request(action: Operation | GPS) {
  if (!supported) return null;
  const pair = await keys();
  if (!pair) return null;
  return fetch(endpoint + "/device", {
    method: "POST",
    credentials: "omit",
    mode: "cors",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
    body: new URLSearchParams({ proof: await sign(pair, "/device", action) }),
    signal: AbortSignal.timeout(12000),
  });
}
export async function gpsRequest<T>(action: GPS): Promise<T> {
  const result = await request(action);
  if (!result?.ok) throw Error("Unavailable");
  return result.json();
}
export async function accountRequest(
  action: Operation,
): Promise<Account | null> {
  const result = await request(action);
  if (!result) return null;
  if (result.status === 401 || (action.op === "logout" && result.ok)) {
    await forgetAccount();
    return null;
  }
  if (!result.ok)
    throw Error(result.status === 400 ? "invalid" : "unavailable");
  const data = await result.json();
  const rider = readRider(data.rider);
  if (
    !Number.isSafeInteger(data.expires) ||
    data.expires <= Date.now() ||
    (data.rider && !rider) ||
    !Array.isArray(data.favourites) ||
    !data.favourites.every((id: ResortID) => ids.includes(id))
  )
    throw Error("unavailable");
  return { rider, favourites: data.favourites, expires: data.expires };
}
