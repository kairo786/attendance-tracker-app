/* eslint-disable react-hooks/rules-of-hooks */
"use client";
import { useState, useEffect, useCallback, Suspense } from "react";
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import { calculateDistance } from "@/lib/utils";
import { isNearLocation } from "@/lib/location";
import { useRouter } from 'next/navigation';
import { useSearchParams } from "next/navigation";


// 0=Sunday, 1=Mon ... 6=Sat
const defaultTimetable = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

function TimetableContent() {
    // 1. currentDate ko null se initialize karein taki server par static rahe
    const router = useRouter();
    const params = useSearchParams();
    const [currentDate, setCurrentDate] = useState(null);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    const [timetable, setTimetable] = useState(defaultTimetable); // Master template
    const [dailyRecords, setDailyRecords] = useState({}); // { "2025-01-15": { 0: [...], 1: [...] } }
    const [saveMessage, setSaveMessage] = useState(''); // Naya state: Saving feedback ke liye
    const [weekday, setWeekday] = useState();
    const [displayDayIndex, setdisplayDayIndex] = useState();
    const [currentDayindex, setCurrentDayindex] = useState();
    const [currentDateKey, setCurrentDateKey] = useState('');
    const [displayDateKey, setDisplayDateKey] = useState(''); // NEW - Add this
    const [nextclasstime, setnextclasstime] = useState();
    const [nextclassname, setnextclassname] = useState();
    const [AttendanceTime, setAttendanceTime] = useState();
    const [Rmintime, setRmintime] = useState();

    // Helper: Get date string (YYYY-MM-DD)
    const getDateKey = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };


    // Function to show transient save message
    const showSaveMessage = useCallback(() => {
        setSaveMessage('Saved!');
        const timeoutId = setTimeout(() => setSaveMessage(''), 1500);
        return () => clearTimeout(timeoutId);
    }, []);


    //   useEffect(() => {
    //     const time = params.get('time')
    //     const classname = params.get('classname');
    //     if(time && classname){
    //     if(params.length != 0){
    //         console.log('length =' ,params.length);
    //         setTimeout(() => {
    //         setnextclasstime(time);
    //         setnextclassname(classname);
    //         console.log('updated');
    //         console.log(time , classname);
    //         }, 5000);
    //     }
    //     }
    //   }, [params])


    // Initial Load
    useEffect(() => {
        if (typeof window !== "undefined") {
            // Load master timetable
            const savedTimetable = localStorage.getItem("timetable");
            if (savedTimetable) {
                setTimetable(JSON.parse(savedTimetable));
            }

            // Load daily records
            const savedRecords = localStorage.getItem("timetable_daily_records");
            if (savedRecords) {
                setDailyRecords(JSON.parse(savedRecords));
            }

            const mintime = Number(localStorage.getItem("attendance_minTime")||5);
            setRmintime(mintime);
            // console.log("mintime",mintime,mintime+1);

            const m = Number(localStorage.getItem("atteAC_time")) || 5;
            setAttendanceTime(m);
            // console.log("attendence time :",m,m+1);
        }
        setCurrentDate(new Date());
        setCurrentDateKey(getDateKey(new Date()));
        setCurrentDayindex((new Date()).getDay());
        setIsDataLoaded(true);
    }, []);

    // Save master timetable
    useEffect(() => {
        if (isDataLoaded && typeof window !== "undefined") {
            localStorage.setItem("timetable", JSON.stringify(timetable));
        }
    }, [timetable, isDataLoaded]);

    // Save daily records
    useEffect(() => {
        if (isDataLoaded && typeof window !== "undefined") {
            localStorage.setItem("timetable_daily_records", JSON.stringify(dailyRecords));
            showSaveMessage()
        }
    }, [dailyRecords, isDataLoaded, showSaveMessage]);


    // MAIN LOGIC: When date changes, check if today's record exists
    useEffect(() => {
        if (!currentDate || !isDataLoaded) return;

        const dateKey = getDateKey(currentDate);
        // setCurrentDateKey(dateKey);
        setDisplayDateKey(dateKey); // NEW - Add this line
        const dayIndex = currentDate.getDay();
        setWeekday(currentDate.toLocaleDateString(undefined, { weekday: "long" }));
        setdisplayDayIndex(dayIndex);

        // Agar is date ka record nahi hai, to us day ka timetable copy kar do
        if (!dailyRecords[dateKey]) {
            setDailyRecords((prev) => ({
                ...prev,
                [dateKey]: JSON.parse(JSON.stringify(timetable[dayIndex] || [])) // Deep copy of only that day
            }));
        }
    }, [currentDate, timetable, isDataLoaded, dailyRecords]);


    // Get current day's timetable (from dailyRecords)
    const getCurrentDayClasses = () => {
        if (!displayDateKey) return []; // currentDateKey ki jagah displayDateKey
        return dailyRecords[displayDateKey] || []; // currentDateKey ki jagah displayDateKey
    };





    const [a, setA] = useState(true); // morning 6 bje
    const [b, setB] = useState(false); // classtime se 10 min phle
    const [c, setC] = useState(false); // classtime se 30 min bad
    const [d, setD] = useState(false); // classtime se 30 min bad

    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date();
            const hours = now.getHours();
            const minutes = now.getMinutes();

            if (hours === 6 && minutes === 0) {
                setA(false);
                setTimeout(() => {
                    setA(true);
                }, 1000);
            }

            if (nextclasstime) {
                // const match =
                //     now.getHours() === nextclasstime[0] &&
                //     now.getMinutes() === nextclasstime[1]
                // if (match) {
                //     setA(false);
                //     setTimeout(() => {
                //         setA(true);
                //     }, 1000);
                // }

                const currentMinutes = now.getHours() * 60 + now.getMinutes();
                const nextClassMinutes = nextclasstime[0] * 60 + nextclasstime[1];
                const matchB = currentMinutes == (nextClassMinutes - Rmintime);
                // const matchB1 = currentMinutes == (nextClassMinutes - (Rmintime+1));
                if (matchB && !b) {
                    setB(matchB);
                    setTimeout(() => {
                        setB(false);
                    }, 1000);
                }
                else {
                    console.log('matchB', matchB);
                }
                // if(matchB1){
                //     console.log('B1 matched');
                //   setD(true);
                //   setTimeout(() => {
                //     setD(false);
                //   }, 1000);
                // }
                // else{
                //     console.log("hi",nextClassMinutes , (Rmintime+1))
                // }
                const matchC = currentMinutes == (nextClassMinutes + AttendanceTime);
                const matchD = (currentMinutes == (nextClassMinutes + AttendanceTime+1));
                if (matchC && !c) {
                    console.log('cmatched');
                    setC(matchC);
                }
                else {
                    console.log('current minute', currentMinutes, 'next-classminutes', nextClassMinutes + AttendanceTime);
                }
                if (matchD && c) {
                    setC(false);
                    setD(true)
                    setTimeout(() => {
                        setD(false);
                    }, 7000);
                }
                else {
                    console.log('current minute', currentMinutes, 'match D time', nextClassMinutes + AttendanceTime+1);
                }
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [Rmintime, nextclasstime]);


    useEffect(() => {
        if (b && (params.size == 0)) {
            router.push(`/alarm?classname=${encodeURIComponent(nextclassname)}&time=${encodeURIComponent(nextclasstime)}`);
        }
        else {
            console.log(params.size);
        }
    }, [b]);

    useEffect(() => {
        if (d && params.length != 0) {
            console.log('D-triggered');
            router.push('/timetable');
        }
    }, [router, d, params.length])



    // Attendance logic here
    useEffect(() => {
        if (c && params.length != 0) {
            alert('c triggered');
            console.log('c triggered');
            navigator.geolocation.getCurrentPosition((cords) => {
                const a = { latitude: cords.coords.latitude, longitude: cords.coords.longitude };
                const existingLHs = JSON.parse(localStorage.getItem("attendance_lhLocations")) || [];

                console.log(a, existingLHs[0]);

                let near = false;
                for (let i = 0; i < existingLHs.length; i++) {
                    if (isNearLocation({ lat: a.latitude, lng: a.longitude }, existingLHs[i])) {
                        near = true;
                        console.log('banda lh ke near hai');
                        break;
                    }
                }

                if (existingLHs[0]) {
                    const distance = calculateDistance(
                        a.latitude, a.longitude,
                        existingLHs[0].lat, existingLHs[0].lng
                    );
                    console.log("distance:", distance);
                }

                console.log(existingLHs);

                if (!near) {
                    setDailyRecords((prev) => {
                        const classes = [...(prev[currentDateKey] || [])];
                        console.log(classes);
                        const formatTimePart = (num) => num.toString().padStart(2, '0');
                        const updatedClasses = classes.map((cls) => {
                            if (
                                cls.startTime === `${formatTimePart(nextclasstime[0])}:${formatTimePart(nextclasstime[1])}` &&
                                cls.classname === nextclassname
                            ) {
                                return { ...cls, attendant: true };
                            }
                            else {
                                console.log('is class me nhi pakda', cls);
                                console.log(`${nextclasstime[0]}:${nextclasstime[1]}`);
                            }
                            return cls;
                        });
                        return {
                            ...prev,
                            [currentDateKey]: updatedClasses
                        };
                    });
                }
            });
            setTimeout(() => {
                if (params.length != 0) {
                    console.log('D-triggered');
                    window.location.href = '/timetable';
                }
            }, 1000);
        }
    }, [c, currentDateKey, nextclassname, nextclasstime, params.length]);




    // form & modal state
    const initialFormDay = '1'; // Safe default (Monday)
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        day: initialFormDay, // string from select
        classname: "",
        startTime: "",
        endTime: "",
        attendant: false,
    });


    // useEffect(() => {
    //     if (currentDate) {
    //         setWeekday(currentDate.toLocaleDateString(undefined, { weekday: "long" }))
    //         setdisplayDayIndex(currentDate.getDay()); // 0..6
    //         if (weekday) console.log(weekday);
    //         if (displayDayIndex) console.log(displayDayIndex);
    //     }
    // }, [currentDate, displayDayIndex, weekday])


    useEffect(() => {
        const timeout = setTimeout(() => {
            if (d || a) {
                if (d) console.log('i triggered because D');
                if (a) console.log('i triggered because a', d);

                const todayClasses = dailyRecords[displayDateKey] || [];
                console.log('today classes:',todayClasses);
                const now = new Date();
                const currentTime = now.toTimeString().slice(0, 5);
                const nextClass = todayClasses.find(
                    (cls) => cls.startTime > currentTime
                );

                if (nextClass) {
                    localStorage.setItem("next-class", JSON.stringify(nextClass));
                    console.log("Next class starts at:", nextClass.startTime);
                    console.log("Class name:", nextClass.classname);
                    setnextclasstime(nextClass.startTime.split(":").map(Number));
                    setnextclassname(nextClass.classname);
                } else {
                    console.log("No more classes today 🎉");
                    setnextclassname('');
                    setnextclasstime('');
                }
            }
        }, 2000);
        // Cleanup
        return () => clearTimeout(timeout);
    }, [d, a, dailyRecords, displayDateKey]);





    if (!currentDate || !isDataLoaded) {
        return (
            <div className="flex justify-center items-center h-screen bg-gray-50">
                <p className="text-lg text-gray-600">Loading Timetable data...</p>
            </div>
        );
    }

    // helpers to navigate days (top selector)
    const prevDay = () =>
        setCurrentDate((p) => new Date(p.getFullYear(), p.getMonth(), p.getDate() - 1));
    const nextDay = () =>
        setCurrentDate((p) => new Date(p.getFullYear(), p.getMonth(), p.getDate() + 1));

    // Date calculations now run only when currentDate is a valid Date object
    const formattedDate = currentDate.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    });





    // form input handler
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = (e) => {
        if (e) e.preventDefault();

        const targetDay = parseInt(formData.day, 10);
        const entry = {
            classname: formData.classname.trim(),
            startTime: formData.startTime,
            endTime: formData.endTime,
            attendant: !!formData.attendant,
        };

        // 1. Master timetable me add karo
        setTimetable((prev) => {
            const updatedDayEntries = [...(prev[targetDay] || []), entry];
            updatedDayEntries.sort((a, b) => {
                if (a.startTime < b.startTime) return -1;
                if (a.startTime > b.startTime) return 1;
                return 0;
            });
            return {
                ...prev,
                [targetDay]: updatedDayEntries,
            };
        });

        // 2. Agar current date aur target day same hai, to daily record me bhi add karo
        if (currentDayindex === targetDay) {
            setDailyRecords((prev) => {
                const currentClasses = [...(prev[currentDateKey] || []), entry];
                currentClasses.sort((a, b) => {
                    if (a.startTime < b.startTime) return -1;
                    if (a.startTime > b.startTime) return 1;
                    return 0;
                });
                return {
                    ...prev,
                    [currentDateKey]: currentClasses
                };
            });
        }

        showSaveMessage();

        setFormData({
            day: initialFormDay,
            classname: "",
            startTime: "",
            endTime: "",
            attendant: false,
        });
        setShowForm(false);
    };


    // // toggle attendant for a specific entry
    // const toggleAttendant = (dayIdx, idx) => {
    //     setTimetable((prev) => {
    //         const dayArr = [...(prev[dayIdx] || [])];
    //         // bounds check aur data ki maujoodgi sunishchit karna
    //         if (dayArr[idx]) {
    //             dayArr[idx] = { ...dayArr[idx], attendant: !dayArr[idx].attendant };
    //         }
    //         return { ...prev, [dayIdx]: dayArr };
    //     });
    // };


    // Toggle attendance (only in dailyRecords for current date) // pichle days ka attendance bhi toggle karna hai
    const toggleAttendant = (idx) => {
        setDailyRecords((prev) => {
            const classes = [...(prev[displayDateKey] || [])]; // currentDateKey ki jagah displayDateKey
            if (classes[idx]) {
                classes[idx] = { ...classes[idx], attendant: !classes[idx].attendant };
            }
            return {
                ...prev,
                [displayDateKey]: classes // currentDateKey ki jagah displayDateKey
            };
        });
    };


    // Remove entry (from both timetable and dailyRecords)
    const removeEntry = (idx) => {
        if (!confirm('Do you really want to delete?')) return;

        const classToRemove = getCurrentDayClasses()[idx];

        // 1. Master timetable se remove karo
        setTimetable((prev) => {
            const dayArr = [...(prev[displayDayIndex] || [])];
            const removeIndex = dayArr.findIndex(
                cls => cls.classname === classToRemove.classname &&
                    cls.startTime === classToRemove.startTime
            );
            if (removeIndex !== -1) {
                dayArr.splice(removeIndex, 1);
            }
            return { ...prev, [displayDayIndex]: dayArr };
        });

        // 2. Daily records se remove karo
        setDailyRecords((prev) => {
            const classes = [...(prev[displayDateKey] || [])]; // currentDateKey ki jagah displayDateKey
            classes.splice(idx, 1);
            return {
                ...prev,
                [displayDateKey]: classes // currentDateKey ki jagah displayDateKey
            };
        });
    };

    const handlealarm = () => {
        console.log('ho', new Date().toLocaleTimeString())
        //   playAlarm();
    }




    return (
        // <div className="min-h-screen bg-gray-50 p-4 pt-12 relative font-sans">

        //     {/* Save Confirmation Message */}
        //     {saveMessage && (
        //         <div className="fixed top-2 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded-lg shadow-xl z-50 transition-opacity duration-300 animate-bounce">
        //             {saveMessage}
        //         </div>
        //     )}

        //     {/* Top date selector */}
        //     <div className="flex items-center justify-between bg-white shadow-xl w-full max-w-lg mx-auto rounded-xl p-4 sticky top-0 z-10 border-b-4 border-blue-500/50">
        //         <button
        //             onClick={prevDay}
        //             className="p-2 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition duration-150 shadow-md"
        //             aria-label="Previous Day"
        //         >
        //             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        //                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        //             </svg>
        //         </button>
        //         <div className="text-center">
        //             <div className="text-sm text-gray-500 font-semibold">{weekday}</div>
        //             <div className="text-2xl font-extrabold text-gray-800">{formattedDate}</div>
        //         </div>
        //         <button
        //             onClick={nextDay}
        //             className="p-2 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition duration-150 shadow-md"
        //             aria-label="Next Day"
        //         >
        //             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        //                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        //             </svg>
        //         </button>
        //     </div>

        //     {/* Fixed Add button (Mobile-optimized FAB) */}
        //     <button
        //         onClick={() => {
        //             setShowForm(true);
        //             setFormData(prev => ({ // Form kholne par default day set karna
        //                 ...prev,
        //                 day: String(displayDayIndex === 0 ? 1 : displayDayIndex), // Current day (Mon-Sat) par map karein
        //             }));
        //         }}
        //         // FAB positioned higher (bottom-16) and centered (left-1/2 transform -translate-x-1/2)
        //         className="fixed bottom-40 left-9/12  transform -translate-x-1/2 bg-blue-600 text-white w-20 h-20 rounded-full shadow-lg hover:bg-blue-700 transition duration-300 flex items-center justify-center z-20 hover:scale-110"
        //         aria-label="Add new timetable entry"
        //     >
        //         <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        //             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        //         </svg>
        //     </button>

        //     {/* Modal form */}
        //     {showForm && (
        //         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        //             <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-2xl w-full max-w-sm space-y-4 border-t-4 border-blue-500">
        //                 <h3 className="text-2xl font-bold text-gray-800">Add Class Entry</h3>

        //                 <div>
        //                     <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
        //                     <select name="day" value={formData.day} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm">
        //                         <option value={0}>Sunday</option>
        //                         <option value={1}>Monday</option>
        //                         <option value={2}>Tuesday</option>
        //                         <option value={3}>Wednesday</option>
        //                         <option value={4}>Thursday</option>
        //                         <option value={5}>Friday</option>
        //                         <option value={6}>Saturday</option>
        //                         {/* Sunday (0) excluded because it's usually off, but can be added if needed */}
        //                     </select>
        //                 </div>

        //                 <div>
        //                     <label className="block text-sm font-medium text-gray-700 mb-1">Class Name</label>
        //                     <input type="text" name="classname" value={formData.classname} onChange={handleChange} required className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm" placeholder="e.g., Data Structures" />
        //                 </div>

        //                 <div className="flex space-x-3">
        //                     <div className="flex-1">
        //                         <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
        //                         <input type="time" name="startTime" value={formData.startTime} onChange={handleChange} required className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm" />
        //                     </div>
        //                     <div className="flex-1">
        //                         <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
        //                         <input type="time" name="endTime" value={formData.endTime} onChange={handleChange} required className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm" />
        //                     </div>
        //                 </div>

        //                 <div className="flex items-center space-x-2 pt-2">
        //                     <input id="attendant-checkbox" type="checkbox" name="attendant" checked={formData.attendant} onChange={handleChange} className="w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500" />
        //                     <label htmlFor="attendant-checkbox" className="text-base text-gray-700 font-medium">Attendant</label>
        //                 </div>

        //                 <div className="flex justify-end space-x-3 pt-4">
        //                     <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition shadow-sm">Cancel</button>
        //                     <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition shadow-md">Add Class</button>
        //                 </div>
        //             </form>
        //         </div>
        //     )}

        //     {/* Display current day's timetable */}
        //     <div className="mt-8 max-w-lg mx-auto">
        //         <h3 className="text-xl font-bold text-gray-700 mb-4">{weekday}&apos;s Schedule</h3>

        //         <ul className="space-y-4 pb-20"> {/* Niche extra padding diya gaya hai */}
        //             {(timetable[displayDayIndex] || []).map((item, idx) => (
        //                 <li key={idx} className={`p-4 rounded-xl shadow-lg transition-all duration-300 ${item.attendant ? 'bg-green-100 border-l-4 border-green-500' : 'bg-white border-l-4 border-red-500'}`}>
        //                     <div className="flex justify-between items-start">
        //                         <div>
        //                             <div className="text-xl font-bold text-gray-800">{item.classname}</div>
        //                             <div className="text-sm text-gray-600 mt-1">
        //                                 <span className="font-semibold">Time:</span> {item.startTime} - {item.endTime}
        //                             </div>
        //                             <div className="text-xs font-semibold mt-2 px-2 py-0.5 rounded-full inline-block"
        //                                 style={{ backgroundColor: item.attendant ? '#4ade80' : '#f87171', color: 'white' }}>
        //                                 {item.attendant ? "Present" : "Absent"}
        //                             </div>
        //                         </div>
        //                         <div className="flex flex-col space-y-1">
        //                             <button
        //                                 onClick={() => toggleAttendant(displayDayIndex, idx)}
        //                                 className="text-xs px-3 py-1 bg-yellow-400 text-yellow-900 font-medium rounded-lg hover:bg-yellow-500 transition shadow-sm"
        //                                 aria-label={`Toggle attendance for ${item.classname}`}
        //                             >
        //                                 Toggle Status
        //                             </button>
        //                             <button
        //                                 onClick={() => removeEntry(displayDayIndex, idx)}
        //                                 className="text-xs px-3 py-1 bg-red-400 text-white font-medium rounded-lg hover:bg-red-500 transition shadow-sm"
        //                                 aria-label={`Delete ${item.classname}`}
        //                             >
        //                                 Delete
        //                             </button>
        //                         </div>
        //                     </div>
        //                 </li>
        //             ))}

        //             {(timetable[displayDayIndex] || []).length === 0 && (
        //                 <li className="text-center p-8 bg-white rounded-xl shadow-md border-t-2 border-gray-200">
        //                     <div className="w-full max-w-xs h-48 mx-auto flex flex-col items-center justify-center text-blue-400">
        //                         <DotLottieReact
        //                             src="https://lottie.host/53e09ff0-1016-4486-b150-c8fbc8f60d23/iQhx8Nnuhv.lottie"
        //                             loop
        //                             autoplay
        //                         />
        //                     </div>
        //                     <span className="text-gray-500 font-medium mt-4 block">No classes scheduled for {weekday}. Tap &apos;+&apos; to add one!</span>
        //                 </li>
        //             )}
        //         </ul>
        //     </div>

        //     <button onClick={handlealarm}>click</button>
        // </div>

        <div className="min-h-screen bg-gray-50 p-4 pt-12 relative font-sans">

            {/* Save Confirmation Message */}
            {saveMessage && (
                <div className="fixed top-2 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-4 py-2 rounded-lg shadow-xl z-50 transition-opacity duration-300 animate-bounce">
                    {saveMessage}
                </div>
            )}

            {/* Top date selector */}
            <div className="flex items-center justify-between bg-white shadow-xl w-full max-w-lg mx-auto rounded-xl p-4 sticky top-0 z-10 border-b-4 border-blue-500/50">
                <button
                    onClick={prevDay}
                    className="p-2 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition duration-150 shadow-md"
                    aria-label="Previous Day"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <div className="text-center">
                    <div className="text-sm text-gray-500 font-semibold">{weekday}</div>
                    <div className="text-2xl font-extrabold text-gray-800">{formattedDate}</div>
                    <div className="text-xs text-gray-400 mt-1">Date Key: {currentDateKey}</div>
                </div>
                <button
                    onClick={nextDay}
                    className="p-2 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition duration-150 shadow-md"
                    aria-label="Next Day"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            </div>

            {/* Fixed Add button */}
            <button
                onClick={() => {
                    setShowForm(true);
                    setFormData(prev => ({
                        ...prev,
                        day: String(displayDayIndex === 0 ? 1 : displayDayIndex),
                    }));
                }}
                className="fixed bottom-40 left-9/12 transform -translate-x-1/2 bg-blue-600 text-white w-20 h-20 rounded-full shadow-lg hover:bg-blue-700 transition duration-300 flex items-center justify-center z-20 hover:scale-110"
                aria-label="Add new timetable entry"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
            </button>

            {/* Modal form */}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white p-6 rounded-xl shadow-2xl w-full max-w-sm space-y-4 border-t-4 border-blue-500">
                        <h3 className="text-2xl font-bold text-gray-800">Add Class Entry</h3>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
                            <select name="day" value={formData.day} onChange={handleChange} className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm">
                                <option value={0}>Sunday</option>
                                <option value={1}>Monday</option>
                                <option value={2}>Tuesday</option>
                                <option value={3}>Wednesday</option>
                                <option value={4}>Thursday</option>
                                <option value={5}>Friday</option>
                                <option value={6}>Saturday</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Class Name</label>
                            <input type="text" name="classname" value={formData.classname} onChange={handleChange} required className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm" placeholder="e.g., Data Structures" />
                        </div>

                        <div className="flex space-x-3">
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                                <input type="time" name="startTime" value={formData.startTime} onChange={handleChange} required className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm" />
                            </div>
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                                <input type="time" name="endTime" value={formData.endTime} onChange={handleChange} required className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm" />
                            </div>
                        </div>

                        <div className="flex items-center space-x-2 pt-2">
                            <input id="attendant-checkbox" type="checkbox" name="attendant" checked={formData.attendant} onChange={handleChange} className="w-5 h-5 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500" />
                            <label htmlFor="attendant-checkbox" className="text-base text-gray-700 font-medium">Attendant</label>
                        </div>

                        <div className="flex justify-end space-x-3 pt-4">
                            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition shadow-sm">Cancel</button>
                            <button type="button" onClick={handleSubmit} className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition shadow-md">Add Class</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Display current day's timetable */}
            <div className="mt-8 max-w-lg mx-auto">
                <h3 className="text-xl font-bold text-gray-700 mb-4">{weekday}&apos;s Schedule</h3>

                <ul className="space-y-4 pb-20">
                    {getCurrentDayClasses().map((item, idx) => (
                        <li key={idx} className={`p-4 rounded-xl shadow-lg transition-all duration-300 ${item.attendant ? 'bg-green-100 border-l-4 border-green-500' : 'bg-white border-l-4 border-red-500'}`}>
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="text-xl font-bold text-gray-800">{item.classname}</div>
                                    <div className="text-sm text-gray-600 mt-1">
                                        <span className="font-semibold">Time:</span> {item.startTime} - {item.endTime}
                                    </div>
                                    <div className="text-xs font-semibold mt-2 px-2 py-0.5 rounded-full inline-block"
                                        style={{ backgroundColor: item.attendant ? '#4ade80' : '#f87171', color: 'white' }}>
                                        {item.attendant ? "Present" : "Absent"}
                                    </div>
                                </div>
                                <div className="flex flex-col space-y-1">
                                    <button
                                        onClick={() => toggleAttendant(idx)}
                                        className="text-xs px-3 py-1 bg-yellow-400 text-yellow-900 font-medium rounded-lg hover:bg-yellow-500 transition shadow-sm"
                                        aria-label={`Toggle attendance for ${item.classname}`}
                                    >
                                        Toggle Status
                                    </button>
                                    <button
                                        onClick={() => removeEntry(idx)}
                                        className="text-xs px-3 py-1 bg-red-400 text-white font-medium rounded-lg hover:bg-red-500 transition shadow-sm"
                                        aria-label={`Delete ${item.classname}`}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </li>
                    ))}

                    {getCurrentDayClasses().length === 0 && (
                        <li className="text-center p-8 bg-white rounded-xl shadow-md border-t-2 border-gray-200">
                            <div className="w-full max-w-xs h-48 mx-auto flex flex-col items-center justify-center text-blue-400">
                                <DotLottieReact
                                    src="https://lottie.host/53e09ff0-1016-4486-b150-c8fbc8f60d23/iQhx8Nnuhv.lottie"
                                    loop
                                    autoplay
                                />
                            </div>
                            <span className="text-gray-500 font-medium mt-4 block">No classes scheduled for {weekday}. Tap &apos;+&apos; to add one!</span>
                        </li>
                    )}
                </ul>
            </div>
            <button onClick={handlealarm}>click</button>
        </div>
    );
}

// Wrapper component with Suspense
export default function TopDateSelectorWithTimetable() {
    return (
        <Suspense fallback={
            <div className="flex justify-center items-center h-screen bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-500 mx-auto mb-4"></div>
                    <p className="text-lg text-gray-600">Loading Timetable...</p>
                </div>
            </div>
        }>
            <TimetableContent />
        </Suspense>
    );
}