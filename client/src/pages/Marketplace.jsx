import React, { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import api from "../config/Api";
import { useLanguage } from "../context/LanguageContext";
import { formatINR } from "../utils/formatters";
import { getVendorImage, getPackageImage, getWorkerImage } from "../utils/mediaAssets";
import SafeImage from "../components/SafeImage";
import Footer from "../components/Footer";
import { toast } from "react-hot-toast";
import {
  Search,
  MapPin,
  Star,
  ShieldCheck,
  SlidersHorizontal,
  CheckCircle2,
  X,
} from "lucide-react";

const Marketplace = ({ defaultTab = "vendors" }) => {
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const initialTab =
    location.pathname === "/packages"
      ? "packages"
      : location.pathname === "/venues"
      ? "vendors"
      : defaultTab;

  const [tab, setTab] = useState(initialTab);
  const [categories, setCategories] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [services, setServices] = useState([]);
  const [packages, setPackages] = useState([]);
  const [parsedIntent, setParsedIntent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    q: searchParams.get("q") || "",
    city: searchParams.get("city") || "",
    locality: "",
    category:
      location.pathname === "/venues"
        ? "venues-accommodation"
        : searchParams.get("category") || "",
    maxBudgetRupees: "",
    minRating: "",
    availableDate: "",
    sort: "rating",
  });

  // Package customization modal
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [removedIds, setRemovedIds] = useState([]);
  const [selectedOpts, setSelectedOpts] = useState([]);
  const [customTotalPaise, setCustomTotalPaise] = useState(0);

  // Side-by-side Vendor Comparison
  const [compareIds, setCompareIds] = useState([]);
  const [compareData, setCompareData] = useState(null);

  const toggleCompare = (vendorId) => {
    setCompareIds((prev) =>
      prev.includes(vendorId)
        ? prev.filter((id) => id !== vendorId)
        : prev.length < 4
        ? [...prev, vendorId]
        : prev
    );
  };

  const runComparison = async () => {
    try {
      const res = await api.post("/api/marketplace/compare", { vendorIds: compareIds });
      setCompareData(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Comparison failed");
    }
  };

  useEffect(() => {
    api.get("/api/marketplace/categories").then((res) => {
      setCategories(res.data.data || []);
    });
  }, []);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set("q", filters.q);
      if (filters.city) params.set("city", filters.city);
      if (filters.locality) params.set("locality", filters.locality);
      if (filters.category) params.set("category", filters.category);
      if (filters.maxBudgetRupees)
        params.set("maxBudgetPaise", String(Number(filters.maxBudgetRupees) * 100));
      if (filters.minRating) params.set("minRating", filters.minRating);
      if (filters.availableDate) params.set("availableDate", filters.availableDate);
      if (filters.sort) params.set("sort", filters.sort);

      const [searchRes, venRes, svcRes, pkgRes] = await Promise.all([
        api.get(`/api/marketplace/search?${params.toString()}`),
        api.get(`/api/marketplace/vendors?${params.toString()}`),
        api.get(`/api/marketplace/services?${params.toString()}`),
        api.get(`/api/marketplace/packages?${params.toString()}`),
      ]);
      setWorkers(searchRes.data.data?.workers || []);
      setParsedIntent(searchRes.data.data?.parsedIntent || null);
      setVendors(venRes.data.data || []);
      setServices(svcRes.data.data || []);
      setPackages(pkgRes.data.data || []);
      if (searchRes.data.data?.parsedIntent?.targetKind === "worker" && searchRes.data.data?.workers?.length > 0) {
        setTab("workers");
      }
    } catch (err) {
      toast.error("Failed to load marketplace results");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchResults();
    }, 280);
    return () => clearTimeout(timer);
  }, [filters.category, filters.sort, filters.q, filters.city]);

  const openPackageModal = (pkg) => {
    setSelectedPkg(pkg);
    setRemovedIds([]);
    setSelectedOpts([]);
    setCustomTotalPaise(pkg.basePricePaise);
  };

  const recalculatePackage = async (pkg, nextRemoved, nextOpts) => {
    try {
      const res = await api.post(`/api/marketplace/packages/${pkg._id}/customize`, {
        removedItemIds: nextRemoved,
        selectedOptionLabels: nextOpts,
      });
      setCustomTotalPaise(res.data.data.customizedTotalPaise);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex-1">
        {/* Header & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {location.pathname === "/venues"
                ? t.navVenues
                : tab === "packages"
                ? t.explorePackages
                : t.navExplore}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {lang === "hi"
                ? "शहर, बजट, श्रेणी और उपलब्धता के अनुसार खोजें"
                : "Filter by city, locality, budget, rating & date availability"}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setTab("vendors")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                tab === "vendors"
                  ? "bg-orange-600 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              {t.navVendors} ({vendors.length})
            </button>
            <button
              onClick={() => setTab("workers")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                tab === "workers"
                  ? "bg-orange-600 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              Workers ({workers.length})
            </button>
            <button
              onClick={() => setTab("services")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                tab === "services"
                  ? "bg-orange-600 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              {t.navServices} ({services.length})
            </button>
            <button
              onClick={() => setTab("packages")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                tab === "packages"
                  ? "bg-orange-600 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              {t.navPackages} ({packages.length})
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="lg:hidden p-2 rounded-lg bg-white border border-slate-200 text-slate-700"
            >
              <SlidersHorizontal className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Filters */}
          <aside
            className={`lg:block ${
              showFilters ? "block" : "hidden"
            } bg-white rounded-xl border border-slate-200 p-5 h-fit space-y-4`}
          >
            <h3 className="font-bold text-sm text-slate-900">
              {lang === "hi" ? "फ़िल्टर" : "Filters"}
            </h3>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                {lang === "hi" ? "खोज शब्द (हिंदी / English)" : "Keyword (English / Hindi)"}
              </label>
              <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  placeholder="Pandit, Tent, Cake..."
                  className="w-full text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                {lang === "hi" ? "शहर" : "City"}
              </label>
              <input
                type="text"
                value={filters.city}
                onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                placeholder="Indore, Jaipur, Lucknow..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                {lang === "hi" ? "श्रेणी" : "Category"}
              </label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none bg-white"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {lang === "hi" ? c.nameHi : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                {lang === "hi" ? "अधिकतम बजट (₹)" : "Max Starting Budget (₹)"}
              </label>
              <input
                type="number"
                value={filters.maxBudgetRupees}
                onChange={(e) => setFilters({ ...filters, maxBudgetRupees: e.target.value })}
                placeholder="e.g., 15000"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                {lang === "hi" ? "इवेंट की तारीख (उपलब्धता)" : "Event Date (Availability)"}
              </label>
              <input
                type="date"
                value={filters.availableDate}
                onChange={(e) => setFilters({ ...filters, availableDate: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Sort By</label>
              <select
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none bg-white"
              >
                <option value="rating">Top Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>

            <button
              onClick={fetchResults}
              className="w-full py-2.5 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 transition"
            >
              {lang === "hi" ? "फ़िल्टर लागू करें" : "Apply Filters"}
            </button>
          </aside>

          {/* Results Grid */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-52 bg-slate-200 animate-pulse rounded-xl" />
                ))}
              </div>
            ) : tab === "vendors" ? (
              vendors.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                  <p className="text-slate-600 font-medium">
                    No vendors matched your filters. Try clearing city or budget constraints.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {vendors.map((v) => (
                    <Link
                      key={v._id}
                      to={`/vendors/${v.slug || v._id}`}
                      className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-orange-300 hover:shadow-sm transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="aspect-[16/10] w-full">
                          <SafeImage
                            src={getVendorImage(v)}
                            alt={`${v.businessName} - ${v.vendorType}`}
                          />
                        </div>
                        <div className="p-5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-semibold bg-orange-50 text-orange-700 px-2 py-0.5 rounded">
                                {v.vendorType}
                              </span>
                              <h3 className="font-bold text-lg text-slate-900 mt-2">
                                {v.businessName}
                              </h3>
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                                <MapPin className="w-3.5 h-3.5" />
                                {v.locality ? `${v.locality}, ` : ""}
                                {v.city}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-1 rounded-lg text-xs font-bold">
                              <Star className="w-3.5 h-3.5 fill-emerald-600" />
                              <span>{v.ratingAvg || "New"}</span>
                            </div>
                          </div>
                          <p className="text-sm text-slate-600 mt-3 line-clamp-2">{v.description}</p>
                        </div>
                      </div>
                      <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <ShieldCheck className="w-4 h-4" />
                          {t.verifiedBadge} ({v.experienceYears}y exp)
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              toggleCompare(v._id);
                            }}
                            className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                              compareIds.includes(v._id)
                                ? "bg-slate-900 text-white border-slate-900"
                                : "bg-white text-slate-700 border-slate-300"
                            }`}
                          >
                            {compareIds.includes(v._id) ? "✓ Compare" : "+ Compare"}
                          </button>
                          <span className="text-sm font-bold text-slate-900">
                            {t.startingFrom} {formatINR(v.startingPricePaise)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )
            ) : tab === "workers" ? (
              workers.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                  <p className="text-slate-600 font-medium">
                    No workers matched.{" "}
                    <Link to="/workers" className="text-orange-600 font-semibold underline">
                      Browse all Workers
                    </Link>
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                            {w.categoryLabel}
                          </span>
                          <h3 className="font-bold text-lg text-slate-900 mt-1.5">{w.displayName}</h3>
                          <p className="text-xs text-slate-500 mt-1">
                            {w.locality ? `${w.locality}, ` : ""}
                            {w.city} • {w.experienceYears}y exp
                          </p>
                        </div>
                      </div>
                      <div className="px-4 py-3 bg-slate-50 border-t flex justify-between items-center text-sm">
                        <span className="text-xs font-semibold text-emerald-700">Verified Worker</span>
                        <span className="font-bold text-slate-900">
                          {formatINR(w.ratePaise)}/{w.pricingModel.replace("per_", "")}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )
            ) : tab === "services" ? (
              services.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                  <p className="text-slate-600 font-medium">No services matched your filters.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {services.map((s) => (
                    <Link
                      key={s._id}
                      to={`/vendors/${s.vendorId?.slug || s.vendorId?._id}`}
                      className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-orange-300 hover:shadow-sm transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="aspect-[16/10] w-full">
                          <SafeImage
                            src={
                              s.media?.images?.[0] && !s.media.images[0].includes("placehold.co")
                                ? s.media.images[0]
                                : getVendorImage(s.vendorId)
                            }
                            alt={s.title}
                          />
                        </div>
                        <div className="p-5">
                          <span className="text-[11px] font-semibold bg-orange-50 text-orange-700 px-2 py-0.5 rounded">
                            {s.categoryId?.nameEn || "Service"}
                          </span>
                          <h3 className="font-bold text-lg text-slate-900 mt-2">
                            {lang === "hi" && s.titleHi ? s.titleHi : s.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1">
                            by <strong>{s.vendorId?.businessName}</strong> • {s.city || s.vendorId?.city}
                          </p>
                        </div>
                      </div>
                      <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-semibold text-emerald-700">
                          View & Book →
                        </span>
                        <span className="text-sm font-extrabold text-orange-700">
                          {formatINR(s.basePricePaise)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {packages.map((pkg) => (
                  <div
                    key={pkg._id}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/10] w-full">
                        <SafeImage
                          src={getPackageImage(pkg)}
                          alt={pkg.name}
                          badge="Illustrative Setup"
                        />
                      </div>
                      <div className="p-5">
                        <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full">
                          {pkg.eventType} • {pkg.guestCapacity} Guests
                        </span>
                        <h3 className="font-bold text-lg text-slate-900 mt-3">
                          {lang === "hi" && pkg.nameHi ? pkg.nameHi : pkg.name}
                        </h3>
                        <p className="text-sm text-slate-600 mt-1">{pkg.description}</p>
                        <ul className="mt-3 space-y-1.5">
                          {pkg.includedServices?.map((item) => (
                            <li key={item._id} className="text-xs text-slate-700 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>
                                {item.title} ({formatINR(item.pricePaise)})
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-xs text-slate-500 block">Package Price</span>
                        <span className="text-xl font-extrabold text-orange-700">
                          {formatINR(pkg.basePricePaise)}
                        </span>
                      </div>
                      <button
                        onClick={() => openPackageModal(pkg)}
                        className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 transition"
                      >
                        Customize & Price
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Vendor Compare Bar */}
      {compareIds.length >= 2 && !compareData && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-4">
          <span className="text-xs font-semibold">{compareIds.length} vendors selected</span>
          <button
            onClick={runComparison}
            className="px-4 py-1.5 rounded-full bg-orange-600 text-xs font-bold hover:bg-orange-700"
          >
            Compare Side-by-Side
          </button>
          <button onClick={() => setCompareIds([])} className="text-xs text-slate-300">
            Clear
          </button>
        </div>
      )}

      {/* Side-by-Side Vendor Comparison Modal */}
      {compareData && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 max-h-[90vh] overflow-auto">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="font-bold text-lg">Side-by-Side Vendor Comparison</h3>
              <button onClick={() => setCompareData(null)} className="text-sm text-slate-500">
                Close
              </button>
            </div>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="p-2.5">Metric</th>
                  {compareData.map((v) => (
                    <th key={v._id} className="p-2.5 font-bold text-slate-900">
                      {v.businessName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="p-2.5 font-semibold">Starting Price</td>
                  {compareData.map((v) => (
                    <td key={v._id} className="p-2.5 font-bold text-orange-700">
                      {formatINR(v.startingPricePaise)}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2.5 font-semibold">Location</td>
                  {compareData.map((v) => (
                    <td key={v._id} className="p-2.5">
                      {v.locality ? `${v.locality}, ` : ""}
                      {v.city}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2.5 font-semibold">Rating / Completed</td>
                  {compareData.map((v) => (
                    <td key={v._id} className="p-2.5">
                      ★ {v.ratingAvg || "New"} ({v.reviewCount}) • {v.completedBookings} done
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2.5 font-semibold">Inclusions</td>
                  {compareData.map((v) => (
                    <td key={v._id} className="p-2.5">
                      {v.primaryService?.inclusions?.join(", ") || "Not specified"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2.5 font-semibold">Exclusions</td>
                  {compareData.map((v) => (
                    <td key={v._id} className="p-2.5 text-slate-500">
                      {v.primaryService?.exclusions?.join(", ") || "None listed"}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Package Customizer Modal */}
      {selectedPkg && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-lg text-slate-900">{selectedPkg.name}</h3>
              <button onClick={() => setSelectedPkg(null)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                  Included Services (Uncheck removable items to save)
                </h4>
                {selectedPkg.includedServices?.map((item) => {
                  const isRemoved = removedIds.includes(item._id);
                  return (
                    <label
                      key={item._id}
                      className="flex items-center justify-between py-2 border-b border-slate-100 text-sm"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          disabled={!item.removable}
                          checked={!isRemoved}
                          onChange={() => {
                            const next = isRemoved
                              ? removedIds.filter((id) => id !== item._id)
                              : [...removedIds, item._id];
                            setRemovedIds(next);
                            recalculatePackage(selectedPkg, next, selectedOpts);
                          }}
                        />
                        <span className={isRemoved ? "line-through text-slate-400" : ""}>
                          {item.title}
                        </span>
                      </span>
                      <span className="font-semibold text-slate-700">
                        {formatINR(item.pricePaise)}
                      </span>
                    </label>
                  );
                })}
              </div>

              {selectedPkg.customizableOptions?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                    Optional Add-ons
                  </h4>
                  {selectedPkg.customizableOptions.map((opt) => {
                    const checked = selectedOpts.includes(opt.label);
                    return (
                      <label
                        key={opt.label}
                        className="flex items-center justify-between py-2 border-b border-slate-100 text-sm"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const next = checked
                                ? selectedOpts.filter((l) => l !== opt.label)
                                : [...selectedOpts, opt.label];
                              setSelectedOpts(next);
                              recalculatePackage(selectedPkg, removedIds, next);
                            }}
                          />
                          <span>{opt.label}</span>
                        </span>
                        <span className="font-semibold text-orange-700">
                          +{formatINR(opt.pricePaise)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              <div className="bg-orange-50 p-4 rounded-xl flex items-center justify-between">
                <span className="font-semibold text-slate-800">Estimated Package Total</span>
                <span className="text-2xl font-extrabold text-orange-700">
                  {formatINR(customTotalPaise)}
                </span>
              </div>

              <Link
                to="/ai-planner"
                className="block w-full text-center py-3 rounded-xl bg-orange-600 text-white font-semibold text-sm hover:bg-orange-700"
              >
                Plan This Event in AI Planner
              </Link>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default Marketplace;
