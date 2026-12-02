import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../config/Api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { formatINR } from "../utils/formatters";
import { getWorkerImage } from "../utils/mediaAssets";
import SafeImage from "../components/SafeImage";
import Footer from "../components/Footer";
import { toast } from "react-hot-toast";
import {
  Search,
  MapPin,
  Star,
  ShieldCheck,
  Users,
  Clock,
  Plus,
  Trash2,
  Zap,
} from "lucide-react";

const WORKER_CATEGORIES = [
  { slug: "", label: "All Workers" },
  { slug: "bai-maid-cleaning", label: "Bai / Maid / Safai Wali" },
  { slug: "cooking-kitchen-staff", label: "Cook / Bawarchi / Kitchen Helper" },
  { slug: "waiters-serving-staff", label: "Waiters & Serving Staff" },
  { slug: "event-helpers-labour", label: "Event Helpers & Tent Labour" },
  { slug: "transport-security-support", label: "Driver / Valet / Security" },
  { slug: "post-event-cleaning", label: "Post-Event Cleanup Team" },
];

const FindWorkers = () => {
  const { isLogin } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();

  const [workers, setWorkers] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    q: "",
    city: "",
    locality: "",
    categorySlug: "",
    shift: "",
    urgency: "Scheduled",
  });

  // Group / Multi-Worker Booking Cart
  const [teamCart, setTeamCart] = useState([]);
  const [bookingDetails, setBookingDetails] = useState({
    eventId: "",
    dateKey: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    shift: "Morning",
    urgency: "Scheduled",
    exactAddress: "",
    foodArrangement: false,
  });
  const [submitting, setSubmitting] = useState(false);

  // Quick Worker Onboarding Modal
  const [showRegisterWorker, setShowRegisterWorker] = useState(false);
  const [workerReg, setWorkerReg] = useState({
    displayName: "",
    categorySlug: "bai-maid-cleaning",
    city: "Indore",
    locality: "",
    pricingModel: "per_hour",
    rateRupees: 150,
    minDuration: 3,
    skillsText: "",
    maxTeamSize: 1,
  });

  const loadWorkers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set("q", filters.q);
      if (filters.city) params.set("city", filters.city);
      if (filters.locality) params.set("locality", filters.locality);
      if (filters.categorySlug) params.set("categorySlug", filters.categorySlug);
      if (filters.shift) params.set("shift", filters.shift);
      if (filters.urgency === "Today") params.set("urgency", "Today");

      const res = await api.get(`/api/workers?${params.toString()}`);
      setWorkers(res.data.data || []);
    } catch {
      toast.error("Failed to load workers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkers();
    if (isLogin) {
      api.get("/api/events").then((r) => setMyEvents(r.data.data || [])).catch(() => {});
    }
  }, [filters.categorySlug, filters.urgency, isLogin]);

  const addToTeamCart = (w) => {
    const existing = teamCart.find((item) => item.worker._id === w._id);
    if (existing) {
      setTeamCart(
        teamCart.map((item) =>
          item.worker._id === w._id
            ? { ...item, workerCount: Math.min(w.maxTeamSize || 10, item.workerCount + 1) }
            : item
        )
      );
    } else {
      setTeamCart([
        ...teamCart,
        {
          worker: w,
          workerCount: 1,
          durationUnits: w.minDuration || 4,
        },
      ]);
    }
    toast.success(`Added ${w.displayName} to booking team`);
  };

  const estimatedCartTotalPaise = teamCart.reduce((sum, item) => {
    const mult = item.worker.pricingModel === "per_hour" ? item.durationUnits : 1;
    const labour = item.worker.ratePaise * item.workerCount * mult;
    const travel = (item.worker.travelChargePaise || 0) * item.workerCount;
    const emerg = bookingDetails.urgency === "Today" ? 10000 * item.workerCount : 0;
    const fee = Math.round(labour * 0.05);
    return sum + labour + travel + emerg + fee;
  }, 0);

  const handleBookWorkforce = async (e) => {
    e.preventDefault();
    if (!isLogin) {
      toast.error("Please login first to book workers");
      return navigate("/booknow");
    }
    if (teamCart.length === 0) return toast.error("Add at least one worker to your team");

    setSubmitting(true);
    try {
      await api.post("/api/workers/bookings/batch", {
        eventId: bookingDetails.eventId || null,
        dateKey: bookingDetails.dateKey,
        shift: bookingDetails.shift,
        urgency: bookingDetails.urgency,
        exactAddress: bookingDetails.exactAddress,
        items: teamCart.map((item) => ({
          workerId: item.worker._id,
          workerCount: item.workerCount,
          durationUnits: item.durationUnits,
          foodArrangement: bookingDetails.foodArrangement,
        })),
      });
      toast.success("Workforce booking request sent!");
      setTeamCart([]);
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterWorker = async (e) => {
    e.preventDefault();
    if (!isLogin) {
      toast.error("Please login or register an account first");
      return navigate("/booknow");
    }
    try {
      const cat = WORKER_CATEGORIES.find((c) => c.slug === workerReg.categorySlug);
      await api.post("/api/workers/register", {
        ...workerReg,
        categoryLabel: cat?.label || workerReg.categorySlug,
        skills: workerReg.skillsText.split(",").map((s) => s.trim()).filter(Boolean),
      });
      toast.success("Worker profile submitted!");
      setShowRegisterWorker(false);
      navigate("/worker-dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex-1">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 bg-orange-100 px-2.5 py-0.5 rounded-full">
              <Users className="w-3.5 h-3.5" />
              Temporary Event Workforce • Hourly / Shift / Daily
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
              {lang === "hi"
                ? "बाई, सफाई वाली, वेटर, रसोइया और हेल्पर बुक करें"
                : "Book Bai, Cleaning Staff, Waiters, Cooks & Event Helpers"}
            </h1>
          </div>
          <button
            onClick={() => setShowRegisterWorker(true)}
            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-orange-600 transition shrink-0"
          >
            + Register as Individual Worker
          </button>
        </div>

        {/* Search & Urgency Bar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              placeholder="Bai, safai wali, waiter, bawarchi..."
              className="w-full text-sm outline-none"
            />
          </div>
          <input
            type="text"
            value={filters.city}
            onChange={(e) => setFilters({ ...filters, city: e.target.value })}
            placeholder="City (Indore, Jaipur...)"
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
          />
          <select
            value={filters.categorySlug}
            onChange={(e) => setFilters({ ...filters, categorySlug: e.target.value })}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
          >
            {WORKER_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={filters.urgency}
            onChange={(e) => setFilters({ ...filters, urgency: e.target.value })}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="Scheduled">Scheduled Date</option>
            <option value="Today">⚡ Need Today (Same-Day)</option>
            <option value="Tomorrow">Need Tomorrow</option>
          </select>
          <button
            onClick={loadWorkers}
            className="py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
          >
            Search Workers
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Worker List */}
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="h-56 bg-slate-200 animate-pulse rounded-xl" />
              ))
            ) : workers.length === 0 ? (
              <div className="sm:col-span-2 bg-white p-10 rounded-xl border text-center text-slate-500">
                No workers found for these filters. Try clearing city or category.
              </div>
            ) : (
              workers.map((w) => (
                <div
                  key={w._id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] w-full">
                      <SafeImage src={getWorkerImage(w)} alt={w.displayName} />
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-semibold bg-orange-50 text-orange-700 px-2 py-0.5 rounded">
                            {lang === "hi" && w.categoryLabelHi ? w.categoryLabelHi : w.categoryLabel}
                          </span>
                          <h3 className="font-bold text-base text-slate-900 mt-1.5">
                            {w.displayName}
                          </h3>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5" />
                            {w.locality ? `${w.locality}, ` : ""}
                            {w.city} • {w.experienceYears}y exp
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-xs font-bold">
                          <Star className="w-3 h-3 fill-emerald-600" />
                          {w.ratingAvg || "New"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-2 line-clamp-2">{w.bio}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {w.skills?.slice(0, 3).map((sk) => (
                          <span
                            key={sk}
                            className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-base font-extrabold text-slate-900">
                        {formatINR(w.ratePaise)}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        /{w.pricingModel.replace("per_", "")}
                      </span>
                      <span className="block text-[10px] text-emerald-700 font-semibold">
                        <ShieldCheck className="w-3 h-3 inline mr-0.5" />
                        Verified • Max {w.maxTeamSize} team
                      </span>
                    </div>
                    <button
                      onClick={() => addToTeamCart(w)}
                      className="px-3 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add to Team
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Multi-Worker Group Booking Panel */}
          <form
            onSubmit={handleBookWorkforce}
            className="bg-white rounded-2xl border border-slate-200 p-5 h-fit sticky top-20 space-y-4"
          >
            <h2 className="font-bold text-base text-slate-900 flex items-center justify-between">
              <span>Your Workforce Team ({teamCart.length})</span>
              {bookingDetails.urgency === "Today" && (
                <span className="text-[11px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Zap className="w-3 h-3" /> Same-Day
                </span>
              )}
            </h2>

            {teamCart.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center border border-dashed rounded-xl">
                Click <strong>+ Add to Team</strong> on any worker (e.g., 2 Bais + 3 Waiters) to book together.
              </p>
            ) : (
              <div className="space-y-3">
                {teamCart.map((item) => (
                  <div
                    key={item.worker._id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <strong className="text-slate-900">{item.worker.displayName}</strong>
                        <p className="text-slate-500">
                          {formatINR(item.worker.ratePaise)}/{item.worker.pricingModel.replace("per_", "")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setTeamCart(teamCart.filter((c) => c.worker._id !== item.worker._id))
                        }
                        className="text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-500 block">Workers Needed</label>
                        <input
                          type="number"
                          min="1"
                          max={item.worker.maxTeamSize || 10}
                          value={item.workerCount}
                          onChange={(e) =>
                            setTeamCart(
                              teamCart.map((c) =>
                                c.worker._id === item.worker._id
                                  ? { ...c, workerCount: Number(e.target.value) }
                                  : c
                              )
                            )
                          }
                          className="w-full border bg-white rounded px-2 py-1"
                        />
                      </div>
                      {item.worker.pricingModel === "per_hour" && (
                        <div>
                          <label className="text-[10px] text-slate-500 block">Hours</label>
                          <input
                            type="number"
                            min={item.worker.minDuration || 2}
                            value={item.durationUnits}
                            onChange={(e) =>
                              setTeamCart(
                                teamCart.map((c) =>
                                  c.worker._id === item.worker._id
                                    ? { ...c, durationUnits: Number(e.target.value) }
                                    : c
                                )
                              )
                            }
                            className="w-full border bg-white rounded px-2 py-1"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3 pt-2 border-t">
              {myEvents.length > 0 && (
                <select
                  value={bookingDetails.eventId}
                  onChange={(e) => setBookingDetails({ ...bookingDetails, eventId: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs bg-white"
                >
                  <option value="">Attach to My Event (Optional)</option>
                  {myEvents.map((ev) => (
                    <option key={ev._id} value={ev._id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
              )}
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  required
                  value={bookingDetails.dateKey}
                  onChange={(e) =>
                    setBookingDetails({ ...bookingDetails, dateKey: e.target.value })
                  }
                  className="border border-slate-200 rounded-lg px-2 py-2 text-xs"
                />
                <select
                  value={bookingDetails.shift}
                  onChange={(e) => setBookingDetails({ ...bookingDetails, shift: e.target.value })}
                  className="border border-slate-200 rounded-lg px-2 py-2 text-xs bg-white"
                >
                  <option value="Morning">Morning</option>
                  <option value="Afternoon">Afternoon</option>
                  <option value="Evening">Evening</option>
                  <option value="Night">Night</option>
                  <option value="FullDay">Full Day</option>
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Full Home / Venue Address *"
                value={bookingDetails.exactAddress}
                onChange={(e) =>
                  setBookingDetails({ ...bookingDetails, exactAddress: e.target.value })
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={bookingDetails.foodArrangement}
                  onChange={(e) =>
                    setBookingDetails({ ...bookingDetails, foodArrangement: e.target.checked })
                  }
                />
                <span>Food / Tea will be provided at venue</span>
              </label>
            </div>

            <div className="bg-orange-50 p-3 rounded-xl flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Estimated Total</span>
              <span className="text-lg font-extrabold text-orange-700">
                {formatINR(estimatedCartTotalPaise)}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || teamCart.length === 0}
              className="w-full py-3 rounded-xl bg-orange-600 text-white font-bold text-sm hover:bg-orange-700 transition disabled:opacity-50"
            >
              {submitting ? "Sending Request..." : "Book Workforce Team"}
            </button>
          </form>
        </div>
      </div>

      {/* Quick Worker Onboarding Modal */}
      {showRegisterWorker && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRegisterWorker}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3"
          >
            <h3 className="font-bold text-lg">Register as Individual Worker</h3>
            <input
              type="text"
              required
              placeholder="Your Name (e.g., Sunita Bai)"
              value={workerReg.displayName}
              onChange={(e) => setWorkerReg({ ...workerReg, displayName: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <select
              value={workerReg.categorySlug}
              onChange={(e) => setWorkerReg({ ...workerReg, categorySlug: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
            >
              {WORKER_CATEGORIES.filter((c) => c.slug).map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="City"
                value={workerReg.city}
                onChange={(e) => setWorkerReg({ ...workerReg, city: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Locality"
                value={workerReg.locality}
                onChange={(e) => setWorkerReg({ ...workerReg, locality: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={workerReg.pricingModel}
                onChange={(e) => setWorkerReg({ ...workerReg, pricingModel: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="per_hour">Per Hour</option>
                <option value="per_shift">Per Shift</option>
                <option value="per_day">Per Day</option>
              </select>
              <input
                type="number"
                required
                placeholder="Rate (₹)"
                value={workerReg.rateRupees}
                onChange={(e) => setWorkerReg({ ...workerReg, rateRupees: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Skills (e.g., Jhadu Pocha, Bartan, Buffet)"
              value={workerReg.skillsText}
              onChange={(e) => setWorkerReg({ ...workerReg, skillsText: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRegisterWorker(false)}
                className="flex-1 py-2 rounded-lg border text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold"
              >
                Submit & Open Dashboard
              </button>
            </div>
          </form>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default FindWorkers;
