import { View } from "react-native";
import { BookOpen, ChartNoAxesColumn, Sun, Wind, Snowflake, Map as MapIcon, Clock } from "lucide-react-native";
import { Disclosure } from "../../ui/Disclosure";
import { External } from "../../ui/External";
import { T, c, s } from "../../ui/kit";

const topics = [
  [Snowflake, "Snow on the ground vs fresh snow",
    "82 cm on the ground and 0 cm in the past 24 h means older snow remains. Next 24 h estimates new snowfall from the model hour. The blue bar fills at 10 cm. Read the number for larger totals."],
  [Sun, "Sunshine vs daylight",
    "Daylight runs from sunrise to sunset. Sunshine estimates time in direct sun. A half-full gold bar means sunshine for half the daylight hours, including hours already past."],
  [Wind, "Two-hour forecast",
    "Tap a day. Each row totals sunshine and snow over two hours in India time. Wind shows the strongest sampled speed and where it comes from. 12 NW means 12 km/h from the northwest. Gusts are short peaks."],
  [ChartNoAxesColumn, "Resort vs upper lift",
    "These are model estimates at two points. Compare temperatures and wind higher up. The model can use the same grid cell for both. Heights may differ from actual lift stations."],
  [Clock, "Updates, gaps & alerts",
    "A dash means missing data. Zero is a value. Forecasts expire after 30 minutes or at the next hour in India, whichever comes first. Old forecasts are for reference. Your alert thresholds are personal reminders."],
  [MapIcon, "Mountain maps",
    "Contour lines mark 100 m steps in elevation. Closer lines mean steeper terrain. Satellite images show an earlier season. Mapped lifts and runs are incomplete. Check local notices for openings and avalanche bulletins."],
] as const;

export function Guide() {
  return (
    <View style={[s.card, { gap: 4, paddingVertical: 8 }]}>
      <Disclosure title="How to read the app" icon={BookOpen}>
        {topics.map(([Icon, title, text]) => (
          <View key={title}>
            <View style={s.divider} />
            <Disclosure title={title} icon={Icon}>
              <T size={14} tone={c.muted}>{text}</T>
            </Disclosure>
          </View>
        ))}
      </Disclosure>
      <View style={s.divider} />
      <External label="AIP Academy" url="https://alpineindiaproject.com/academy.html" />
    </View>
  );
}
