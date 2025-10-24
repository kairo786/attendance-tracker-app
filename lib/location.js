// Simple distance + attendance check logic (mock)
export const isNearLocation = (userCoords, targetCoords, threshold = 0.0005) => {
  if (!userCoords || !targetCoords) return false;
  const latDiff = Math.abs(userCoords.lat - targetCoords.lat);
  const lngDiff = Math.abs(userCoords.lng - targetCoords.lng);
  return latDiff < threshold && lngDiff < threshold;
};

// For simulation (later connect to Google Maps API)
export const getCurrentLocation = async () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation)
      reject("Geolocation not supported");
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }),
      (err) => reject(err),
      { enableHighAccuracy: true }
    );
  });
};
