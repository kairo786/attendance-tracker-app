"use client"
import React from 'react'
import { useEffect ,useRef } from 'react';
import { loadGoogleMaps } from "@/lib/loadGoogleMaps";
const Mappage = () => {

  const mapRef = useRef(null);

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
      })
      .catch((err) => {
        console.error("Google Maps load error:", err);
        alert("Failed to load Google Maps. Open console for details.");
      });
  }, []);
  
  return (
    <div className="min-h-[93vh] flex flex-col bg-gray-50">
      <div className="h-[93vh]" ref={mapRef} />
    </div>
  )
}

export default Mappage
