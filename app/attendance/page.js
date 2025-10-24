"use client"
import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

export default function AttendancePage() {
    const [dailyRecords, setDailyRecords] = useState({});
    const [attendanceStats, setAttendanceStats] = useState([]);
    const [overallPercentage, setOverallPercentage] = useState(0);
    const [searchTerm, setSearchTerm] = useState("");
    const [sortBy, setSortBy] = useState("name"); // name, percentage, present, absent
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Load data from localStorage
        const records = localStorage.getItem("timetable_daily_records");
        if (records) {
            const parsedRecords = JSON.parse(records);
            console.log(parsedRecords);
            setDailyRecords(parsedRecords);
            calculateAttendance(parsedRecords);
        }
        setIsLoading(false);
    }, []);

    const calculateClassDuration = (startTime, endTime) => {
        const [startHour, startMin] = startTime.split(":").map(Number);
        const [endHour, endMin] = endTime.split(":").map(Number);
        
        let totalMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);
        
        // Handle overnight classes
        if (totalMinutes < 0) {
            totalMinutes += 24 * 60;
        }
        
        // Convert to attendance points (1 point = 60 minutes)
        return totalMinutes / 60;
    };

    const calculateAttendance = (records) => {
        const classMap = {};
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Process all records up to today
        Object.keys(records).forEach(dateKey => {
            const recordDate = new Date(dateKey);
            recordDate.setHours(0, 0, 0, 0);

            // Only process dates up to today
            if (recordDate <= today) {
                const classes = records[dateKey];
                
                classes.forEach(cls => {
                    const className = cls.classname.toLowerCase().trim();
                    const duration = calculateClassDuration(cls.startTime, cls.endTime);
                    
                    if (!classMap[className]) {
                        classMap[className] = {
                            name: cls.classname,
                            totalClasses: 0,
                            attendedClasses: 0,
                            totalPoints: 0,
                            attendedPoints: 0
                        };
                    }
                    
                    classMap[className].totalPoints += duration;
                    
                    if (cls.attendant) {
                        classMap[className].attendedPoints += duration;
                    }
                });
            }
        });

        // Convert to array and calculate percentages
        const statsArray = Object.values(classMap).map(stat => {
            const percentage = stat.totalPoints > 0 
                ? (stat.attendedPoints / stat.totalPoints) * 100 
                : 0;
            
            // Calculate classes needed for 75%
            let classesNeeded = 0;
            if (percentage < 75) {
                // Formula: (attended + x) / (total + x) = 0.75
                // Solving: attended + x = 0.75 * (total + x)
                // x = (0.75 * total - attended) / 0.25
                classesNeeded = Math.ceil((0.75 * stat.totalPoints - stat.attendedPoints) / 0.25);
            }
            
            return {
                ...stat,
                percentage: percentage,
                classesNeeded: classesNeeded
            };
        });

        // Calculate overall percentage
        const totalPoints = statsArray.reduce((sum, stat) => sum + stat.totalPoints, 0);
        const totalAttended = statsArray.reduce((sum, stat) => sum + stat.attendedPoints, 0);
        const overall = totalPoints > 0 ? (totalAttended / totalPoints) * 100 : 0;

        setAttendanceStats(statsArray);
        setOverallPercentage(overall);
    };

    const filteredStats = attendanceStats
        .filter(stat => stat.name.toLowerCase().includes(searchTerm.toLowerCase()))
        .sort((a, b) => {
            switch(sortBy) {
                case "name":
                    return a.name.localeCompare(b.name);
                case "percentage":
                    return b.percentage - a.percentage;
                case "present":
                    return b.attendedPoints - a.attendedPoints;
                case "absent":
                    return (b.totalPoints - b.attendedPoints) - (a.totalPoints - a.attendedPoints);
                default:
                    return 0;
            }
        });

    const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899'];

    const pieData = filteredStats.map(stat => ({
        name: stat.name,
        value: stat.attendedPoints
    }));

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-lg text-gray-700 font-semibold">Loading Attendance Data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 pb-20">
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6 shadow-2xl sticky top-0 z-10">
                <h1 className="text-3xl font-bold mb-2">📊 Attendance Tracker</h1>
                <p className="text-indigo-100 text-sm">Track your class attendance and performance</p>
            </div>

            {/* Overall Stats Card */}
            <div className="p-4 max-w-6xl mx-auto">
                <div className="bg-white rounded-2xl shadow-xl p-6 mb-6 border-l-4 border-indigo-500">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-2xl font-bold text-gray-800">Overall Attendance</h2>
                        <div className={`text-4xl font-bold ${overallPercentage >= 75 ? 'text-green-500' : 'text-red-500'}`}>
                            {overallPercentage.toFixed(1)}%
                        </div>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="w-full bg-gray-200 rounded-full h-4 mb-4 overflow-hidden">
                        <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                                overallPercentage >= 75 ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-gradient-to-r from-red-400 to-red-600'
                            }`}
                            style={{ width: `${Math.min(overallPercentage, 100)}%` }}
                        ></div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mt-4">
                        <div className="bg-green-50 p-4 rounded-xl border border-green-200">
                            <p className="text-green-600 text-sm font-semibold mb-1">Total Attended</p>
                            <p className="text-2xl font-bold text-green-700">
                                {attendanceStats.reduce((sum, stat) => sum + stat.attendedPoints, 0).toFixed(1)} hrs
                            </p>
                        </div>
                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                            <p className="text-blue-600 text-sm font-semibold mb-1">Total Classes</p>
                            <p className="text-2xl font-bold text-blue-700">
                                {attendanceStats.reduce((sum, stat) => sum + stat.totalPoints, 0).toFixed(1)} hrs
                            </p>
                        </div>
                    </div>
                </div>

                {/* Search and Sort */}
                <div className="bg-white rounded-2xl shadow-xl p-4 mb-6">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="🔍 Search classes..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none transition"
                            />
                        </div>
                        <div>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none transition bg-white"
                            >
                                <option value="name">Sort by Name</option>
                                <option value="percentage">Sort by Percentage</option>
                                <option value="present">Sort by Present</option>
                                <option value="absent">Sort by Absent</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Charts Section */}
                {filteredStats.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                        {/* Bar Chart */}
                        <div className="bg-white rounded-2xl shadow-xl p-6">
                            <h3 className="text-xl font-bold text-gray-800 mb-4">📈 Attendance by Class</h3>
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={filteredStats}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                    <XAxis 
                                        dataKey="name" 
                                        angle={-45} 
                                        textAnchor="end" 
                                        height={100}
                                        tick={{ fontSize: 12 }}
                                    />
                                    <YAxis tick={{ fontSize: 12 }} />
                                    <Tooltip 
                                        contentStyle={{ 
                                            backgroundColor: '#fff', 
                                            border: '2px solid #e5e7eb',
                                            borderRadius: '12px',
                                            padding: '12px'
                                        }}
                                        formatter={(value) => `${value.toFixed(1)}%`}
                                    />
                                    <Bar dataKey="percentage" fill="#6366f1" radius={[8, 8, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Pie Chart */}
                        <div className="bg-white rounded-2xl shadow-xl p-6">
                            <h3 className="text-xl font-bold text-gray-800 mb-4">🥧 Hours Distribution</h3>
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        cx="50%"
                                        cy="50%"
                                        labelLine={false}
                                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                        outerRadius={80}
                                        fill="#8884d8"
                                        dataKey="value"
                                    >
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip 
                                        formatter={(value) => `${value.toFixed(1)} hrs`}
                                        contentStyle={{ 
                                            backgroundColor: '#fff', 
                                            border: '2px solid #e5e7eb',
                                            borderRadius: '12px'
                                        }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                {/* Individual Class Cards */}
                <div className="space-y-4">
                    {filteredStats.length === 0 ? (
                        <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
                            <div className="text-6xl mb-4">📚</div>
                            <h3 className="text-2xl font-bold text-gray-800 mb-2">No Classes Found</h3>
                            <p className="text-gray-500">Start adding classes to track your attendance!</p>
                        </div>
                    ) : (
                        filteredStats.map((stat, index) => (
                            <div 
                                key={index}
                                className={`bg-white rounded-2xl shadow-lg p-5 border-l-4 transition-all duration-300 hover:shadow-2xl hover:scale-[1.02] ${
                                    stat.percentage >= 75 ? 'border-green-500' : 'border-red-500'
                                }`}
                            >
                                <div className="flex justify-between items-start mb-3">
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-800 mb-1">{stat.name}</h3>
                                        <p className="text-sm text-gray-500">
                                            {stat.attendedPoints.toFixed(1)} / {stat.totalPoints.toFixed(1)} hours attended
                                        </p>
                                    </div>
                                    <div className={`text-3xl font-bold ${
                                        stat.percentage >= 75 ? 'text-green-500' : 'text-red-500'
                                    }`}>
                                        {stat.percentage.toFixed(1)}%
                                    </div>
                                </div>

                                {/* Progress Bar */}
                                <div className="w-full bg-gray-200 rounded-full h-3 mb-4 overflow-hidden">
                                    <div 
                                        className={`h-full rounded-full transition-all duration-500 ${
                                            stat.percentage >= 75 
                                                ? 'bg-gradient-to-r from-green-400 to-green-600' 
                                                : 'bg-gradient-to-r from-red-400 to-red-600'
                                        }`}
                                        style={{ width: `${Math.min(stat.percentage, 100)}%` }}
                                    ></div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-green-50 p-3 rounded-xl">
                                        <p className="text-xs text-green-600 font-semibold mb-1">Present</p>
                                        <p className="text-lg font-bold text-green-700">{stat.attendedPoints.toFixed(1)} hrs</p>
                                    </div>
                                    <div className="bg-red-50 p-3 rounded-xl">
                                        <p className="text-xs text-red-600 font-semibold mb-1">Absent</p>
                                        <p className="text-lg font-bold text-red-700">
                                            {(stat.totalPoints - stat.attendedPoints).toFixed(1)} hrs
                                        </p>
                                    </div>
                                </div>

                                {/* Warning for low attendance */}
                                {stat.percentage < 75 && (
                                    <div className="mt-4 bg-yellow-50 border-l-4 border-yellow-400 p-3 rounded-r-xl">
                                        <div className="flex items-start">
                                            <span className="text-2xl mr-2">⚠️</span>
                                            <div>
                                                <p className="text-sm font-bold text-yellow-800 mb-1">
                                                    Attendance Below 75%
                                                </p>
                                                <p className="text-xs text-yellow-700">
                                                    You need to attend <span className="font-bold">{stat.classesNeeded}</span> more hour(s) 
                                                    of classes to reach 75% attendance.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Success message for good attendance */}
                                {stat.percentage >= 75 && (
                                    <div className="mt-4 bg-green-50 border-l-4 border-green-400 p-3 rounded-r-xl">
                                        <div className="flex items-center">
                                            <span className="text-2xl mr-2">✅</span>
                                            <p className="text-sm font-bold text-green-800">
                                                Great job! Your attendance is above 75%
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}