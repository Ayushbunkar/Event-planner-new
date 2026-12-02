import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../config/Api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { formatINR, formatDateIN } from "../utils/formatters";
import { printQuotationPDF, printPaymentReceiptPDF } from "../utils/pdfExport";
import Profile from "../components/customer/Profile";
import RealtimeChatBox from "../components/RealtimeChatBox";
import { toast } from "react-hot-toast";
import {
  LayoutDashboard,
  CalendarHeart,
  ClipboardList,
  Bookmark,
  Bell,
  User,
  Plus,
  CheckSquare,
  Users,
  IndianRupee,
  Star,
  ShoppingCart,
  Download,
  Gift,
  AlertTriangle,
  Trash2,
} from "lucide-react";

const CustomerDashboard = () => {
  const { user, isLogin, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [tab, setTab] = useState("overview");
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [workerBookings, setWorkerBookings] = useState([]);
  const [savedVendors, setSavedVendors] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [cartTotalPaise, setCartTotalPaise] = useState(0);
  const [checkoutLocation, setCheckoutLocation] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const [impactForm, setImpactForm] = useState({ newGuestCount: "", newDate: "", newBudgetRupees: "" });
  const [impactResult, setImpactResult] = useState(null);
  const [giftTitle, setGiftTitle] = useState("");

  // Event workspace state
  const [activeEventDetail, setActiveEventDetail] = useState(null);
  const [showNewEvent, setShowNewEvent] = useState(false);
  const [newEvent, setNewEvent] = useState({
    name: "",
    eventCategory: "Birthdays",
    eventDate: "",
    city: "",
    venueAddress: "",
    guestCount: 50,
    budgetRupees: 25000,
  });

  // Invite family member
  const [inviteForm, setInviteForm] = useState({ email: "", name: "", role: "CoPlanner" });
  const [fnForm, setFnForm] = useState({ name: "", functionType: "Haldi", date: "", guestCount: 80, budgetRupees: 15000 });
  const [expenseForm, setExpenseForm] = useState({ title: "", category: "Miscellaneous", amountRupees: 1000 });
  const [guestForm, setGuestForm] = useState({ name: "", phone: "", group: "Family" });
  const [qrInput, setQrInput] = useState("");
  const [weatherInfo, setWeatherInfo] = useState(null);
  const [chatText, setChatText] = useState("");
  const [menuItemsInput, setMenuItemsInput] = useState("");
  const [menuDiet, setMenuDiet] = useState("Pure Veg");
  const [timelineForm, setTimelineForm] = useState({ time: "09:00 AM", title: "", vendorName: "" });
  const [seatingForm, setSeatingForm] = useState({ zoneName: "", tableName: "", capacity: 8 });
  const [contingencyForm, setContingencyForm] = useState({ title: "", backupArrangement: "" });

  // Booking Quotation & Payment modal
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [bookingQuotations, setBookingQuotations] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("UPI");

  // Review modal
  const [reviewBookingId, setReviewBookingId] = useState(null);
  const [reviewForm, setReviewForm] = useState({ overallRating: 5, comment: "" });

  const loadAll = async () => {
    try {
      const [evRes, bkRes, wbRes, svRes, payRes, notRes, cartRes] = await Promise.all([
        api.get("/api/events"),
        api.get("/api/bookings/my"),
        api.get("/api/workers/bookings/my"),
        api.get("/api/events/saved-vendors/list"),
        api.get("/api/payments/my"),
        api.get("/api/platform/notifications"),
        api.get("/api/commerce/cart").catch(() => ({ data: { data: { cart: { items: [] }, combinedEstimatedPaise: 0 } } })),
      ]);
      setEvents(evRes.data.data || []);
      setBookings(bkRes.data.data || []);
      setWorkerBookings(wbRes.data.data || []);
      setSavedVendors(svRes.data.data || []);
      setPayments(payRes.data.data || []);
      setNotifications(notRes.data.data || []);
      setCartItems(cartRes.data.data?.cart?.items || []);
      setCartTotalPaise(cartRes.data.data?.combinedEstimatedPaise || 0);
    } catch {
      // ignore initial errors
    }
  };

  useEffect(() => {
    if (!authLoading && !isLogin) {
      navigate("/booknow");
      return;
    }
    if (isLogin) loadAll();
  }, [isLogin, authLoading]);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/events", {
        ...newEvent,
        budgetPaise: Number(newEvent.budgetRupees) * 100,
      });
      toast.success("Event created!");
      setShowNewEvent(false);
      setNewEvent({
        name: "",
        eventCategory: "Birthdays",
        eventDate: "",
        city: "",
        venueAddress: "",
        guestCount: 50,
        budgetRupees: 25000,
      });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create event");
    }
  };

  const openEventWorkspace = async (eventId) => {
    try {
      const res = await api.get(`/api/events/${eventId}`);
      setActiveEventDetail(res.data.data);
      setTab("workspace");
    } catch {
      toast.error("Failed to open event workspace");
    }
  };

  const toggleChecklistItem = async (itemId) => {
    const ev = activeEventDetail.event;
    const updatedChecklist = ev.checklist.map((c) =>
      c._id === itemId ? { ...c, completed: !c.completed } : c
    );
    try {
      const res = await api.put(`/api/events/${ev._id}`, { checklist: updatedChecklist });
      setActiveEventDetail({ ...activeEventDetail, event: res.data.data });
    } catch {
      toast.error("Update failed");
    }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(
        `/api/events/${activeEventDetail.event._id}/invite`,
        inviteForm
      );
      setActiveEventDetail({ ...activeEventDetail, event: res.data.data });
      setInviteForm({ email: "", name: "", role: "CoPlanner" });
      toast.success("Family member invited!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Invite failed");
    }
  };

  const openBookingDetail = async (bookingId) => {
    try {
      const res = await api.get(`/api/bookings/${bookingId}`);
      setSelectedBooking(res.data.data.booking);
      setBookingQuotations(res.data.data.quotations || []);
    } catch {
      toast.error("Failed to load booking details");
    }
  };

  const handleQuotationRespond = async (quotationId, action) => {
    try {
      await api.put(`/api/bookings/${selectedBooking._id}/quotations/${quotationId}/respond`, {
        action,
      });
      toast.success(`Quotation ${action}`);
      await openBookingDetail(selectedBooking._id);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to respond");
    }
  };

  const handlePayAdvance = async (booking, amountPaise) => {
    try {
      const key = `pay_${booking._id}_${Date.now()}`;
      const initRes = await api.post("/api/payments/initiate", {
        bookingId: booking._id,
        amountPaise,
        paymentType: booking.pricing?.paidPaise > 0 ? "Final" : "Advance",
        method: paymentMethod,
        idempotencyKey: key,
      });

      const payment = initRes.data.data;

      if (initRes.data.gatewayConfigured && initRes.data.razorpayKeyId && !["Cash", "BankTransfer"].includes(paymentMethod)) {
        if (!window.Razorpay) {
          await new Promise((resolve) => {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = resolve;
            script.onerror = resolve;
            document.body.appendChild(script);
          });
        }
        if (window.Razorpay) {
          const rzp = new window.Razorpay({
            key: initRes.data.razorpayKeyId,
            amount: payment.amountPaise,
            currency: "INR",
            name: "UtsavSetu",
            description: `Booking ${booking.bookingCode}`,
            order_id: payment.gatewayOrderId,
            handler: async (resp) => {
              await api.post("/api/payments/verify", {
                paymentId: payment._id,
                gatewayPaymentId: resp.razorpay_payment_id,
                gatewaySignature: resp.razorpay_signature,
              });
              toast.success("Payment verified & confirmed!");
              setSelectedBooking(null);
              loadAll();
            },
          });
          rzp.open();
          return;
        }
      }

      const verifyRes = await api.post("/api/payments/verify", {
        paymentId: payment._id,
        manualVerificationNote: `Customer submitted ${paymentMethod} payment`,
      });
      toast.success(
        verifyRes.data.message || "Payment recorded! Check status in Payments."
      );
      setSelectedBooking(null);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Payment failed");
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/api/bookings/${reviewBookingId}/reviews`, reviewForm);
      toast.success("Thank you for your verified review!");
      setReviewBookingId(null);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Review failed");
    }
  };

  const totalSpentPaise = bookings.reduce((s, b) => s + (b.pricing?.paidPaise || 0), 0);
  const totalPendingPaise = bookings
    .filter((b) => b.status !== "Cancelled")
    .reduce((s, b) => s + (b.pricing?.remainingPaise || 0), 0);

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "cart", label: `Event Cart (${cartItems.length})`, icon: ShoppingCart },
    { id: "events", label: `My Events (${events.length})`, icon: CalendarHeart },
    { id: "bookings", label: `Vendor Bookings (${bookings.length})`, icon: ClipboardList },
    { id: "workerBookings", label: `Booked Workers (${workerBookings.length})`, icon: Users },
    { id: "payments", label: "Payments", icon: IndianRupee },
    { id: "saved", label: "Saved Vendors", icon: Bookmark },
    { id: "notifications", label: `Alerts (${notifications.filter((n) => !n.isRead).length})`, icon: Bell },
    { id: "profile", label: "Profile", icon: User },
  ];

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-b md:border-r border-slate-200 p-4 shrink-0">
        <div className="mb-4 px-2">
          <p className="text-xs font-semibold text-orange-600 uppercase">Family Planner</p>
          <h2 className="font-bold text-lg text-slate-900 truncate">{user?.name}</h2>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
        </div>

        <nav className="flex md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition ${
                tab === item.id || (tab === "workspace" && item.id === "events")
                  ? "bg-orange-600 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 max-w-6xl">
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                Customer Overview
              </h1>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={async () => {
                    try {
                      const res = await api.get("/user/export-data");
                      const blob = new Blob([JSON.stringify(res.data.data, null, 2)], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `utsavsetu-personal-data.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success("Personal data exported!");
                    } catch {
                      toast.error("Could not export data");
                    }
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export My Data</span>
                </button>
                <Link
                  to="/ai-planner"
                  className="px-4 py-2 rounded-lg border border-orange-300 text-orange-700 text-xs font-semibold hover:bg-orange-50"
                >
                  AI Event Planner
                </Link>
                <button
                  onClick={() => {
                    setTab("events");
                    setShowNewEvent(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 inline-flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Create Event
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">My Events</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">{events.length}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">Active Bookings</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {bookings.filter((b) => b.status !== "Cancelled").length}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">Total Paid</span>
                <p className="text-2xl font-bold text-emerald-700 mt-1">
                  {formatINR(totalSpentPaise)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">Pending Balance</span>
                <p className="text-2xl font-bold text-orange-700 mt-1">
                  {formatINR(totalPendingPaise)}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="font-bold text-sm text-slate-900 mb-3">Recent Bookings</h3>
              {bookings.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No bookings yet.{" "}
                  <Link to="/explore" className="text-orange-600 font-semibold underline">
                    Explore verified vendors
                  </Link>
                </p>
              ) : (
                <div className="space-y-3">
                  {bookings.slice(0, 5).map((b) => (
                    <div
                      key={b._id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-slate-100 bg-stone-50/50"
                    >
                      <div>
                        <span className="text-xs font-bold text-orange-700">{b.bookingCode}</span>
                        <p className="font-semibold text-sm text-slate-900">
                          {b.vendorId?.businessName}
                        </p>
                        <p className="text-xs text-slate-500">{formatDateIN(b.eventDate)}</p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200 text-slate-800">
                          {t.status?.[b.status] || b.status}
                        </span>
                        <button
                          onClick={() => openBookingDetail(b._id)}
                          className="block ml-auto mt-1 text-xs font-semibold text-orange-600 hover:underline"
                        >
                          Manage / Quote →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "events" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-slate-900">My Events</h1>
              <button
                onClick={() => setShowNewEvent(!showNewEvent)}
                className="px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                New Event
              </button>
            </div>

            {showNewEvent && (
              <form
                onSubmit={handleCreateEvent}
                className="bg-white p-5 rounded-xl border border-orange-200 grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <input
                  type="text"
                  required
                  placeholder="Event Name (e.g., Sister's Wedding)"
                  value={newEvent.name}
                  onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
                <select
                  value={newEvent.eventCategory}
                  onChange={(e) => setNewEvent({ ...newEvent, eventCategory: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="Weddings">Weddings</option>
                  <option value="Birthdays">Birthdays</option>
                  <option value="Griha Pravesh">Griha Pravesh</option>
                  <option value="Anniversaries">Anniversaries</option>
                  <option value="Engagements">Engagements</option>
                  <option value="Satyanarayan Katha">Satyanarayan Katha</option>
                </select>
                <input
                  type="date"
                  required
                  value={newEvent.eventDate}
                  onChange={(e) => setNewEvent({ ...newEvent, eventDate: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="City (e.g., Indore)"
                  value={newEvent.city}
                  onChange={(e) => setNewEvent({ ...newEvent, city: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Guests"
                  value={newEvent.guestCount}
                  onChange={(e) => setNewEvent({ ...newEvent, guestCount: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Budget (₹)"
                  value={newEvent.budgetRupees}
                  onChange={(e) => setNewEvent({ ...newEvent, budgetRupees: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 py-2.5 rounded-lg bg-orange-600 text-white font-semibold text-sm"
                >
                  Create Event Workspace
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {events.map((ev) => (
                <div
                  key={ev._id}
                  className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-xs font-semibold text-orange-700 bg-orange-50 px-2 py-0.5 rounded">
                      {ev.eventCategory}
                    </span>
                    <h3 className="font-bold text-lg text-slate-900 mt-2">{ev.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {formatDateIN(ev.eventDate)} • {ev.city} • {ev.guestCount} guests
                    </p>
                    <p className="text-xs text-slate-700 mt-2">
                      Budget: <strong>{formatINR(ev.budgetPaise)}</strong> • Booked:{" "}
                      <strong>{formatINR(ev.bookedTotalPaise || 0)}</strong>
                    </p>
                  </div>
                  <button
                    onClick={() => openEventWorkspace(ev._id)}
                    className="mt-4 w-full py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-orange-600 transition"
                  >
                    Open Event Workspace
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "workspace" && activeEventDetail && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => setTab("events")}
                className="text-xs font-semibold text-orange-600 hover:underline"
              >
                ← Back to My Events
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}/invite/${activeEventDetail.event._id}`);
                    toast.success("Public Invite & RSVP link copied!");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold"
                >
                  Copy Digital Invite Link
                </button>
                <button
                  onClick={async () => {
                    const res = await api.get(`/api/events/${activeEventDetail.event._id}/weather`);
                    setWeatherInfo(res.data.data);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                >
                  Check Weather Forecast
                </button>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">{activeEventDetail.event.name}</h1>
                <p className="text-xs text-slate-500 mt-1">
                  {activeEventDetail.event.eventCategory} •{" "}
                  {formatDateIN(activeEventDetail.event.eventDate)} • {activeEventDetail.event.city}
                </p>
              </div>
              {activeEventDetail.readiness && (
                <div className="bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-xl min-w-52">
                  <div className="flex justify-between text-xs font-bold text-emerald-900">
                    <span>Event Readiness</span>
                    <span>{activeEventDetail.readiness.scorePercent}%</span>
                  </div>
                  <div className="w-full h-2 bg-emerald-200 rounded-full mt-1.5 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600"
                      style={{ width: `${activeEventDetail.readiness.scorePercent}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-emerald-700 mt-1">
                    Next: {activeEventDetail.readiness.nextAction}
                  </p>
                </div>
              )}
            </div>

            {weatherInfo && (
              <div className="bg-sky-50 border border-sky-200 p-4 rounded-xl text-xs text-sky-900">
                {weatherInfo.available && weatherInfo.daily ? (
                  <span>
                    <strong>{weatherInfo.city} Forecast ({weatherInfo.provider}):</strong> Max{" "}
                    {weatherInfo.daily.temperature_2m_max?.[0]}°C / Min{" "}
                    {weatherInfo.daily.temperature_2m_min?.[0]}°C • Rain probability:{" "}
                    {weatherInfo.daily.precipitation_probability_max?.[0] ?? 0}% (Updated{" "}
                    {new Date(weatherInfo.updatedAt).toLocaleTimeString()})
                  </span>
                ) : (
                  <span>{weatherInfo.message}</span>
                )}
              </div>
            )}

            {/* Smart Budget & Personal Expenses */}
            {activeEventDetail.budgetSummary && (
              <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900">Smart Budget & Expense Tracker</h3>
                  {activeEventDetail.budgetSummary.overBudget && (
                    <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                      Over Budget Alert!
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50">
                    <span className="text-slate-500 block">Target Budget</span>
                    <strong className="text-sm">{formatINR(activeEventDetail.budgetSummary.totalBudgetPaise)}</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50">
                    <span className="text-slate-500 block">Vendor Bookings</span>
                    <strong className="text-sm">{formatINR(activeEventDetail.budgetSummary.confirmedBookingsPaise)}</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50">
                    <span className="text-slate-500 block">Worker Teams</span>
                    <strong className="text-sm">{formatINR(activeEventDetail.budgetSummary.workerTotalPaise)}</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50">
                    <span className="text-slate-500 block">Personal / Offline</span>
                    <strong className="text-sm">{formatINR(activeEventDetail.budgetSummary.personalExpensesPaise)}</strong>
                  </div>
                  <div className="p-3 rounded-lg bg-orange-50">
                    <span className="text-orange-700 block">Remaining</span>
                    <strong className="text-sm text-orange-800">
                      {formatINR(activeEventDetail.budgetSummary.remainingBudgetPaise)}
                    </strong>
                  </div>
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await api.post(`/api/events/${activeEventDetail.event._id}/expenses`, {
                      title: expenseForm.title,
                      category: expenseForm.category,
                      amountPaise: Number(expenseForm.amountRupees) * 100,
                    });
                    setExpenseForm({ title: "", category: "Miscellaneous", amountRupees: 1000 });
                    toast.success("Personal expense added!");
                    openEventWorkspace(activeEventDetail.event._id);
                  }}
                  className="flex flex-wrap gap-2 pt-2 border-t"
                >
                  <input
                    type="text"
                    required
                    placeholder="Personal expense (e.g., Sweets box)"
                    value={expenseForm.title}
                    onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                    className="flex-1 border rounded-lg px-3 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    required
                    placeholder="Amount (₹)"
                    value={expenseForm.amountRupees}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amountRupees: e.target.value })}
                    className="w-28 border rounded-lg px-3 py-1.5 text-xs"
                  />
                  <button className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                    + Add Expense
                  </button>
                </form>

                {activeEventDetail.event.personalExpenses?.length > 0 && (
                  <div className="pt-2 border-t space-y-1.5">
                    {activeEventDetail.event.personalExpenses.map((ex) => (
                      <div key={ex._id} className="flex items-center justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-lg">
                        <span>
                          <strong>{ex.title}</strong> ({formatINR(ex.amountPaise)}) —{" "}
                          <span className={ex.approvalStatus === "PendingApproval" ? "text-amber-700 font-semibold" : "text-emerald-700"}>
                            {ex.approvalStatus || "Approved"}
                          </span>
                        </span>
                        {ex.approvalStatus === "PendingApproval" && (
                          <button
                            type="button"
                            onClick={async () => {
                              await api.put(`/api/events/${activeEventDetail.event._id}/expenses/${ex._id}/approve`);
                              toast.success("Expense approved!");
                              openEventWorkspace(activeEventDetail.event._id);
                            }}
                            className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-semibold"
                          >
                            Approve
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Change Impact Analyzer */}
                <div className="pt-3 border-t space-y-2">
                  <p className="text-xs font-bold text-slate-800 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Change Impact Analyzer (Simulate Date / Guest / Budget Change)</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="number"
                      placeholder="New Guests"
                      value={impactForm.newGuestCount}
                      onChange={(e) => setImpactForm({ ...impactForm, newGuestCount: e.target.value })}
                      className="w-28 border rounded-lg px-2.5 py-1 text-xs"
                    />
                    <input
                      type="date"
                      value={impactForm.newDate}
                      onChange={(e) => setImpactForm({ ...impactForm, newDate: e.target.value })}
                      className="border rounded-lg px-2.5 py-1 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="New Budget (₹)"
                      value={impactForm.newBudgetRupees}
                      onChange={(e) => setImpactForm({ ...impactForm, newBudgetRupees: e.target.value })}
                      className="w-32 border rounded-lg px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await api.post(`/api/events/${activeEventDetail.event._id}/analyze-change`, {
                            newGuestCount: impactForm.newGuestCount ? Number(impactForm.newGuestCount) : undefined,
                            newDate: impactForm.newDate || undefined,
                            newBudgetPaise: impactForm.newBudgetRupees ? Number(impactForm.newBudgetRupees) * 100 : undefined,
                          });
                          setImpactResult(res.data.data);
                        } catch {
                          toast.error("Impact check failed");
                        }
                      }}
                      className="px-3 py-1 rounded-lg bg-amber-600 text-white text-xs font-semibold"
                    >
                      Simulate Impact
                    </button>
                  </div>
                  {impactResult && (
                    <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                      <p className="font-semibold">
                        Affected Vendor Bookings: {impactResult.affectedBookingsCount}
                      </p>
                      {impactResult.impacts?.map((imp, idx) => (
                        <p key={idx}>• {imp}</p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Multi-Function & Guest QR Check-In */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-sm text-slate-900">
                  Multi-Day Functions ({activeEventDetail.event.functions?.length || 0})
                </h3>
                {activeEventDetail.event.functions?.map((fn) => (
                  <div key={fn._id} className="p-2.5 rounded-lg bg-slate-50 border text-xs flex justify-between">
                    <span>
                      <strong>{fn.name}</strong> ({fn.functionType})
                    </span>
                    <span>
                      {formatDateIN(fn.date)} • {formatINR(fn.budgetPaise)}
                    </span>
                  </div>
                ))}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await api.post(`/api/events/${activeEventDetail.event._id}/functions`, {
                      ...fnForm,
                      budgetPaise: Number(fnForm.budgetRupees) * 100,
                    });
                    setFnForm({ name: "", functionType: "Haldi", date: "", guestCount: 80, budgetRupees: 15000 });
                    toast.success("Function added!");
                    openEventWorkspace(activeEventDetail.event._id);
                  }}
                  className="grid grid-cols-2 gap-2 pt-2 border-t"
                >
                  <input
                    type="text"
                    required
                    placeholder="Function (e.g., Haldi)"
                    value={fnForm.name}
                    onChange={(e) => setFnForm({ ...fnForm, name: e.target.value })}
                    className="border rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="date"
                    required
                    value={fnForm.date}
                    onChange={(e) => setFnForm({ ...fnForm, date: e.target.value })}
                    className="border rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    placeholder="Budget (₹)"
                    value={fnForm.budgetRupees}
                    onChange={(e) => setFnForm({ ...fnForm, budgetRupees: e.target.value })}
                    className="border rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <button className="rounded-lg bg-orange-600 text-white text-xs font-semibold">
                    + Add Function
                  </button>
                </form>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                <h3 className="font-bold text-sm text-slate-900">
                  Guests & QR Check-In ({activeEventDetail.event.guests?.length || 0})
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Scan / Enter QR Token (QR-...)"
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                    className="flex-1 border rounded-lg px-2.5 py-1.5 text-xs font-mono"
                  />
                  <button
                    onClick={async () => {
                      try {
                        const res = await api.post(`/api/events/${activeEventDetail.event._id}/checkin`, {
                          qrToken: qrInput.trim(),
                        });
                        toast.success(`Checked in: ${res.data.data.name}`);
                        setQrInput("");
                        openEventWorkspace(activeEventDetail.event._id);
                      } catch (err) {
                        toast.error(err.response?.data?.message || "Check-in failed");
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                  >
                    QR Check-In
                  </button>
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1.5">
                  {activeEventDetail.event.guests?.map((g) => (
                    <div key={g._id} className="p-2 rounded bg-slate-50 text-xs flex justify-between items-center">
                      <span>
                        <strong>{g.name}</strong> ({g.rsvpStatus}) •{" "}
                        <span className="font-mono text-[10px]">{g.qrToken}</span>
                      </span>
                      {g.checkedInAt ? (
                        <span className="text-emerald-700 font-bold">✓ Checked In</span>
                      ) : (
                        <button
                          onClick={async () => {
                            await api.post(`/api/events/${activeEventDetail.event._id}/checkin`, {
                              guestId: g._id,
                            });
                            openEventWorkspace(activeEventDetail.event._id);
                          }}
                          className="text-orange-600 font-semibold"
                        >
                          Check In
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await api.post(`/api/events/${activeEventDetail.event._id}/guests`, guestForm);
                    setGuestForm({ name: "", phone: "", group: "Family" });
                    openEventWorkspace(activeEventDetail.event._id);
                  }}
                  className="flex gap-2 pt-2 border-t"
                >
                  <input
                    type="text"
                    required
                    placeholder="Guest Name"
                    value={guestForm.name}
                    onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })}
                    className="flex-1 border rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <button className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                    + Add Guest
                  </button>
                </form>
              </div>
            </div>

            {/* Event Timeline, Seating Planner & Contingency Plans */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-slate-900">
                    Event Run-Sheet & Timeline ({activeEventDetail.event.timeline?.length || 0})
                  </h3>
                  <button
                    onClick={async () => {
                      const template = [
                        { time: "08:00 AM", title: "Decoration & Mandap Setup", status: "Pending" },
                        { time: "10:00 AM", title: "Catering & Halwai Prep", status: "Pending" },
                        { time: "04:00 PM", title: "Photography & Sound Check", status: "Pending" },
                        { time: "07:00 PM", title: "Main Ceremony & Guest Welcome", status: "Pending" },
                        { time: "09:00 PM", title: "Family Dinner Service", status: "Pending" },
                      ];
                      const res = await api.put(`/api/events/${activeEventDetail.event._id}`, {
                        timeline: [...(activeEventDetail.event.timeline || []), ...template],
                      });
                      setActiveEventDetail({ ...activeEventDetail, event: res.data.data });
                      toast.success("Indian Event Template applied!");
                    }}
                    className="text-[11px] font-semibold text-orange-600 hover:underline"
                  >
                    + Load Template
                  </button>
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {activeEventDetail.event.timeline?.map((tl) => (
                    <div key={tl._id} className="p-2 rounded bg-slate-50 text-xs flex justify-between items-center">
                      <span>
                        <strong>{tl.time}</strong> — {tl.title}
                      </span>
                      <select
                        value={tl.status}
                        onChange={async (e) => {
                          const updated = activeEventDetail.event.timeline.map((item) =>
                            item._id === tl._id ? { ...item, status: e.target.value } : item
                          );
                          const res = await api.put(`/api/events/${activeEventDetail.event._id}`, {
                            timeline: updated,
                          });
                          setActiveEventDetail({ ...activeEventDetail, event: res.data.data });
                        }}
                        className="border rounded px-1.5 py-0.5 text-[11px] bg-white"
                      >
                        {["Pending", "InProgress", "Completed", "Delayed"].map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await api.put(`/api/events/${activeEventDetail.event._id}`, {
                      timeline: [...(activeEventDetail.event.timeline || []), { ...timelineForm, status: "Pending" }],
                    });
                    setActiveEventDetail({ ...activeEventDetail, event: res.data.data });
                    setTimelineForm({ time: "09:00 AM", title: "", vendorName: "" });
                  }}
                  className="flex gap-2 pt-2 border-t"
                >
                  <input
                    type="text"
                    required
                    placeholder="Time"
                    value={timelineForm.time}
                    onChange={(e) => setTimelineForm({ ...timelineForm, time: e.target.value })}
                    className="w-24 border rounded-lg px-2 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Activity (e.g., Pandit Arrival)"
                    value={timelineForm.title}
                    onChange={(e) => setTimelineForm({ ...timelineForm, title: e.target.value })}
                    className="flex-1 border rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <button className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                    Add
                  </button>
                </form>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 mb-2">
                    Seating Zones ({activeEventDetail.event.seatingZones?.length || 0})
                  </h3>
                  <div className="space-y-1.5 mb-2">
                    {activeEventDetail.event.seatingZones?.map((sz, idx) => (
                      <div key={idx} className="p-2 rounded bg-slate-50 text-xs flex justify-between">
                        <span>
                          <strong>{sz.zoneName}</strong> ({sz.tableName})
                        </span>
                        <span>{sz.capacity} seats</span>
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await api.put(`/api/events/${activeEventDetail.event._id}`, {
                        seatingZones: [...(activeEventDetail.event.seatingZones || []), seatingForm],
                      });
                      setActiveEventDetail({ ...activeEventDetail, event: res.data.data });
                      setSeatingForm({ zoneName: "", tableName: "", capacity: 8 });
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Zone (e.g., VIP Family)"
                      value={seatingForm.zoneName}
                      onChange={(e) => setSeatingForm({ ...seatingForm, zoneName: e.target.value })}
                      className="flex-1 border rounded-lg px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min="1"
                      value={seatingForm.capacity}
                      onChange={(e) => setSeatingForm({ ...seatingForm, capacity: Number(e.target.value) })}
                      className="w-16 border rounded-lg px-2 py-1.5 text-xs"
                    />
                    <button className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                      + Zone
                    </button>
                  </form>
                </div>

                <div className="pt-3 border-t">
                  <h3 className="font-bold text-sm text-slate-900 mb-2">
                    Contingency Plans ({activeEventDetail.event.contingencyPlans?.length || 0})
                  </h3>
                  <div className="space-y-1.5 mb-2">
                    {activeEventDetail.event.contingencyPlans?.map((cp, idx) => (
                      <div key={idx} className="p-2 rounded bg-amber-50 text-xs">
                        <strong>{cp.title}:</strong> {cp.backupArrangement}
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await api.put(`/api/events/${activeEventDetail.event._id}`, {
                        contingencyPlans: [...(activeEventDetail.event.contingencyPlans || []), contingencyForm],
                      });
                      setActiveEventDetail({ ...activeEventDetail, event: res.data.data });
                      setContingencyForm({ title: "", backupArrangement: "" });
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Plan (e.g., Rain Backup)"
                      value={contingencyForm.title}
                      onChange={(e) => setContingencyForm({ ...contingencyForm, title: e.target.value })}
                      className="flex-1 border rounded-lg px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Backup arrangement"
                      value={contingencyForm.backupArrangement}
                      onChange={(e) =>
                        setContingencyForm({ ...contingencyForm, backupArrangement: e.target.value })
                      }
                      className="flex-1 border rounded-lg px-2.5 py-1.5 text-xs"
                    />
                    <button className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold">
                      Save
                    </button>
                  </form>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Checklist */}
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <h3 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-1.5">
                  <CheckSquare className="w-4 h-4 text-orange-600" />
                  Event Checklist
                </h3>
                <div className="space-y-2">
                  {activeEventDetail.event.checklist?.map((c) => (
                    <label
                      key={c._id}
                      className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={c.completed}
                        onChange={() => toggleChecklistItem(c._id)}
                      />
                      <span className={c.completed ? "line-through text-slate-400" : ""}>
                        {c.title}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Family Collaboration */}
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <h3 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-orange-600" />
                  Family Members ({activeEventDetail.event.members?.length || 0})
                </h3>
                <div className="space-y-2 mb-4">
                  {activeEventDetail.event.members?.map((m) => (
                    <div
                      key={m._id}
                      className="flex items-center justify-between text-xs p-2 rounded bg-slate-50"
                    >
                      <span>
                        <strong>{m.name || m.email}</strong> ({m.email})
                      </span>
                      <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-semibold">
                        {m.role}
                      </span>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleInviteMember} className="flex flex-wrap gap-2">
                  <input
                    type="email"
                    required
                    placeholder="Family member email"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                  />
                  <select
                    value={inviteForm.role}
                    onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
                    className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-white"
                  >
                    <option value="CoPlanner">CoPlanner</option>
                    <option value="Viewer">Viewer</option>
                  </select>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                  >
                    Invite
                  </button>
                </form>
              </div>

              {/* Gift Registry */}
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <h3 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                  <Gift className="w-4 h-4 text-orange-600" />
                  Gift Registry ({activeEventDetail.event.giftRegistry?.length || 0})
                </h3>
                <div className="space-y-1.5 mb-3">
                  {activeEventDetail.event.giftRegistry?.map((g) => (
                    <div key={g._id} className="flex justify-between text-xs p-2 rounded bg-slate-50">
                      <span>{g.title}</span>
                      <span className={g.reservedBy ? "text-emerald-700 font-semibold" : "text-slate-400"}>
                        {g.reservedBy ? `Reserved by ${g.reservedBy}` : "Available"}
                      </span>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!giftTitle.trim()) return;
                    await api.post(`/api/events/${activeEventDetail.event._id}/gift-registry`, {
                      title: giftTitle,
                      category: "Gift",
                      quantity: 1,
                    });
                    setGiftTitle("");
                    toast.success("Gift added to registry!");
                    openEventWorkspace(activeEventDetail.event._id);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    required
                    placeholder="Add gift item (e.g. Silver Pooja Thali)"
                    value={giftTitle}
                    onChange={(e) => setGiftTitle(e.target.value)}
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                  />
                  <button className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold">
                    Add Gift
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {tab === "bookings" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-slate-900">My Bookings & Quotations</h1>
            {bookings.map((b) => (
              <div
                key={b._id}
                className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <span className="text-xs font-bold text-orange-700">{b.bookingCode}</span>
                  <h3 className="font-bold text-base text-slate-900">
                    {b.vendorId?.businessName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {formatDateIN(b.eventDate)} • {b.eventLocation} • Guests: {b.guestCount}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    <span>
                      Total: <strong>{formatINR(b.pricing?.totalPaise)}</strong>
                    </span>
                    <span className="text-emerald-700">
                      Paid: <strong>{formatINR(b.pricing?.paidPaise)}</strong>
                    </span>
                    <span className="text-orange-700">
                      Remaining: <strong>{formatINR(b.pricing?.remainingPaise)}</strong>
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">
                    {t.status?.[b.status] || b.status}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => openBookingDetail(b._id)}
                      className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold"
                    >
                      View Quote / Pay
                    </button>
                    {b.status === "Completed" && (
                      <button
                        onClick={() => setReviewBookingId(b._id)}
                        className="px-3 py-1.5 rounded-lg border border-emerald-300 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Star className="w-3.5 h-3.5" />
                        Review
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "workerBookings" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-slate-900">Booked Event Workers</h1>
              <Link
                to="/workers"
                className="px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold"
              >
                + Book More Workers
              </Link>
            </div>
            {workerBookings.length === 0 ? (
              <div className="bg-white p-8 rounded-xl border text-center text-sm text-slate-500">
                No workers booked yet. Find Bais, Waiters, Cooks & Helpers on{" "}
                <Link to="/workers" className="text-orange-600 font-semibold underline">
                  Find Workers
                </Link>
                .
              </div>
            ) : (
              workerBookings.map((wb) => (
                <div
                  key={wb._id}
                  className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-xs font-bold text-orange-700">{wb.bookingCode}</span>
                    <h3 className="font-bold text-base text-slate-900">
                      {wb.workerId?.displayName} ({wb.workerCount} worker(s))
                    </h3>
                    <p className="text-xs text-slate-500">
                      {wb.dateKey} • {wb.shift} Shift • {wb.categoryLabel}
                    </p>
                    <p className="text-xs font-semibold text-slate-700 mt-1">
                      Total: {formatINR(wb.pricing?.totalPaise)} • Status: {wb.status}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {["CheckedIn", "Confirmed"].includes(wb.status) && (
                      <button
                        onClick={async () => {
                          await api.put(`/api/workers/bookings/${wb._id}/action`, {
                            action: "ConfirmCompletion",
                          });
                          toast.success("Work confirmed & payout released!");
                          loadAll();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Confirm Completion
                      </button>
                    )}
                    {["Confirmed", "Requested"].includes(wb.status) && (
                      <button
                        onClick={async () => {
                          await api.put(`/api/workers/bookings/${wb._id}/action`, {
                            action: "ReportNoShow",
                          });
                          toast.success("Replacement requested from Operations!");
                          loadAll();
                        }}
                        className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold"
                      >
                        Request Replacement
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "payments" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Payment History & Receipts</h1>
            <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="p-3">Receipt</th>
                    <th className="p-3">Booking</th>
                    <th className="p-3">Method</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p._id} className="border-t border-slate-100">
                      <td className="p-3 font-mono text-xs">{p.receiptNumber}</td>
                      <td className="p-3">{p.bookingId?.bookingCode}</td>
                      <td className="p-3">{p.method}</td>
                      <td className="p-3 font-bold">{formatINR(p.amountPaise)}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span>{p.status}</span>
                          <button
                            onClick={() => printPaymentReceiptPDF(p)}
                            className="text-xs font-semibold text-orange-600 hover:underline"
                          >
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "saved" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Saved Vendors</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {savedVendors.map((v) => (
                <Link
                  key={v._id}
                  to={`/vendors/${v.slug || v._id}`}
                  className="bg-white p-4 rounded-xl border border-slate-200 hover:border-orange-300"
                >
                  <h3 className="font-bold text-slate-900">{v.businessName}</h3>
                  <p className="text-xs text-slate-500">
                    {v.city} • Starting {formatINR(v.startingPricePaise)}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {tab === "notifications" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-slate-900">Notifications</h1>
              <button
                onClick={async () => {
                  await api.put("/api/platform/notifications/read-all");
                  loadAll();
                }}
                className="text-xs font-semibold text-orange-600"
              >
                Mark all read
              </button>
            </div>
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`p-4 rounded-xl border ${
                  n.isRead ? "bg-white border-slate-200" : "bg-orange-50 border-orange-200"
                }`}
              >
                <h4 className="font-bold text-sm text-slate-900">{n.title}</h4>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "cart" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-slate-900">
                Multi-Vendor Event Cart ({cartItems.length})
              </h1>
              <span className="text-sm font-bold text-orange-700">
                Combined Estimate: {formatINR(cartTotalPaise)}
              </span>
            </div>
            {cartItems.length === 0 ? (
              <div className="bg-white p-8 rounded-xl border text-center text-sm text-slate-500">
                Your event cart is empty. Browse{" "}
                <Link to="/explore" className="text-orange-600 font-semibold underline">
                  Vendors & Packages
                </Link>{" "}
                to add services into one combined checkout.
              </div>
            ) : (
              <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
                <div className="space-y-2.5">
                  {cartItems.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50"
                    >
                      <div>
                        <span className="text-[10px] font-bold uppercase text-orange-700">
                          {item.itemType}
                        </span>
                        <h4 className="font-bold text-sm text-slate-900">{item.title}</h4>
                        <p className="text-xs text-slate-500">
                          Qty: {item.quantity} •{" "}
                          {item.eventDate ? formatDateIN(item.eventDate) : "Date TBD"} •{" "}
                          {item.eventLocation || "Venue TBD"}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <strong className="text-sm text-slate-900">
                          {formatINR((item.estimatedPricePaise || 0) * (item.quantity || 1))}
                        </strong>
                        <button
                          onClick={async () => {
                            await api.delete(`/api/commerce/cart/items/${item._id}`);
                            toast.success("Item removed");
                            loadAll();
                          }}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                          title="Remove from cart"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <input
                    type="text"
                    placeholder="Event Venue / Address for enquiries (e.g. Vijay Nagar, Indore)"
                    value={checkoutLocation}
                    onChange={(e) => setCheckoutLocation(e.target.value)}
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                  <button
                    disabled={checkingOut}
                    onClick={async () => {
                      setCheckingOut(true);
                      try {
                        const res = await api.post("/api/commerce/cart/checkout", {
                          eventLocation: checkoutLocation || "TBD",
                        });
                        const { createdBookings = [], createdWorkerBookings = [], failures = [] } =
                          res.data.data || {};
                        toast.success(
                          `Submitted ${createdBookings.length} vendor enquiries & ${createdWorkerBookings.length} worker bookings!`
                        );
                        if (failures.length > 0) {
                          toast.error(`${failures.length} item(s) could not be submitted.`);
                        }
                        loadAll();
                        setTab("bookings");
                      } catch (err) {
                        toast.error(err.response?.data?.message || "Checkout failed");
                      } finally {
                        setCheckingOut(false);
                      }
                    }}
                    className="px-5 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-bold hover:bg-orange-700 disabled:opacity-60"
                  >
                    {checkingOut ? "Submitting Enquiries..." : "Submit Split Enquiries & Checkout"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "profile" && <Profile />}
      </main>

      {/* Booking Quotation & Payment Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-lg">
                Booking {selectedBooking.bookingCode}
              </h3>
              <button onClick={() => setSelectedBooking(null)} className="text-sm text-slate-500">
                Close
              </button>
            </div>

            <RealtimeChatBox
              threadType="booking"
              threadId={selectedBooking._id}
              title={`Chat with ${selectedBooking.vendorId?.businessName || "Vendor"}`}
            />

            {bookingQuotations.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-slate-900">Quotation Revisions</h4>
                {bookingQuotations.map((q) => {
                  const latest = q.revisions[q.revisions.length - 1];
                  return (
                    <div key={q._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="flex justify-between text-xs font-semibold">
                        <span>Version {latest.version}</span>
                        <div className="flex items-center gap-2">
                          <span>Status: {q.status}</span>
                          <button
                            onClick={() => printQuotationPDF(selectedBooking, q)}
                            className="text-orange-600 underline"
                          >
                            Download PDF
                          </button>
                        </div>
                      </div>
                      <ul className="mt-2 space-y-1 text-xs">
                        {latest.items.map((it, idx) => (
                          <li key={idx} className="flex justify-between">
                            <span>
                              {it.serviceName} × {it.quantity}
                            </span>
                            <span>{formatINR(it.totalPaise)}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-3 pt-2 border-t border-slate-200 text-xs space-y-1">
                        <div className="flex justify-between font-bold text-sm">
                          <span>Total</span>
                          <span>{formatINR(latest.totalPaise)}</span>
                        </div>
                        <div className="flex justify-between text-orange-700">
                          <span>Advance Required</span>
                          <span>{formatINR(latest.advanceRequiredPaise)}</span>
                        </div>
                      </div>
                      {q.status === "Sent" && (
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() => handleQuotationRespond(q._id, "Accept")}
                            className="flex-1 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                          >
                            Accept Quote
                          </button>
                          <button
                            onClick={() => handleQuotationRespond(q._id, "RequestChanges")}
                            className="flex-1 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                          >
                            Request Changes
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {selectedBooking.pricing?.remainingPaise > 0 &&
              ["AwaitingPayment", "Confirmed", "InProgress"].includes(selectedBooking.status) && (
                <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 space-y-3">
                  <h4 className="font-bold text-sm text-slate-900">Make Payment</h4>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    <option value="Cash">Cash (Pay & Reconcile)</option>
                    <option value="BankTransfer">Bank Transfer / NEFT</option>
                    <option value="UPI">UPI (Requires Razorpay Key)</option>
                  </select>
                  <div className="flex gap-2">
                    {selectedBooking.pricing.paidPaise === 0 &&
                      selectedBooking.pricing.advancePaise > 0 && (
                        <button
                          onClick={() =>
                            handlePayAdvance(
                              selectedBooking,
                              selectedBooking.pricing.advancePaise
                            )
                          }
                          className="flex-1 py-2.5 rounded-lg bg-orange-600 text-white text-xs font-bold"
                        >
                          Pay Advance ({formatINR(selectedBooking.pricing.advancePaise)})
                        </button>
                      )}
                    <button
                      onClick={() =>
                        handlePayAdvance(
                          selectedBooking,
                          selectedBooking.pricing.remainingPaise
                        )
                      }
                      className="flex-1 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-bold"
                    >
                      Pay Balance ({formatINR(selectedBooking.pricing.remainingPaise)})
                    </button>
                  </div>
                </div>
              )}

            {/* Catering Menu Planner */}
            <div className="border-t pt-3 space-y-2">
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-xs text-slate-700 uppercase">Catering / Service Menu</h4>
                {selectedBooking.cateringMenu?.approvedByCustomer && (
                  <span className="text-[11px] font-bold text-emerald-700">✓ Menu Frozen & Approved</span>
                )}
              </div>
              {selectedBooking.cateringMenu?.items?.length > 0 && (
                <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded">
                  <strong>{selectedBooking.cateringMenu.dietaryType}:</strong>{" "}
                  {selectedBooking.cateringMenu.items.join(", ")}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <select
                  value={menuDiet}
                  onChange={(e) => setMenuDiet(e.target.value)}
                  className="border rounded-lg px-2 py-1.5 text-xs bg-white"
                >
                  <option value="Pure Veg">Pure Veg</option>
                  <option value="Jain Veg">Jain Veg</option>
                  <option value="Veg + Non-Veg">Veg + Non-Veg</option>
                </select>
                <input
                  type="text"
                  placeholder="Menu items (comma separated)"
                  value={menuItemsInput}
                  onChange={(e) => setMenuItemsInput(e.target.value)}
                  className="flex-1 border rounded-lg px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const items = menuItemsInput.split(",").map((s) => s.trim()).filter(Boolean);
                    await api.put(`/api/bookings/${selectedBooking._id}/menu`, {
                      items,
                      dietaryType: menuDiet,
                      approve: true,
                    });
                    toast.success("Menu saved & approved!");
                    openBookingDetail(selectedBooking._id);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Approve Menu
                </button>
              </div>
            </div>

            {/* Booking-Specific Chat */}
            <div className="border-t pt-3 space-y-2">
              <h4 className="font-bold text-xs text-slate-700 uppercase">Booking Conversation</h4>
              <div className="max-h-32 overflow-y-auto space-y-1.5 text-xs">
                {selectedBooking.messages?.map((m, idx) => (
                  <div key={idx} className="p-2 rounded bg-slate-50">
                    <strong>{m.senderName}:</strong> {m.text}
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!chatText.trim()) return;
                  await api.post(`/api/bookings/${selectedBooking._id}/messages`, { text: chatText });
                  setChatText("");
                  openBookingDetail(selectedBooking._id);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Message vendor..."
                  className="flex-1 border rounded-lg px-3 py-1.5 text-xs"
                />
                <button className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewBookingId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-bold text-lg">Rate Your Completed Service</h3>
            <div>
              <label className="text-xs font-semibold block mb-1">Overall Rating (1-5)</label>
              <input
                type="number"
                min="1"
                max="5"
                value={reviewForm.overallRating}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, overallRating: Number(e.target.value) })
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Your Review</label>
              <textarea
                rows={3}
                required
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReviewBookingId(null)}
                className="flex-1 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;
