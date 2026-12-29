import { useState } from "react";
import { Phone, MapPin } from "lucide-react-native";
import { Button, Card, T, c } from "../../ui/kit";
import { areas, type Trip } from "../../data/demo";

export function Help({ trip, close }: { trip: Trip | null; close: () => void }) {
  const [simulated, setSimulated] = useState(false);
  return (
    <>
      <T heading size={29}>
        Help practice
      </T>
      <Card style={{ borderColor: "#E7B2AC" }}>
        <T tone={c.red} bold>
          Simulation only
        </T>
        <T>
          This prototype cannot call anyone or dispatch help. In an emergency, use your phone’s emergency
          calling feature.
        </T>
        <Button icon={Phone} kind="danger" label="Simulate dialler" onPress={() => setSimulated(true)} />
        {simulated && <T bold>Practice complete. No call placed. No location shared.</T>}
      </Card>
      <Card>
        <MapPin color={c.green} size={23} />
        <T heading size={19}>
          Saved meeting point
        </T>
        <T>
          {trip
            ? areas[trip.area].name + " · " + (trip.point.trim() || "No point entered")
            : "No trip saved yet."}
        </T>
        <T size={13} tone={c.muted}>
          No GPS or network required.
        </T>
      </Card>
      <Button label="Return to trip" onPress={close} />
    </>
  );
}
