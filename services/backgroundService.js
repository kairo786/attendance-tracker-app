import { LocalNotifications } from '@capacitor/local-notifications';
import { Geolocation } from '@capacitor/geolocation';
import { App } from '@capacitor/app';

// Helpers (same as before)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
};

const isNearLocation = (current, target, threshold = 100) => {
    const distance = calculateDistance(current.lat, current.lng, target.lat, target.lng);
    return distance <= threshold;
};

const getDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const formatTimePart = (num) => num.toString().padStart(2, '0');

// Find next class and schedule notifications
const updateNextClass = async () => {
    try {
        const dailyRecords = JSON.parse(localStorage.getItem('timetable_daily_records')) || {};
        const today = new Date();
        const todayKey = getDateKey(today);
        const todayClasses = dailyRecords[todayKey] || [];
        
        const currentTime = today.toTimeString().slice(0, 5);
        const nextClass = todayClasses.find(cls => cls.startTime > currentTime);
        
        if (nextClass) {
            localStorage.setItem('next-class', JSON.stringify(nextClass));
            console.log('✅ Next class:', nextClass.classname, nextClass.startTime);
            
            // Schedule notifications for this class
            await scheduleClassNotifications(nextClass);
            
            return nextClass;
        } else {
            console.log('No more classes today');
            return null;
        }
    } catch (error) {
        console.error('Error updating next class:', error);
        return null;
    }
};

// Schedule all notifications for a class
const scheduleClassNotifications = async (classData) => {
    try {
        const minTime = Number(localStorage.getItem('attendance_minTime')) || 10;
        const attendanceTime = Number(localStorage.getItem('atteAC_time')) || 5;
        const [hour, minute] = classData.startTime.split(':').map(Number);
        
        // Cancel old notifications
        await LocalNotifications.cancel({ notifications: [
            { id: 100 }, { id: 101 }, { id: 102 }
        ]});
        
        const notifications = [];
        
        // 1. Alarm notification (before class)
        const alarmTime = new Date();
        alarmTime.setHours(hour);
        alarmTime.setMinutes(minute - minTime);
        alarmTime.setSeconds(0);
        
        if (alarmTime > new Date()) {
            notifications.push({
                id: 100,
                title: '🔔 Class Starting Soon!',
                body: `${classData.classname} starts at ${classData.startTime}`,
                schedule: { at: alarmTime },
                sound: 'default',
                extra: {
                    classname: classData.classname,
                    time: classData.startTime,
                    action: 'open_alarm'
                }
            });
        }
        
        // 2. Attendance check notification (after class starts)
        const attendanceCheckTime = new Date();
        attendanceCheckTime.setHours(hour);
        attendanceCheckTime.setMinutes(minute + attendanceTime);
        attendanceCheckTime.setSeconds(0);
        
        if (attendanceCheckTime > new Date()) {
            notifications.push({
                id: 101,
                title: '📍 Attendance Time',
                body: 'Tap to mark attendance',
                schedule: { at: attendanceCheckTime },
                sound: 'default',
                extra: {
                    classname: classData.classname,
                    time: classData.startTime,
                    action: 'check_attendance'
                }
            });
        }
        
        // Schedule all notifications
        if (notifications.length > 0) {
            await LocalNotifications.schedule({ notifications });
            console.log('📅 Scheduled', notifications.length, 'notifications');
        }
        
    } catch (error) {
        console.error('Error scheduling notifications:', error);
    }
};

// Check attendance
const checkAttendance = async (classData) => {
    try {
        console.log('📍 Checking attendance for:', classData.classname);
        
        const position = await Geolocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: 10000
        });
        
        const currentLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
        };
        
        const existingLHs = JSON.parse(localStorage.getItem('attendance_lhLocations')) || [];
        
        let near = false;
        for (let i = 0; i < existingLHs.length; i++) {
            if (isNearLocation(
                { lat: currentLocation.latitude, lng: currentLocation.longitude }, 
                existingLHs[i]
            )) {
                near = true;
                break;
            }
        }
        
        // Mark attendance (Present if NOT near LH)
        markAttendance(classData, !near);
        
        // Show result notification
        await LocalNotifications.schedule({
            notifications: [{
                id: 102,
                title: near ? '❌ Marked Absent' : '✅ Marked Present',
                body: near ? 'You were at class location' : 'You were not at class',
                schedule: { at: new Date(Date.now() + 1000) },
                sound: 'default'
            }]
        });
        
    } catch (error) {
        console.error('Error checking attendance:', error);
        markAttendance(classData, false);
    }
};

