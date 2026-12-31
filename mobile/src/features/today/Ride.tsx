import { useState } from "react";
import { Platform, Share, Text, View } from "react-native";
import { signal } from "../../data/metrics";
import { Hand, Users } from "lucide-react-native";
import { resorts, type ResortID } from "../../data/resorts";
import { dateLabel, indiaTime } from "../../data/weather";
import { Button, Card, T, c, s } from "../../ui/kit";

export function Ride({ id, now, snowpack = false }: { id: ResortID; now: number; snowpack?: boolean }) {
  const [mode, setMode] = useState<"wave" | "ride" | null>(null);
  const wave = mode === "wave";
  const [date, setDate] = useState("");
  const [manual, setManual] = useState(false);
  const [failed, setFailed] = useState(false);
  const canShare = Platform.OS !== "web" || typeof navigator.share === "function";
  const canCopy = Platform.OS === "web" && typeof navigator.clipboard?.writeText === "function";
  if (!mode) return (
    <View style={snowpack ? s.wrap : undefined}>
      {snowpack && <Button label="Wave" icon={Hand} kind="plain" onPress={() => setMode("wave")} />}
      <Button label="Ride together" icon={Users} kind="plain" onPress={() => {
        if (!snowpack) void signal("ride");
        setMode("ride");
      }} />
    </View>
  );
  const dates = Array.from({ length: wave ? 1 : 7 }, (_, i) => indiaTime(now + i * 86400000).slice(0, 10));
  const choice = dates.includes(date) ? date : dates[0];
  const area = resorts[id].name;
  const invite = wave
    ? `👋 Anyone riding at ${area} today (${dateLabel(choice)} IST)? Wave back here!`
    : `Ride together at ${area} on ${dateLabel(choice)} ${choice.slice(0, 4)}? ` +
      "Reply here if you’d like to join. We can agree on a time and meeting point privately.";
  async function share() {
    try {
      setFailed(false);
      if (Platform.OS !== "web") await Share.share({ message: invite });
      else if (canShare) await navigator.share({ text: invite });
      else if (canCopy) {
        await navigator.clipboard.writeText(invite);
        setManual(true);
      }
    } catch (e) {
      setManual(false);
      setFailed((e as Error).name !== "AbortError");
    }
  }
  return (
    <Card>
      <T heading size={20}>
        {wave ? "Wave to your Snowpack" : "Ride together"}
      </T>
      <T size={14}>
        {wave ? "Share this message in a private chat. Only the resort and date are included."
          : "Choose a date in India and send an invite in your own chat. Replies stay there. AIP keeps no guest list."}
      </T>
      {!wave && <View style={s.wrap}>
        {dates.map((day) => (
          <Button
            key={day}
            label={dateLabel(day)}
            selected={day === choice}
            kind={day === choice ? "solid" : "plain"}
            onPress={() => {
              setDate(day);
              setManual(false);
            }}
          />
        ))}
      </View>}
      <Text selectable style={{ fontSize: 16, lineHeight: 23, color: c.ink }}>
        {invite}
      </Text>
      {(canShare || canCopy) && (
        <Button label={(canShare ? "Share " : "Copy ") + (wave ? "wave" : "invitation")} onPress={share} />
      )}
      {failed && <T>Copy the message above to share it manually.</T>}
      {manual && <T bold>Copied. Paste into a private chat.</T>}
      <Button label={wave ? "Close wave" : "Close invitation"} kind="plain" onPress={() => {
        setMode(null);
        setManual(false);
        setFailed(false);
      }} />
    </Card>
  );
}
