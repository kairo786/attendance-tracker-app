// components/BackgroundServiceProvider.jsx
"use client";
import { useEffect } from 'react';
// import { initializeBackgroundService, stopBackgroundMonitoring } from '@/services/backgroundService';
import { initializeBackgroundService } from '@/services/backgroundService';

export default function BackgroundServiceProvider({ children }) {
  // useEffect(() => {
  //   let intervalId;
    
  //   const init = async () => {
  //     console.log('🚀 Background Service Started');
  //     intervalId = await initializeBackgroundService();
  //   };
    
  //   init();
    
  //   return () => {
  //     if (intervalId) {
  //       stopBackgroundMonitoring(intervalId);
  //       console.log('⏹️ Background Service Stopped');
  //     }
  //   };
  // }, []);


  useEffect(() => {
    // Initialize on app start
    initializeBackgroundService();
  }, []);
  
  return <>{children}</>;
}