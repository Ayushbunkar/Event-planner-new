import React from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

const Footer = () => {
  const { t } = useLanguage();
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <h3 className="text-white font-bold text-lg">{t.brandName}</h3>
          <p className="text-xs text-orange-400 font-medium mt-0.5">
            Har function ka solution, ek hi platform par
          </p>
          <p className="text-sm text-slate-400 mt-3 leading-relaxed">
            Affordable, transparent & verified local vendors for Indian families in Tier 2 & Tier 3 cities.
          </p>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">Marketplace</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/explore" className="hover:text-orange-400">Explore Events</Link></li>
            <li><Link to="/vendors" className="hover:text-orange-400">Verified Vendors</Link></li>
            <li><Link to="/packages" className="hover:text-orange-400">Budget Packages</Link></li>
            <li><Link to="/venues" className="hover:text-orange-400">Marriage Gardens</Link></li>
            <li><Link to="/ai-planner" className="hover:text-orange-400">AI Event Planner</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">For Partners & Support</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/become-vendor" className="hover:text-orange-400">Become a Vendor</Link></li>
            <li><Link to="/contact" className="hover:text-orange-400">Customer Support</Link></li>
            <li><Link to="/about" className="hover:text-orange-400">About Us</Link></li>
            <li><Link to="/stories" className="hover:text-orange-400">Family Stories</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">Legal & Trust</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>Terms & Conditions</li>
            <li>Privacy Policy</li>
            <li>Cancellation & Refund Policy</li>
            <li>Transparent Pricing Guarantee</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {t.brandName}. Built for Indian Celebrations — INR (₹) Transparent Pricing.
      </div>
    </footer>
  );
};

export default Footer;
