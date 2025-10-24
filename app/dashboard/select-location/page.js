// app/dashboard/select-location/page.js
"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { loadGoogleMaps } from "@/lib/loadGoogleMaps";

// Main content component that uses useSearchParams
function SelectLocationContent() {
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const router = useRouter();
  const params = useSearchParams();
  const mapType = params.get("type"); // 'hostel' or 'lh'
  const lhType = params.get("lhType") || null;
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    loadGoogleMaps(apiKey)
      .then((maps) => {
        const existingHostel = JSON.parse(localStorage.getItem("attendance_hostelLocation"));
        const existingLHs = JSON.parse(localStorage.getItem("attendance_lhLocations")) || [];

        const center = existingHostel
          ? { lat: existingHostel.lat, lng: existingHostel.lng }
          : existingLHs[0]
          ? { lat: existingLHs[0].lat, lng: existingLHs[0].lng }
          : { lat: 25.537, lng: 84.853 }; // fallback

        const map = new maps.Map(mapRef.current, {
          center,
          zoom: 15,
          streetViewControl: true,
        });

        // draw existing hostel marker
        if (existingHostel) {
          new maps.Marker({ position: existingHostel, map, title: "Hostel", icon: null });
        }

        // draw existing LH markers
        existingLHs.forEach((lh, idx) => {
          new maps.Marker({ position: lh, map, title: lh.label || `LH ${idx + 1}` });
        });

        // click to place new marker
        map.addListener("click", (e) => {
          const coords = { lat: e.latLng.lat(), lng: e.latLng.lng() };
          setSelected(coords);
          if (markerRef.current) markerRef.current.setMap(null);
          markerRef.current = new maps.Marker({ position: coords, map });
        });
      })
      .catch((err) => {
        console.error("Google Maps load error:", err);
        alert("Failed to load Google Maps. Open console for details.");
      });
  }, []);

  const confirmSelection = () => {
    if (!selected) return alert("Please click on map to select a location first.");

    if (mapType === "hostel") {
      localStorage.setItem("attendance_hostelLocation", JSON.stringify(selected));
    } else if (mapType === "lh") {
      const existing = JSON.parse(localStorage.getItem("attendance_lhLocations")) || [];
      // limit to 4
      if (existing.length >= 4) {
        // remove oldest
        existing.shift();
      }
      existing.push({ ...selected, label: lhType || "LH" });
      localStorage.setItem("attendance_lhLocations", JSON.stringify(existing));
    } else {
      return alert("Unknown selection type");
    }

    // Redirect back to dashboard (new state will be read on mount)
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <div className="h-[78vh]" ref={mapRef} />
      <div className="p-4 bg-white shadow flex items-center justify-between">
        <div>
          <div className="text-sm text-gray-700">
            {mapType === "hostel" ? "Hostel selection" : "Location selection"}
          </div>
          <div className="text-xs text-gray-500">
            {selected
              ? `Selected: ${selected.lat.toFixed(5)}, ${selected.lng.toFixed(5)}`
              : "Click on map to choose a position"}
          </div>
          {lhType && <div className="text-xs text-gray-400 mt-1">Type: {lhType}</div>}
        </div>
        <div className="flex gap-2">
          <button onClick={() => router.back()} className="px-4 py-2 border rounded">
            Cancel
          </button>
          <button onClick={confirmSelection} className="px-4 py-2 bg-indigo-600 text-white rounded">
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

// Main page component with Suspense wrapper
export default function SelectLocationPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading map...</p>
        </div>
      </div>
    }>
      <SelectLocationContent />
    </Suspense>
  );
}