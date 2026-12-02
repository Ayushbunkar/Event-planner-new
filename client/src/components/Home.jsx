import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../config/Api";
import { useLanguage } from "../context/LanguageContext";
import { formatINR } from "../utils/formatters";
import {
  PROJECT_ASSETS,
  getCategoryImage,
  getVendorImage,
  getPackageImage,
  getWorkerImage,
} from "../utils/mediaAssets";
import SafeImage from "./SafeImage";
import VoiceSearchButton from "./VoiceSearchButton";
import Footer from "./Footer";
import {
  Search,
  MapPin,
  ShieldCheck,
  Star,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  IndianRupee,
  CalendarCheck,
  Users,
} from "lucide-react";

const EVENT_TYPES = [
  { en: "Weddings", hi: "शादी / विवाह", slug: "wedding-traditional" },
  { en: "Birthdays", hi: "जन्मदिन", slug: "birthday-anniversary" },
  { en: "Griha Pravesh", hi: "गृह प्रवेश", slug: "religious-pandit" },
  { en: "Satyanarayan Katha", hi: "सत्यनारायण कथा", slug: "religious-pandit" },
  { en: "Haldi & Mehendi", hi: "हल्दी और मेहंदी", slug: "tent-decoration" },
  { en: "Anniversaries", hi: "सालगिरह", slug: "birthday-anniversary" },
  { en: "Baby Shower / Namkaran", hi: "गोद भराई / नामकरण", slug: "religious-pandit" },
  { en: "Family Gathering", hi: "पारिवारिक समारोह", slug: "food-catering" },
];

