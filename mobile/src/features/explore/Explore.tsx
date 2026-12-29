import { useState } from "react";
import { BookOpen, Check, ArrowRight } from "lucide-react-native";
import { areas, type AreaID } from "../../data/demo";
import { Button, Card, T, c } from "../../ui/kit";

export function Explore({ id, choose }: { id: AreaID; choose: (id: AreaID) => void }) {
  const [answer, setAnswer] = useState("");
  return (
    <>
      <T heading size={27}>
        Explore
      </T>
      <T tone={c.muted}>Choose a practice area. Both are fictional and work without GPS.</T>
      {areas.map((a, i) => (
        <Card key={a.name}>
          <T heading size={21}>
            {a.name}
          </T>
          <T tone={c.muted}>
            {a.elevation} · {a.lift}
          </T>
          <Button
            icon={id === i ? Check : ArrowRight}
            kind={id === i ? "plain" : "solid"}
            label={id === i ? "View current area" : "Switch to " + a.name}
            onPress={() => choose(i as AreaID)}
          />
        </Card>
      ))}
      <Card>
        <BookOpen color={c.green} size={24} />
        <T heading size={20}>
          Learn · Reading the snow
        </T>
        <T>There are 82 cm on the ground and 0 cm of fresh snow in 24 hours. What does that mean?</T>
        {["All the snow melted", "Older snow remains"].map((label) => (
          <Button
            key={label}
            label={label}
            kind={answer === label ? "solid" : "plain"}
            onPress={() => setAnswer(label)}
          />
        ))}
        {answer !== "" && (
          <T bold>
            {answer === "Older snow remains" ? "Correct." : "Try again."} Depth includes older layers. Fresh
            snow measures recent snowfall.
          </T>
        )}
      </Card>
    </>
  );
}
