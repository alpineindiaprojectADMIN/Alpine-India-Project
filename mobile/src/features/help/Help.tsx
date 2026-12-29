import { useState } from "react";
import { Phone } from "lucide-react-native";
import { Button, Card, T, c } from "../../ui/kit";
import { External } from "../../ui/External";

export function Help({ close }: { close: () => void }) {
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
      <T>
        Missing warnings do not indicate safe conditions. Check the original bulletin, area and validity
        period.
      </T>
      <External label="AIP warning sources" url="https://alpineindiaproject.com/conditions.html#bulletins" />
      <Button label="Return" onPress={close} />
    </>
  );
}