const Home = () => {
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [catRes, venRes, wrkRes, pkgRes] = await Promise.all([
          api.get("/api/marketplace/categories"),
          api.get("/api/marketplace/vendors?limit=6"),
          api.get("/api/workers"),
          api.get("/api/marketplace/packages"),
        ]);
        setCategories(catRes.data.data || []);
        setVendors(venRes.data.data || []);
        setWorkers((wrkRes.data.data || []).slice(0, 4));
        setPackages(pkgRes.data.data || []);
      } catch (err) {
        console.error("Failed to load marketplace home:", err);
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city.trim()) params.set("city", city.trim());
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-stone-50 text-slate-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-orange-100 bg-slate-900 text-white">
        <img
          src={PROJECT_ASSETS.heroCover}
          alt="Traditional Indian wedding mandap and celebration"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-20">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-600/90 text-white text-xs font-semibold mb-4">
              <IndianRupee className="w-3.5 h-3.5" />
              {lang === "hi"
                ? "किफायती और पारदर्शी कीमतें • सत्यापित स्थानीय विक्रेता"
                : "Affordable & Transparent Pricing • Verified Local Vendors"}
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight drop-shadow-sm">
              {t.heroHeading}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-stone-100 leading-relaxed">
              {t.heroSub}
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 bg-white p-2 rounded-2xl shadow-lg border border-orange-100 flex flex-col sm:flex-row gap-2 text-slate-900"
            >
              <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full bg-transparent text-sm outline-none text-slate-800"
                />
                <VoiceSearchButton onTranscript={(text) => setQuery(text)} />
              </div>
              <div className="sm:w-52 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50">
                <MapPin className="w-4 h-4 text-orange-600 shrink-0" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={t.cityPlaceholder}
                  className="w-full bg-transparent text-sm outline-none text-slate-800"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-orange-600 text-white font-semibold text-sm hover:bg-orange-700 transition shrink-0"
              >
                {t.searchBtn}
              </button>
            </form>

            {/* Quick Event Chips */}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {EVENT_TYPES.map((ev) => (
                <Link
                  key={ev.en}
                  to={`/explore?category=${ev.slug}`}
                  className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:border-orange-300 hover:text-orange-700 transition"
                >
                  {lang === "hi" ? ev.hi : ev.en}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Event & Service Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t.eventCategories}</h2>
          <Link to="/explore" className="text-sm font-semibold text-orange-600 hover:underline flex items-center gap-1">
            <span>{lang === "hi" ? "सभी देखें" : "View All"}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/explore?category=${cat.slug}`}
              className="bg-white rounded-xl border border-slate-200 hover:border-orange-300 hover:shadow-sm transition overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] w-full">
                <SafeImage
                  src={getCategoryImage(cat.slug, cat.coverImage)}
                  alt={cat.nameEn}
                />
              </div>
              <div className="p-3.5 flex-1">
                <h3 className="font-semibold text-sm text-slate-900">
                  {lang === "hi" ? cat.nameHi : cat.nameEn}
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {lang === "hi" ? cat.descriptionHi : cat.descriptionEn}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Budget-Friendly Packages */}
      <section className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t.explorePackages}</h2>
              <p className="text-sm text-slate-500 mt-1">
                {lang === "hi"
                  ? "बिना किसी छिपे शुल्क के तैयार पैकेज — अपनी जरूरत के अनुसार बदलें"
                  : "Ready-made packages with zero hidden fees — customize services as you need"}
              </p>
            </div>
            <Link to="/packages" className="text-sm font-semibold text-orange-600 hover:underline">
              {lang === "hi" ? "सभी पैकेज" : "All Packages"}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {packages.slice(0, 4).map((pkg) => (
              <div
                key={pkg._id}
                className="rounded-xl border border-slate-200 bg-stone-50/50 overflow-hidden flex flex-col justify-between hover:border-orange-300 transition"
              >
                <div>
                  <div className="aspect-[16/10] w-full">
                    <SafeImage
                      src={getPackageImage(pkg)}
                      alt={pkg.name}
                      badge="Illustrative Setup"
                    />
                  </div>
                  <div className="p-4">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                      {pkg.eventType} • {pkg.guestCapacity} Guests
                    </span>
                    <h3 className="font-bold text-base text-slate-900 mt-2.5">
                      {lang === "hi" && pkg.nameHi ? pkg.nameHi : pkg.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{pkg.description}</p>
                    <ul className="mt-3 space-y-1">
                      {pkg.includedServices?.slice(0, 3).map((item, idx) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{item.title}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between bg-white">
                  <div>
                    <span className="text-[11px] text-slate-500 block">{t.startingFrom}</span>
                    <span className="text-lg font-extrabold text-orange-700">
                      {formatINR(pkg.basePricePaise)}
                    </span>
                  </div>
                  <Link
                    to={`/packages?highlight=${pkg._id}`}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 transition"
                  >
                    {lang === "hi" ? "चुनें" : "Customize"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verified Local Vendors */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t.verifiedVendors}</h2>
            <p className="text-sm text-slate-500 mt-1">
              {lang === "hi"
                ? "इंदौर, जयपुर, लखनऊ और आपके शहर के भरोसेमंद विक्रेता"
                : "Trusted local pandits, caterers, tent houses & gardens in your city"}
            </p>
          </div>
          <Link to="/vendors" className="text-sm font-semibold text-orange-600 hover:underline">
            {lang === "hi" ? "सभी विक्रेता" : "Browse All"}
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-56 bg-slate-200 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {vendors.map((v) => (
              <Link
                key={v._id}
                to={`/vendors/${v.slug || v._id}`}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-md transition flex flex-col"
              >
                <div className="aspect-[16/10] w-full">
                  <SafeImage
                    src={getVendorImage(v)}
                    alt={`${v.businessName} - ${v.vendorType}`}
                  />
                </div>
                <div className="p-5 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold text-orange-700 bg-orange-50 px-2 py-0.5 rounded">
                        {v.vendorType}
                      </span>
                      <h3 className="font-bold text-base text-slate-900 mt-2">{v.businessName}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {v.locality ? `${v.locality}, ` : ""}
                        {v.city}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-1 rounded-lg text-xs font-bold shrink-0">
                      <Star className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                      <span>{v.ratingAvg || "New"}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-3 line-clamp-2">{v.description}</p>
                </div>
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <ShieldCheck className="w-4 h-4" />
                    {t.verifiedBadge}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {t.startingFrom} {formatINR(v.startingPricePaise)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Popular Event Workforce */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {lang === "hi" ? "इवेंट के लिए वर्कर बुक करें (बाई, वेटर, रसोइया)" : "Book Event Workers (Bai, Waiters, Cooks & Helpers)"}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {lang === "hi"
                ? "घंटे, शिफ्ट या दिन के हिसाब से सत्यापित स्थानीय स्टाफ"
                : "Verified local house help, serving staff & cleanup teams by hour, shift or day"}
            </p>
          </div>
          <Link to="/workers" className="text-sm font-semibold text-orange-600 hover:underline">
            {lang === "hi" ? "सभी वर्कर देखें" : "Find Workers →"}
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {workers.map((w) => (
            <Link
              key={w._id}
              to="/workers"
              className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-orange-300 transition flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/10] w-full">
                  <SafeImage src={getWorkerImage(w)} alt={w.displayName} />
                </div>
                <div className="p-4">
                  <span className="text-[11px] font-semibold bg-orange-50 text-orange-700 px-2 py-0.5 rounded">
                    {lang === "hi" && w.categoryLabelHi ? w.categoryLabelHi : w.categoryLabel}
                  </span>
                  <h3 className="font-bold text-sm text-slate-900 mt-1.5">{w.displayName}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {w.locality ? `${w.locality}, ` : ""}
                    {w.city}
                  </p>
                </div>
              </div>
              <div className="px-4 py-2.5 bg-slate-50 border-t flex justify-between items-center text-xs">
                <span className="text-emerald-700 font-semibold">★ {w.ratingAvg || "New"}</span>
                <strong className="text-slate-900">
                  {formatINR(w.ratePaise)}/{w.pricingModel.replace("per_", "")}
                </strong>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* AI Planner & Vendor CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-orange-600 text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full">
              AI Event Planner
            </span>
            <h3 className="text-2xl font-bold mt-3">
              {lang === "hi"
                ? "अपना बजट बताएं, पूरा इवेंट प्लान पाएं"
                : "Tell us your budget & get a real vendor plan"}
            </h3>
            <p className="text-sm text-orange-100 mt-2">
              {lang === "hi"
                ? "हमारा AI आपके शहर के असली विक्रेताओं, पैकेज और चेकलिस्ट के साथ बजट प्लान बनाता है।"
                : "Matches actual marketplace vendors, checks date availability, and optimizes costs."}
            </p>
          </div>
          <Link
            to="/ai-planner"
            className="mt-6 inline-flex items-center gap-2 bg-white text-orange-700 font-bold text-sm px-5 py-2.5 rounded-xl w-fit hover:bg-orange-50 transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>{lang === "hi" ? "AI प्लानर शुरू करें" : "Try AI Event Planner"}</span>
          </Link>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider bg-white/10 px-2.5 py-1 rounded-full text-orange-300">
              For Local Businesses
            </span>
            <h3 className="text-2xl font-bold mt-3">
              {lang === "hi"
                ? "पंडित जी, कैटरर, टेंट या गार्डन मालिक हैं?"
                : "Are you a Pandit, Caterer, Tent House or Garden?"}
            </h3>
            <p className="text-sm text-slate-300 mt-2">
              {lang === "hi"
                ? "बिना GST के भी जुड़ें। सीधे परिवारों से बुकिंग और कोटेशन प्राप्त करें।"
                : "Register in 3 minutes (GSTIN optional for small vendors). Get verified bookings & track payouts."}
            </p>
          </div>
          <Link
            to="/become-vendor"
            className="mt-6 inline-flex items-center gap-2 bg-orange-600 text-white font-bold text-sm px-5 py-2.5 rounded-xl w-fit hover:bg-orange-700 transition"
          >
            <Users className="w-4 h-4" />
            <span>{t.navBecomeVendor}</span>
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white border-t border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-xl sm:text-2xl font-bold text-center text-slate-900 mb-8">
            {t.howItWorks}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Search,
                title: lang === "hi" ? "1. खोजें और तुलना करें" : "1. Discover & Compare",
                desc:
                  lang === "hi"
                    ? "अपने शहर और बजट के अनुसार सत्यापित विक्रेताओं की शुरुआती कीमत देखें।"
                    : "Filter verified local vendors by city, locality, budget and event type.",
              },
              {
                icon: CalendarCheck,
                title: lang === "hi" ? "2. कोटेशन और कन्फर्म बुकिंग" : "2. Quote & Lock Date",
                desc:
                  lang === "hi"
                    ? "कोटेशन स्वीकार करें और सुरक्षित अग्रिम भुगतान के साथ तारीख लॉक करें।"
                    : "Review itemized quotations, accept & pay advance to prevent double-booking.",
              },
              {
                icon: CheckCircle2,
                title: lang === "hi" ? "3. परिवार के साथ मैनेज करें" : "3. Celebrate Stress-Free",
                desc:
                  lang === "hi"
                    ? "अपने इवेंट वर्कस्पेस में चेकलिस्ट, टाइमलाइन और भुगतान ट्रैक करें।"
                    : "Track checklists, vendor timelines, and payments in one family workspace.",
              },
            ].map((step, i) => (
              <div key={i} className="p-6 rounded-xl border border-slate-200 bg-stone-50/50">
                <step.icon className="w-7 h-7 text-orange-600 mb-3" />
                <h3 className="font-bold text-base text-slate-900">{step.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Home;
