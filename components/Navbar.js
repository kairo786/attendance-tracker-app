// components/Navbar.js
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Importing icons
import { FaHome, FaCalendarCheck, FaClock, FaMapMarkedAlt, FaCog } from "react-icons/fa";

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // Define menu items
  const menuItems = [
    { name: "Dashboard", href: "/", icon: <FaHome /> },
    { name: "Timetable", href: "/timetable", icon: <FaClock /> },
    { name: "Attendance", href: "/attendance", icon: <FaCalendarCheck /> },
    { name: "Map", href: "/map", icon: <FaMapMarkedAlt /> },
    { name: "Settings", href: "/settings", icon: <FaCog /> },
  ];

  return (
    <nav className="bg-blue-700 text-white shadow-lg md:flex md:items-center md:justify-between px-6 py-3 fixed bottom-0 md:static w-full md:w-auto z-50">
      {/* Logo / Title for desktop */}
      <h1 className="hidden md:block font-semibold text-lg">📍 Smart Attendance</h1>

      {/* Desktop Menu */}
      <ul className="hidden md:flex md:space-x-6">
        {menuItems.map((item) => (
          <li key={item.name}>
            <Link
              href={item.href}
              className={`flex items-center gap-2 px-3 py-2 rounded-md transition-all duration-200 ${
                pathname === item.href
                  ? "bg-amber-300 text-blue-800 font-semibold"
                  : "hover:bg-amber-200"
              }`}
            >
              {item.icon}
              {item.name}
            </Link>
          </li>
        ))}
      </ul>

      {/* Mobile Footer Menu */}
      <ul className="flex justify-around items-center w-full md:hidden">
        {menuItems.map((item) => (
          <li key={item.name} className="flex-1">
            <Link
              href={item.href}
              className={`flex flex-col items-center justify-center py-2 transition-all duration-200 ${
                pathname === item.href
                  ? "text-amber-300 border-t-4 border-amber-300 bg-blue-800"
                  : "hover:text-amber-200"
              }`}
            >
              <div className="text-xl">{item.icon}</div>
              <span className="text-xs">{item.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
