import { useState } from "react";
import { View } from "react-native";
import { Button, Card, T, c, s } from "../ui/kit";
import { External } from "../ui/External";
import { signal } from "../data/metrics";

export function BetaCounts({ mode, change }: {
  mode: "ask" | "on" | "off";
  change: (value: "on" | "off") => void;
}) {
  const enabled = mode === "on";
  const [feedback, setFeedback] = useState("");
  async function rate(code: "useful" | "improve" | "bug") {
    setFeedback("Sending…");
    setFeedback(await signal(code) ? "Thanks for testing AIP." : "Couldn’t send. Try again online.");
  }
  return (
    <Card>
      <T heading size={19}>{enabled ? "Beta counts are on" : mode === "off" ? "Beta counts are off" : "Help improve AIP"}</T>
      <T size={14}>
        Optional counts include opens, install signals, platform, version, resort choices, feature use and
        feedback taps. Cloudflare processes your connection. AIP keeps daily totals for 90 days.
      </T>
      <T size={13} tone={c.muted}>
        No GPS, device ID, Help activity or invitation details. Change your choice in Resorts.
      </T>
      <View style={s.wrap}>
        {enabled ? (
          <Button kind="plain" label="Turn off counts" onPress={() => change("off")} />
        ) : (
          <>
            <Button kind="plain" label="Allow counts" onPress={() => change("on")} />
            {mode === "ask" && <Button kind="plain" label="No thanks" onPress={() => change("off")} />}
          </>
        )}
        <External label="Privacy details" url="https://alpineindiaproject.com/transparency.html#mobile-counts" />
      </View>
      {enabled && (
        <>
          <T bold>How was the beta?</T>
          <View style={s.wrap}>
            {([["Useful", "useful"], ["Needs work", "improve"], ["Found a bug", "bug"]] as const)
              .map(([label, code]) => (
                <Button key={code} label={label} kind="plain" onPress={() => void rate(code)}
                  disabled={feedback === "Sending…" || feedback === "Thanks for testing AIP."} />
              ))}
          </View>
          {!!feedback && <View accessibilityLiveRegion="polite"><T>{feedback}</T></View>}
        </>
      )}
    </Card>
  );
}
