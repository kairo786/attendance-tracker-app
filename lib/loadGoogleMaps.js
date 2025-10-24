// lib/loadGoogleMaps.js
export function loadGoogleMaps(apiKey) {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("window is not available"));
  }

  // Already loaded
  if (window.google && window.google.maps) {
    return Promise.resolve(window.google.maps);
  }

  // Reuse existing promise
  if (window.__googleMapsPromise) {
    return window.__googleMapsPromise;
  }

  window.__googleMapsPromise = new Promise((resolve, reject) => {
    // Handle auth/billing errors
    const authFailureHandler = () => {
      reject(new Error("Google Maps API billing not enabled or invalid API key"));
    };
    window.gm_authFailure = authFailureHandler;

    // Check for existing script
    const existing = Array.from(document.getElementsByTagName("script")).find(
      (s) => s.src && s.src.includes("maps.googleapis.com/maps/api/js")
    );

    if (existing) {
      existing.addEventListener("load", () => {
        if (window.google && window.google.maps) resolve(window.google.maps);
        else reject(new Error("Google Maps did not initialize"));
      });
      existing.addEventListener("error", () =>
        reject(new Error("Failed to load existing Google Maps script"))
      );
      return;
    }

    // Create script
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (window.google && window.google.maps) resolve(window.google.maps);
      else reject(new Error("Google Maps loaded but window.google not present"));
    };

    script.onerror = () => reject(new Error("Failed to load Google Maps script"));

    document.head.appendChild(script);
  });

  return window.__googleMapsPromise;
}
