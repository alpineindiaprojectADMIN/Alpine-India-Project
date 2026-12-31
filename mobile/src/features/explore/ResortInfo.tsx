import { Ticket } from "lucide-react-native";
import { resorts, type ResortID } from "../../data/resorts";
import { Disclosure } from "../../ui/Disclosure";
import { External } from "../../ui/External";
import { T, c } from "../../ui/kit";

const guides = {
  gulmarg: {
    lift: "Gulmarg Gondola",
    detail: "The gondola has two phases. Check which phases and how many rides your ticket covers.",
    website: resorts.gulmarg.source,
    publisher: "Gondola operator",
    extra: ["Official ticket links", "https://www.jammukashmircablecar.com/"],
  },
  auli: {
    lift: "Ropeway & chairlift",
    detail: "The Joshimath ropeway and the chairlift from Auli are separate rides. Check each service before you travel.",
    website: resorts.auli.source,
    publisher: "Chamoli district",
    extra: ["GMVN access fares · 2026 archive", "https://www.gmvnonline.com/policies/terms"],
  },
  solang: {
    lift: "Solang Valley ropeway",
    detail: "The valley is near Manali. Ask the ropeway counter about carrying ski gear and repeat rides.",
    website: "https://hpkullu.nic.in/places-of-interest/",
    publisher: "Kullu district",
    extra: null,
  },
} as const;

export function ResortInfo({ id }: { id: ResortID }) {
  const area = resorts[id];
  const guide = guides[id];
  const search = encodeURIComponent([area.name, area.region, "India"].join(", "));
  return (
    <Disclosure title="Resort info & tickets" icon={Ticket} label={"Resort info & tickets · " + area.name}>
      <T bold>{guide.lift}</T>
      <T size={14}>{guide.detail}</T>
      <T bold size={13} tone={c.amber}>Ski pass price and opening status unconfirmed</T>
      {id === "auli" && (
        <T size={13} tone={c.muted}>
          GMVN’s 2026 archive lists return travel to accommodation at ₹1,000 by ropeway or ₹500 by
          chairlift. These historical fares cover access only. Confirm today’s prices locally.
        </T>
      )}
      <External label="Google Maps" url={"https://www.google.com/maps/search/?api=1&query=" + search} />
      <External label={guide.publisher} url={guide.website} />
      {guide.extra && <External label={guide.extra[0]} url={guide.extra[1]} />}
    </Disclosure>
  );
}
