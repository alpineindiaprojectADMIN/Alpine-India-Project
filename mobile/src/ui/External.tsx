import { useState } from "react";
import { Linking } from "react-native";
import { Button, T, c } from "./kit";
import { ArrowUpRight } from "lucide-react-native";

export function External({ label, url }: { label: string; url: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <Button
        icon={ArrowUpRight}
        label={label}
        kind="plain"
        onPress={() => {
          setFailed(false);
          Linking.openURL(url).catch(() => setFailed(true));
        }}
      />
      {failed && <T tone={c.amber}>Could not open the external link.</T>}
    </>
  );
}
