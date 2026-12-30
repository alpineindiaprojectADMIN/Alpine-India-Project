import { Accuracy, getCurrentPositionAsync, requestForegroundPermissionsAsync } from "expo-location";

export async function position() {
  const permission = await requestForegroundPermissionsAsync();
  if (!permission.granted) throw Error("denied");
  const { coords } = await getCurrentPositionAsync({
    accuracy: Accuracy.High,
    mayShowUserSettingsDialog: false,
  });
  return coords;
}
