export function position(): Promise<GeolocationCoordinates> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition((result) => resolve(result.coords), reject, {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 12000,
    }),
  );
}
