import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { Menu, X, Globe, Sparkles, User, LogOut } from "lucide-react";

const Navbar = () => {
  const { isLogin, user, logout, dashboardPath } = useAuth();
  const { lang, toggleLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks = [
    { to: "/", label: t.navHome },
    { to: "/explore", label: t.navExplore },
    { to: "/workers", label: t.navWorkers },
    { to: "/rfq", label: "Get Quotes" },
    { to: "/ai-planner", label: t.navAIPlanner },
    { to: "/become-vendor", label: t.navBecomeVendor },
  ];

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    navigate("/");
  };

  const prefetchRoute = (path) => {
    if (path === "/explore") import("../pages/Marketplace");
    else if (path === "/workers") import("../pages/FindWorkers");
    else if (path === "/rfq") import("../pages/RFQMarketplace");
    else if (path === "/ai-planner") import("../pages/AIPlanner");
    else if (path === "/become-vendor") import("../pages/BecomeVendor");
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-orange-100 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <span className="w-9 h-9 rounded-lg bg-orange-600 text-white flex items-center justify-center font-bold shadow-xs">
            <Sparkles className="w-5 h-5" />
          </span>
          <div className="leading-tight">
            <span className="font-bold text-lg text-slate-900 block">{t.brandName}</span>
            <span className="text-[11px] text-orange-700 font-medium block">{t.brandTag}</span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-700">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onMouseEnter={() => prefetchRoute(item.to)}
              onFocus={() => prefetchRoute(item.to)}
              className={`hover:text-orange-600 transition-colors whitespace-nowrap ${
                location.pathname === item.to ? "text-orange-600 font-semibold" : ""
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => toggleLanguage()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:border-orange-200 transition"
            title="Switch Language (English / हिंदी)"
          >
            <Globe className="w-3.5 h-3.5 text-orange-600" />
            <span>{lang === "en" ? "हिंदी" : "EN"}</span>
          </button>

          {isLogin ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-600 text-white text-xs sm:text-sm font-semibold hover:bg-orange-700 transition"
              >
                <User className="w-4 h-4" />
                <span>{user?.name?.split(" ")[0] || t.navDashboard}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/booknow"
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-orange-600 text-white text-xs sm:text-sm font-semibold hover:bg-orange-700 transition"
            >
              {t.navLogin}
            </Link>
          )}

          <button
            onClick={() => setOpen(!open)}
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="lg:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                location.pathname === item.to
                  ? "bg-orange-50 text-orange-700 font-semibold"
                  : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-slate-100 flex gap-2">
            {isLogin ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-lg bg-orange-600 text-white text-sm font-semibold"
                >
                  {t.navDashboard} ({user?.role})
                </Link>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/booknow"
                onClick={() => setOpen(false)}
                className="flex-1 text-center py-2.5 rounded-lg bg-orange-600 text-white text-sm font-semibold"
              >
                {t.navLogin}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
