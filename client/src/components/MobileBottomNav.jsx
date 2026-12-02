import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Compass, Users, Sparkles, LayoutDashboard } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const MobileBottomNav = () => {
  const location = useLocation();
  const { isLogin, dashboardPath } = useAuth();

  const items = [
    { to: "/", label: "Home", icon: Home },
    { to: "/explore", label: "Explore", icon: Compass },
    { to: "/workers", label: "Workers", icon: Users },
    { to: "/ai-planner", label: "AI Plan", icon: Sparkles },
    { to: isLogin ? dashboardPath : "/booknow", label: isLogin ? "Account" : "Login", icon: LayoutDashboard },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 flex justify-around items-center py-1.5 px-2">
      {items.map((item) => {
        const active = location.pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-semibold ${
              active ? "text-orange-600" : "text-slate-500"
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default MobileBottomNav;
