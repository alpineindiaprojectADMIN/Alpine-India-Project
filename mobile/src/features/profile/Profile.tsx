import { memo, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { ArrowRight, LockKeyhole, MountainSnow, Pencil, Users } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";
import { ids, readRider, resorts, sports, type Preferences, type ResortID, type Rider } from "../../data/resorts";
import { Button, Card, T, c, s } from "../../ui/kit";
import { supported, endpoint } from "../../data/account";
import type {useAccount} from "../../app/useAccount";
import { External } from "../../ui/External";
import { Ride } from "../today/Ride";
import { Guide } from "./Guide";

function Editor({ initial, save, cancel, online }: {
  online: boolean;
  initial: Rider;
  save: (value?: Rider) => void;
  cancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [remove, setRemove] = useState(false);
  const valid = readRider(draft);
  return (
    <Card>
      <T heading size={21}>Rider profile</T>
      <T size={14} tone={c.muted}>{online?"Your nickname is visible to your Snowpack. Sport and home resort stay private.":"Use a nickname. Anyone with this device can see it."}</T>
      <T bold size={14}>Nickname</T>
      <TextInput accessibilityLabel="Nickname" value={draft.nickname} style={s.input} maxLength={24}
        autoComplete="off" autoCorrect={false} placeholder="Up to 24 characters" placeholderTextColor={c.muted}
        onChangeText={nickname => setDraft({ ...draft, nickname })} />
      <T bold size={14}>I ride</T>
      <View style={s.wrap}>
        {sports.map(sport => (
          <Button label={sport} key={sport} selected={sport === draft.sport}
            kind={sport === draft.sport ? "solid" : "plain"} onPress={() => setDraft({ ...draft, sport })} />
        ))}
      </View>
      <T bold size={14}>Home resort</T>
      <View style={s.wrap}>
        {ids.map(home => (
          <Button label={resorts[home].name} key={home} selected={home === draft.home}
            kind={home === draft.home ? "solid" : "plain"} onPress={() => setDraft({ ...draft, home })} />
        ))}
      </View>
      <View style={s.divider} />
      {remove ? (
        <>
          <T>Remove this profile? Favourites and alerts will stay.</T>
          <Button label="Confirm removal" kind="danger" onPress={() => save()} />
          <Button label="Keep profile" kind="plain" onPress={() => setRemove(false)} />
        </>
      ) : (
        <>
          <Button label="Save profile" disabled={!valid} onPress={() => valid && save(valid)} />
          <View style={s.wrap}>
            <Button label="Cancel" kind="plain" onPress={cancel} />
            {!online && !!initial.nickname && <Button label="Remove profile" kind="danger" onPress={() => setRemove(true)} />}
          </View>
        </>
      )}
    </Card>
  );
}

const Contours = memo(function Contours() {
  return (
      <View pointerEvents="none" style={{ position: "absolute", right: 0, top: 0 }}>
        <Svg width={174} height={196} viewBox="0 48 174 196">
          {Array.from({ length: 13 }, (_, i) => (
            <Path key={i} transform={`translate(${i * 9},${i * 4})`} stroke="#2A6656" fill="none"
              d="M72 -90 C170 45 -25 53 24 120 S130 125 56 260" />
          ))}
        </Svg>
      </View>
  );
});

function RiderCard({ rider, edit, home, online }: {
  online:boolean;
  rider?: Rider;
  edit: () => void;
  home: () => void;
}) {
  return (
    <View style={[s.card, { backgroundColor: c.green, overflow: "hidden", borderWidth: 0, gap: 16 }]}>
      <Contours />
      <View style={s.spread}>
        <View style={[s.row, { flex: 1, gap: 6 }]}>
          <LockKeyhole size={14} color={c.orange} />
          <T size={12} tone={c.white} bold>{online?"AIP ACCOUNT":"ON THIS DEVICE"}</T>
        </View>
        <MountainSnow size={26} color={c.orange} />
      </View>
      <View style={{ gap: 4 }}>
        <T heading size={26} tone={c.white}>{rider?.nickname ?? "Your rider profile"}</T>
        <T tone={c.white} size={14}>
          {rider ? (rider.sport === "Both" ? "Ski & snowboard" : rider.sport) : "Pick a nickname, sport and home resort."}
        </T>
      </View>
      <View style={s.wrap}>
        <Button icon={Pencil} kind="accent" label={rider ? "Edit profile" : "Create profile"} onPress={edit} />
      </View>
      {rider && (
        <Pressable accessibilityRole="button" accessibilityLabel={"Home · " + resorts[rider.home].name + " forecast"}
          onPress={home} style={[s.row, { minHeight: 46, paddingTop: 10, borderTopWidth: 1, borderColor: "#538475" }]}>
          <T style={{ flex: 1 }} bold tone={c.white}>Home · {resorts[rider.home].name}</T>
          <ArrowRight size={18} color={c.white} />
        </Pressable>
      )}
    </View>
  );
}

export function Profile({ prefs: { rider, selected, favourites }, now, choose, save, auth, guest }: {
  auth:ReturnType<typeof useAccount>;
  guest:Preferences;
  prefs: Preferences;
  now: number;
  choose: (id: ResortID) => void;
  save: (value?: Rider) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [copying,setCopying]=useState(false);
  const online=!!auth.account;
  const missing=guest.favourites.filter(pin=>!favourites.includes(pin));
  const [area, setArea] = useState(selected);
  if (editing) {
    return (
      <Editor online={online} initial={(copying?guest.rider:rider) ?? { nickname: "", sport: "Ski", home: selected }}
        cancel={() => setEditing(false)} save={async value => { if(await save(value))setEditing(false); }} />
    );
  }
  return (
    <>
      <T heading size={28}>Profile</T>
      <RiderCard online={online} rider={rider} edit={() => {setCopying(false);setEditing(true);}} home={() => rider && choose(rider.home)} />
      {online ? (
        <Card>
          <View style={s.row}>
            <Users color={c.green} size={22} />
            <T heading size={21}>My Snowpack</T>
          </View>
          <T size={14} tone={c.muted}>Manage packs, organise trips and check in with friends. Choose individual GPS recipients in Map.</T>
          <Button label="Open Snowpack" disabled={auth.busy} onPress={()=>void auth.run("open")} />
          {!rider && guest.rider && <Button label="Review guest profile to import" kind="plain" onPress={()=>{setCopying(true);setEditing(true);}} />}
          {!!missing.length && <Button label={"Add guest favourites ("+missing.length+")"} kind="plain" disabled={auth.busy} onPress={()=>void auth.run({op:"import", favourites:missing})} />}
          <View style={s.wrap}>
            <Button label="Sync now" kind="plain" disabled={auth.busy} onPress={()=>void auth.run({op:"read"})}/>
            <Button label="Sign out everywhere" kind="danger" disabled={auth.busy} onPress={()=>void auth.run({op:"logout"})} />
          </View>
        </Card>
      ) : (
        <Card>
          <View style={s.row}>
            <Users color={c.green} size={22} />
            <T heading size={21}>One AIP account</T>
          </View>
          <T tone={c.muted} size={14}>Use Google or email and password for Profile, favourites and Snowpack. Private pilot code required.</T>
          {supported ? <Button label="Sign in or create account" disabled={auth.busy} onPress={()=>void auth.run("connect")} /> :
            <External label="Sign in or create account" url={endpoint} />}
          <T size={13} tone={c.muted}>{supported?"Stay signed in for up to seven days. Guest details stay here until you choose to import them.":"Open the installed web app to sync your profile. This preview opens your account in the browser."}</T>
        </Card>
      )}
      <Guide />
      <Card>
        <T bold>Private invitations</T>
        <T tone={c.muted} size={14}>
          Preview a wave or ride invitation for your own chat.
        </T>
        <View style={s.wrap}>
          {ids.map(id => (
            <Button label={resorts[id].name} key={id} kind={area === id ? "solid" : "plain"}
              selected={area === id} onPress={() => setArea(id)} />
          ))}
        </View>
        <Ride key={area} id={area} now={now} snowpack />
      </Card>
    </>
  );
}
