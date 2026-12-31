import { useCallback, useEffect, useRef, useState } from "react";
import {
  accountRequest,
  navigate,
  supported,
  type Operation,
  type Account,
} from "../data/account";

export function useAccount(offline: boolean) {
  const [account, setAccount] = useState<Account | null>(null);
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(supported);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const run = useCallback(
    async (action: Operation | "open" | "connect") => {
      if (pending.current || !supported) return false;
      pending.current = true;
      setBusy(true);
      setError("");
      try {
        if (typeof action === "string") {
          if (offline) throw Error("offline");
          await navigate(action === "open");
        } else {
          const next = await accountRequest(action);
          setAccount(next);
          if (!next && action.op !== "read" && action.op !== "logout")
            throw Error("expired");
        }
        return true;
      } catch (e) {
        const reason = (e as Error).message;
        setError(
          reason === "invalid"
            ? "Use a nickname starting with a letter or number. Spaces, dots, dashes and underscores are allowed."
            : reason === "expired"
              ? "Session ended. Sign in again."
              : "Account unavailable. Check your connection and browser storage, then retry.",
        );
        return false;
      } finally {
        pending.current = false;
        setBusy(false);
        setRestoring(false);
      }
    },
    [offline],
  );
  useEffect(() => {
    if (!supported) return;
    const refresh = () => {
      if (!document.hidden && !offline) void run({ op: "read" });
    };
    refresh();
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [run, offline]);
  useEffect(() => {
    if (!account) return;
    const timer = setTimeout(
      () => setAccount(null),
      Math.max(0, account.expires - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [account]);
  return { account, busy, error, run, restoring: restoring && !offline };
}
