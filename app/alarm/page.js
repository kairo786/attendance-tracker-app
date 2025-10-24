'use client';
import { useEffect, useRef, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { playAlarm, stopAlarm } from '@/lib/notifications';

function AlarmContent() {
  const router = useRouter();
  const params = useSearchParams();
  const classname = params.get('classname') || 'Upcoming Class';
  const time = params.get('time') || '';
  const [mode, setMode] = useState('ringing');
  const [message, setMessage] = useState('Swipe → Stop | Swipe ← Snooze');
  const [countdown, setCountdown] = useState(120);
  const touchStart = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    playAlarm();
    return () => {
      stopAlarm();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleTouchStart = (e) => {
    touchStart.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    const diff = e.changedTouches[0].clientX - touchStart.current;
    if (diff > 80 && mode === 'ringing') handleStop();
    else if (diff < -80 && mode === 'ringing') handleSnooze();
  };

  const handleSnooze = () => {
    stopAlarm();
    setMode('snoozed');
    setMessage('😴 Snoozing for 2 minutes...');
    setCountdown(120);

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          playAlarm();
          setMode('ringing');
          setMessage('Swipe → Stop | Swipe ← Snooze');
          return 120;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleStop = () => {
    stopAlarm();
    setMessage('Alarm stopped ✅');
    sessionStorage.setItem('from-alarm', 'true')
    setTimeout(() => {
      router.push(`/timetable?classname=${(classname)}&time=${(time)}`);
    }, 1500);
  };

  const handleCancelSnooze = () => {
    clearInterval(timerRef.current);
    setCountdown(120);
    playAlarm();
    setMode('ringing');
    setMessage('Swipe → Stop | Swipe ← Snooze');
  };

  return (
    <div
      className={`flex flex-col items-center justify-center h-screen w-screen text-white text-center select-none transition-all duration-700 ${
        mode === 'ringing'
          ? 'bg-gradient-to-br from-indigo-600 to-purple-700'
          : 'bg-gradient-to-br from-gray-800 to-gray-900'
      }`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <h1 className="text-5xl font-bold mb-2">⏰ {classname}</h1>
      <p className="text-2xl mb-10">Starts at {time}</p>

      <div className="relative w-64 h-64 rounded-full bg-white/20 flex items-center justify-center mb-8">
        {mode === 'ringing' && (
          <div className="absolute animate-ping w-64 h-64 rounded-full bg-white/30" />
        )}
        <div className="text-5xl font-semibold">
          {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>

      <p className="text-lg mb-6">{message}</p>

      {mode === 'ringing' ? (
        <div className="flex gap-8">
          <button
            onClick={handleStop}
            className="bg-red-600 hover:bg-red-700 text-white text-xl px-6 py-3 rounded-lg shadow-lg transition"
          >
            Stop
          </button>
          <button
            onClick={handleSnooze}
            className="bg-yellow-400 hover:bg-yellow-500 text-black text-xl px-6 py-3 rounded-lg shadow-lg transition"
          >
            Snooze
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <p className="text-4xl font-semibold mb-4">😴 Snoozing...</p>
          <p className="text-2xl mb-6">
            Ringing again in{' '}
            <span className="font-bold text-yellow-400">{countdown}s</span>
          </p>
          <button
            onClick={handleCancelSnooze}
            className="bg-red-500 hover:bg-red-600 text-white text-xl px-6 py-3 rounded-lg shadow-lg transition"
          >
            Cancel Snooze
          </button>
        </div>
      )}
    </div>
  );
}

export default function AlarmPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-indigo-600">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-white"></div>
      </div>
    }>
      <AlarmContent />
    </Suspense>
  );
}