// Mark attendance in localStorage
const markAttendance = (classData, isPresent) => {
    try {
        const today = new Date();
        const todayKey = getDateKey(today);
        
        const dailyRecords = JSON.parse(localStorage.getItem('timetable_daily_records')) || {};
        const todayClasses = [...(dailyRecords[todayKey] || [])];
        
        const updatedClasses = todayClasses.map(cls => {
            if (cls.startTime === classData.startTime && cls.classname === classData.classname) {
                return { ...cls, attendant: isPresent };
            }
            return cls;
        });
        
        dailyRecords[todayKey] = updatedClasses;
        localStorage.setItem('timetable_daily_records', JSON.stringify(dailyRecords));
        
        console.log(`✅ Marked ${classData.classname} as ${isPresent ? 'PRESENT' : 'ABSENT'}`);
        
    } catch (error) {
        console.error('Error marking attendance:', error);
    }
};

// Schedule daily 6 AM update
const scheduleDailyUpdate = async () => {
    try {
        const notifications = [];
        
        // Schedule for next 7 days
        for (let i = 1; i <= 7; i++) {
            const updateTime = new Date();
            updateTime.setDate(updateTime.getDate() + i);
            updateTime.setHours(6, 0, 0, 0);
            
            notifications.push({
                id: 200 + i,
                title: '🌅 Good Morning!',
                body: 'Your timetable is ready',
                schedule: { at: updateTime },
                sound: 'default',
                extra: { action: 'daily_update' }
            });
        }
        
        await LocalNotifications.schedule({ notifications });
        console.log('📅 Scheduled 7 daily updates');
        
    } catch (error) {
        console.error('Error scheduling daily updates:', error);
    }
};

// Initialize background service
export const initializeBackgroundService = async () => {
    try {
        console.log('🚀 Initializing background service...');
        
        // 1. Request permissions
        const notifPerm = await LocalNotifications.requestPermissions();
        console.log('Notification permission:', notifPerm.display);
        
        if (notifPerm.display !== 'granted') {
            alert('Please enable notifications for this app');
            return;
        }
        
        const locPerm = await Geolocation.requestPermissions();
        console.log('Location permission:', locPerm.location);
        
        // 2. Handle notification taps
        await LocalNotifications.addListener('localNotificationActionPerformed', async (notification) => {
            const action = notification.notification.extra?.action;
            const classData = {
                classname: notification.notification.extra?.classname,
                time: notification.notification.extra?.time
            };
            
            console.log('Notification tapped:', action);
            
            if (action === 'open_alarm') {
                // Open alarm page
                window.location.href = `/alarm?classname=${encodeURIComponent(classData.classname)}&time=${encodeURIComponent(classData.time)}`;
            } else if (action === 'check_attendance') {
                // Check attendance
                await checkAttendance(classData);
                // Then open timetable
                setTimeout(() => {
                    window.location.href = '/timetable';
                }, 2000);
            } else if (action === 'daily_update') {
                // Update next class
                await updateNextClass();
            }
        });
        
        // 3. Initial setup
        await updateNextClass();
        
        // 4. Schedule daily updates
        await scheduleDailyUpdate();
        
        console.log('✅ Background service initialized successfully');
        
    } catch (error) {
        console.error('❌ Error initializing background service:', error);
        alert('Failed to initialize background service. Check console.');
    }
};

// Stop service
export const stopBackgroundService = async () => {
    try {
        await LocalNotifications.removeAllListeners();
        await LocalNotifications.cancel({ notifications: [] }); // Cancel all
        console.log('⏹️ Background service stopped');
    } catch (error) {
        console.error('Error stopping background service:', error);
    }
};