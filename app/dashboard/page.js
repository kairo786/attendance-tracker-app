// app/dashboard/page.js
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
// import { initializeBackgroundService, stopBackgroundMonitoring } from '@/services/backgroundService';



export default function DashboardPage({ editMde }) {
  const router = useRouter();

  const [editMode, setEditMode] = useState(false);
  const [hostelLocation, setHostelLocation] = useState(null);
  const [lhLocations, setLhLocations] = useState([]);
  const [lhType, setLhType] = useState("");
  const [minTime, setMinTime] = useState("");
  const [AttendanceTime, setAttendanceTime] = useState();
  const [alarmSound, setAlarmSound] = useState("");

  const audioOptions = [
    { name: "Morning Bell", url: "/alarm_clock.mp3" },
    { name: "Digital Tone", url: "/clock_alarm.mp3" },
    { name: "Soft Beep", url: "/iphone_alarm.mp3" },
    { name: "Classic Alarm", url: "/thailand-eas-alarm-2006-266492.mp3" },
    { name: "Bird Chirp", url: "/wake_up_stand_up.mp3" },
  ];

  useEffect(() => {
    if (editMde) {
      setEditMode(editMde);
    }
  }, [editMde])

  // load from localStorage on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const h = JSON.parse(localStorage.getItem("attendance_hostelLocation"));
      const l = JSON.parse(localStorage.getItem("attendance_lhLocations")) || [];
      const t = localStorage.getItem("attendance_minTime") || "";
      const m = localStorage.getItem("atteAC_time") || "";
      const a = localStorage.getItem("attendance_alarmSound") || "";
      setHostelLocation(h);
      setLhLocations(l);
      setMinTime(t);
      setAttendanceTime(m);
      setAlarmSound(a);
    } catch (err) {
      console.error("parse error", err);
    }
  }, []);

  // helper to open map selector — pass type=hostel or type=lh and selected lhType
  const openMapSelector = (type) => {
    const qs = type === "lh" && lhType ? `?type=lh&lhType=${encodeURIComponent(lhType)}` : `?type=${type}`;
    router.push(`/dashboard/select-location${qs}`);
  };

  // remove a LH entry
  const removeLh = (index) => {
    const copy = [...lhLocations];
    copy.splice(index, 1);
    setLhLocations(copy);
    localStorage.setItem("attendance_lhLocations", JSON.stringify(copy));
  };

  // save changes for minTime and alarm
  const saveSettings = () => {
    localStorage.setItem("attendance_minTime", String(minTime || ""));
    localStorage.setItem("atteAC_time", String(AttendanceTime || 5));
    localStorage.setItem("attendance_alarmSound", alarmSound || "");
    setEditMode(false);
    alert("Settings saved");
  };

  return (
    <div className="h-full bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl p-6">
          <div className="flex items-center justify-between mb-6">
            {!editMde && <h1 className="text-2xl font-bold text-indigo-700">🏫 Smart Attendance Dashboard</h1>}
            {editMde && <h1 className="text-2xl font-bold text-indigo-700">☸️ Smart Attendance settings</h1>}
            <p className="text-sm text-gray-500">Select locations via map & save — persists across reloads</p>
          </div>

          {!editMode ? (
            <div className="space-y-4">
              <DisplayBox title="Your Hostel Location">
                {hostelLocation ? (
                  <div className="text-sm text-gray-700">
                    {hostelLocation.lat.toFixed(5)}, {hostelLocation.lng.toFixed(5)}
                  </div>
                ) : (
                  <div className="text-sm text-gray-400">Not selected yet</div>
                )}
              </DisplayBox>

              <DisplayBox title="Lecture/Lab/Library Locations">
                {lhLocations && lhLocations.length ? (
                  <div className="space-y-2">
                    {lhLocations.map((l, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium">{l.label || "LH"}</div>
                          <div className="text-xs text-gray-600">
                            {l.lat.toFixed(5)}, {l.lng.toFixed(5)}
                          </div>
                        </div>
                        <button
                          onClick={() => removeLh(i)}
                          className="text-red-500 text-sm px-3 py-1 border rounded"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-gray-400">No locations added</div>
                )}
              </DisplayBox>

              <DisplayBox title="Minimum Time Required (minutes)">
                <div className="text-sm text-gray-700">{minTime || "Not set"}</div>
              </DisplayBox>
              <DisplayBox title="Time taken after class to mark Attendance">
                <div className="text-sm text-gray-700">{AttendanceTime || "Not set"}</div>
              </DisplayBox>
              <DisplayBox title="Selected Alarm Sound">
                <div className="text-sm text-gray-700">{alarmSound || "Not set"}</div>
              </DisplayBox>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2">🏠 Hostel Location</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => openMapSelector("hostel")}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg"
                  >
                    Select on Map
                  </button>
                  {hostelLocation && (
                    <div className="text-sm text-gray-600 self-center">
                      {hostelLocation.lat.toFixed(5)}, {hostelLocation.lng.toFixed(5)}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">🧭 Location Type</label>
                <select
                  value={lhType}
                  onChange={(e) => setLhType(e.target.value)}
                  className="p-2 border rounded-md w-full mb-2"
                >
                  <option value="">Choose type for LH selection</option>
                  <option value="Lecture Hall">Lecture Hall</option>
                  <option value="Lab">Lab</option>
                  <option value="Library">Library</option>
                </select>

                <div className="flex gap-2">
                  <button
                    onClick={() => openMapSelector("lh")}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg"
                  >
                    Add Location on Map
                  </button>
                  <div className="text-sm text-gray-500 self-center">
                    Added: {lhLocations.length} (max 4)
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-lg font-bold mb-2">⏱ Minimum Time (min) (alarm time before class)</label>
                <label className="block text-xs font-semibold mb-2 text-slate-400">It should not be greater than half of class time.</label>
                <input
                  type="number"
                  value={minTime}
                  onChange={(e) => setMinTime(e.target.value)}
                  className="p-2 border rounded-md w-full"
                  placeholder="e.g. 30"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">⏱ Time taken after class to mark Attendance</label>
                <input
                  type="number"
                  value={AttendanceTime}
                  onChange={(e) => setAttendanceTime(e.target.value)}
                  className="p-2 border rounded-md w-full"
                  placeholder="e.g. 15-30-45"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">🔔 Alarm Sound</label>
                <select
                  value={alarmSound}
                  onChange={(e) => setAlarmSound(e.target.value)}
                  className="p-2 border rounded-md w-full"
                >
                  <option value="">Choose alarm</option>
                  {audioOptions.map((a) => (
                    <option key={a.name} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>

                {alarmSound && (
                  <audio
                    key={alarmSound}  // ✅ important line
                    controls
                    // autoPlay
                    className="mt-2 w-full"
                  >
                    <source
                      src={audioOptions.find((x) => x.name === alarmSound)?.url || ""}
                      type="audio/mpeg"
                    />
                    Your browser does not support the audio element.
                  </audio>
                )}
              </div>


              <div className="flex gap-2">
                <button onClick={saveSettings} className="px-4 py-2 bg-green-600 text-white rounded">
                  Save
                </button>
                <button onClick={() => setEditMode(false)} className="px-4 py-2 border rounded">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Floating settings button bottom-right */}
        <button
          onClick={() => setEditMode((s) => !s)}
          title="Edit settings"
          className="fixed right-6 bottom-6 bg-white p-3 rounded-full shadow-lg border hover:scale-105 transition"
        >
          {/* simple gear svg */}
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0a1.515 1.515 0 002.286.88 1.517 1.517 0 011.664-.3c.957.442 1.342 1.636.86 2.516a1.517 1.517 0 00.311 1.652c.603.603.603 1.582 0 2.185a1.517 1.517 0 00-.31 1.651c.482.88.097 2.074-.86 2.516a1.517 1.517 0 01-1.664-.3 1.515 1.515 0 00-2.286.88c-.299.921-1.603.921-1.902 0a1.515 1.515 0 00-2.286-.88 1.517 1.517 0 01-1.664.3c-.957-.442-1.342-1.636-.86-2.516a1.517 1.517 0 00-.311-1.651c-.603-.603-.603-1.582 0-2.185a1.517 1.517 0 00.31-1.652c-.482-.88-.097-2.074.86-2.516.618-.285 1.336-.111 1.664.3.63.685 1.92.347 2.286-.88z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function DisplayBox({ title, children }) {
  return (
    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">{title}</h3>
      <div>{children}</div>
    </div>
  );
}
