import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { CheckSquare, Square, Trash2, Bookmark, Pencil } from "lucide-react-native";
import { areas, emptyTrip, packing, type AreaID, type Trip } from "../../data/demo";
import { Button, Card, T, c, s } from "../../ui/kit";

export function Saved({
  selected,
  start,
  trip,
  update,
  view,
}: {
  selected: AreaID;
  start: number;
  trip: Trip | null;
  update: (trip: Trip | null) => boolean;
  view: (id: AreaID) => void;
}) {
  const [draft, setDraft] = useState<Trip | null>(() => (trip ? null : emptyTrip(selected, start)));
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const item = draft ?? trip;
  if (!item) return <Button label="Prepare a trip" onPress={() => setDraft(emptyTrip(selected, start))} />;
  const other = trip && trip.area !== selected;
  const replacing = trip && draft && draft.area !== trip.area;
  const size = encodeURIComponent(JSON.stringify(draft ? { ...item, savedAt: Date.now() } : item)).replace(
    /%../g,
    "x",
  ).length;
  return (
    <>
      <T heading size={26}>
        {draft ? "Prepare offline trip" : "Saved trip"}
      </T>
      <Card>
        <T heading size={22}>
          {areas[item.area].name}
        </T>
        {draft ? (
          <>
            <T bold>Meeting point</T>
            <TextInput
              accessibilityLabel="Meeting point"
              style={s.input}
              maxLength={60}
              value={draft.point}
              onChangeText={(point) => setDraft({ ...draft, point })}
            />
            <T bold>Lesson note</T>
            <TextInput
              accessibilityLabel="Lesson note"
              style={s.input}
              maxLength={80}
              value={draft.note}
              placeholder="e.g. Meet at 10:00"
              placeholderTextColor={c.muted}
              onChangeText={(note) => setDraft({ ...draft, note })}
            />
            <T size={13} tone={c.muted}>
              Local practice notes only. No notifications. Leave out personal details.
            </T>
          </>
        ) : (
          <>
            <T>Meeting point · {item.point || "Not set"}</T>
            <T>Lesson · {item.note || "No note"}</T>
            <T tone={c.muted} size={13}>
              Saved {new Date(item.savedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
            </T>
          </>
        )}
        <View style={s.divider} />
        <T bold>Packing list</T>
        {packing.map((name, index) => {
          const checked = item.checked[index];
          const Icon = checked ? CheckSquare : Square;
          return (
            <Pressable
              key={name}
              accessibilityRole="checkbox"
              aria-checked={checked}
              accessibilityState={{ checked }}
              accessibilityLabel={name}
              style={[s.row, { minHeight: 44 }]}
              onPress={() => {
                const next = { ...item, checked: item.checked.map((x, i) => (i === index ? !x : x)) };
                if (draft) setDraft(next);
                else if (update(next)) setMessage("Checklist saved.");
              }}
            >
              <Icon size={23} color={c.green} />
              <T style={{ flex: 1 }}>{name}</T>
            </Pressable>
          );
        })}
        <T size={13} tone={c.muted}>
          Trip data · {size} bytes. The example map and snow readings are bundled with the app.
        </T>
        {draft ? (
          <>
            {replacing && (
              <T tone={c.amber}>Only one trip fits this demo. Saving replaces {areas[trip.area].name}.</T>
            )}
            <Button
              icon={Bookmark}
              label={replacing ? "Replace saved trip" : "Save on this device"}
              onPress={() => {
                if (update({ ...draft, savedAt: Date.now() })) {
                  setDraft(null);
                  setMessage("Trip saved on this device.");
                }
              }}
            />
            {trip && <Button label="Cancel" kind="plain" onPress={() => setDraft(null)} />}
          </>
        ) : (
          <>
            <Button label="Open saved area" onPress={() => view(item.area)} />
            <Button
              kind="plain"
              icon={Pencil}
              label="Edit trip"
              onPress={() => {
                setDraft(item);
                setConfirm(false);
                setMessage("");
              }}
            />
            {other && (
              <Button
                kind="plain"
                label={"Prepare " + areas[selected].name}
                onPress={() => {
                  setDraft(emptyTrip(selected, start));
                  setConfirm(false);
                  setMessage("");
                }}
              />
            )}
          </>
        )}
        {!!message && (
          <T bold tone={c.green}>
            {message}
          </T>
        )}
      </Card>
      {trip && !draft && (
        <>
          {confirm && <T>Remove the meeting point, note and checklist from this device?</T>}
          <Button
            kind="danger"
            icon={Trash2}
            label={confirm ? "Confirm deletion" : "Delete trip"}
            onPress={() => {
              if (!confirm) {
                setConfirm(true);
                return;
              }
              if (update(null)) {
                setMessage("Trip deleted.");
                setDraft(emptyTrip(selected, start));
                setConfirm(false);
              }
            }}
          />
          {confirm && <Button kind="plain" label="Keep trip" onPress={() => setConfirm(false)} />}
        </>
      )}
    </>
  );
}
