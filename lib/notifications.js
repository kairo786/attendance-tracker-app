let alarmAudio = null;

export function showNotification(title, body, onClickStop) {
  if (typeof window === "undefined") return;
  if (!("Notification" in window)) return;

  const show = () => {
    const notif = new Notification(title, {
      body,
      requireInteraction: true, // stays visible until user closes
    });

    // user clicks the notification → stop alarm
    notif.onclick = () => {
      if (onClickStop) onClickStop();
      notif.close();
    };
  };

  if (Notification.permission === "granted") show();
  else if (Notification.permission !== "denied") {
    Notification.requestPermission().then((perm) => {
      if (perm === "granted") show();
    });
  }
}

export function playAlarm() {
  if (typeof window === "undefined") return;
  const chosen = localStorage.getItem("attendance_alarmSound") || "";
  const sounds = [
    { name: "Morning Bell", url: "/alarm_clock.mp3" },
    { name: "Digital Tone", url: "/clock_alarm.mp3" },
    { name: "Soft Beep", url: "/iphone_alarm.mp3" },
    { name: "Classic Alarm", url: "/thailand-eas-alarm-2006-266492.mp3" },
    { name: "Bird Chirp", url: "/wake_up_stand_up.mp3" },
  ];
  const found = sounds.find((s) => s.name === chosen);
  const src = found ? found.url : "/clock_alarm.mp3";
  try {
    stopAlarm();
    const audio = new Audio(src);
    audio.volume = 0.9;
    audio.loop = true;
    audio.play().catch((e) => console.warn("Audio blocked:", e));
    window._alarmAudio = audio;
  } catch (err) {
    console.error("Alarm error:", err);
  }
}

export function stopAlarm() {
  if (window._alarmAudio) {
    window._alarmAudio.pause();
    window._alarmAudio.currentTime = 0;
    window._alarmAudio = null;
  }
}


