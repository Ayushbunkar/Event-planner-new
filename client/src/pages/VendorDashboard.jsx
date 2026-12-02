import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../config/Api";
import { useAuth } from "../context/AuthContext";
import { formatINR, formatDateIN, PRICING_MODEL_LABELS } from "../utils/formatters";
import RealtimeChatBox from "../components/RealtimeChatBox";
import { toast } from "react-hot-toast";
import {
  LayoutDashboard,
  Briefcase,
  Calendar,
  ClipboardList,
  Users,
  IndianRupee,
  Plus,
  Trash2,
  Package,
  Crown,
  Building2,
} from "lucide-react";

const VendorDashboard = () => {
  const { isLogin, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState("overview");
  const [dashboard, setDashboard] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newService, setNewService] = useState({
    categoryId: "",
    title: "",
    titleHi: "",
    pricingModel: "fixed",
    basePriceRupees: 2500,
    inclusionsText: "",
    exclusionsText: "",
    imageUrl: "",
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  const [blockDate, setBlockDate] = useState("");
  const [quoteBooking, setQuoteBooking] = useState(null);
  const [chatBooking, setChatBooking] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    serviceName: "",
    unitPriceRupees: 5000,
    quantity: 1,
    travelChargesRupees: 0,
    advanceRequiredRupees: 1500,
    terms: "50% advance on confirmation, balance on event day.",
  });

  const [teamForm, setTeamForm] = useState({ name: "", email: "", role: "Staff" });
  const [equipment, setEquipment] = useState([]);
  const [eqForm, setEqForm] = useState({ itemName: "", category: "Furniture & Tent", totalQuantity: 50, dailyRateRupees: 100 });
  const [b2bProducts, setB2bProducts] = useState([]);
  const [b2bOrders, setB2bOrders] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [branchForm, setBranchForm] = useState({ branchName: "", city: "", pincodes: "", managerName: "" });
  const [travelForm, setTravelForm] = useState({ localTravelFeeRupees: 0, perKmRupees: 18, outstationAvailable: true });

  const loadVendorData = async () => {
    try {
      const [dashRes, bkRes, avRes, catRes, eqRes, b2bProdRes, b2bOrdRes, subRes] = await Promise.all([
        api.get("/api/vendor/me"),
        api.get("/api/bookings/vendor"),
        api.get("/api/vendor/availability"),
        api.get("/api/marketplace/categories"),
        api.get("/api/vendor/equipment"),
        api.get("/api/commerce/b2b/products").catch(() => ({ data: { data: [] } })),
        api.get("/api/commerce/b2b/orders/my").catch(() => ({ data: { data: [] } })),
        api.get("/api/commerce/subscription/me").catch(() => ({ data: { data: null } })),
      ]);
      setDashboard(dashRes.data.data);
      setBookings(bkRes.data.data || []);
      setAvailability(avRes.data.data || []);
      setCategories(catRes.data.data || []);
      setEquipment(eqRes.data.data || []);
      setB2bProducts(b2bProdRes.data.data || []);
      setB2bOrders(b2bOrdRes.data.data || []);
      setSubscription(subRes.data.data || null);
      const tp = dashRes.data.data?.vendor?.travelPricing;
      if (tp) {
        setTravelForm({
          localTravelFeeRupees: Math.round((tp.localTravelFeePaise || 0) / 100),
          perKmRupees: Math.round((tp.perKmPaise || 0) / 100),
          outstationAvailable: tp.outstationAvailable ?? true,
        });
      }
    } catch (err) {
      if (err.response?.status === 404) {
        navigate("/become-vendor");
      } else {
        toast.error("Failed to load vendor dashboard");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !isLogin) {
      navigate("/booknow");
      return;
    }
    if (isLogin) loadVendorData();
  }, [isLogin, authLoading]);

  const handleServiceImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await api.post("/api/vendor/upload-image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setNewService((prev) => ({ ...prev, imageUrl: res.data.url }));
      toast.success("Image uploaded!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/vendor/services", {
        categoryId: newService.categoryId,
        title: newService.title,
        titleHi: newService.titleHi,
        pricingModel: newService.pricingModel,
        basePricePaise: Number(newService.basePriceRupees) * 100,
        inclusions: newService.inclusionsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        exclusions: newService.exclusionsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        media: {
          images: newService.imageUrl ? [newService.imageUrl] : [],
          videos: [],
        },
      });
      toast.success("Service published!");
      setNewService({
        categoryId: "",
        title: "",
        titleHi: "",
        pricingModel: "fixed",
        basePriceRupees: 2500,
        inclusionsText: "",
        exclusionsText: "",
        imageUrl: "",
      });
      loadVendorData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add service");
    }
  };

  const handleDeleteService = async (id) => {
    try {
      await api.delete(`/api/vendor/services/${id}`);
      toast.success("Service removed");
      loadVendorData();
    } catch {
      toast.error("Failed to delete service");
    }
  };

  const handleSendQuotation = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/api/bookings/${quoteBooking._id}/quotations`, {
        items: [
          {
            serviceName: quoteForm.serviceName || "Event Service",
            quantity: Number(quoteForm.quantity),
            unitPricePaise: Number(quoteForm.unitPriceRupees) * 100,
          },
        ],
        travelChargesPaise: Number(quoteForm.travelChargesRupees) * 100,
        advanceRequiredPaise: Number(quoteForm.advanceRequiredRupees) * 100,
        terms: quoteForm.terms,
      });
      toast.success("Quotation sent to customer!");
      setQuoteBooking(null);
      loadVendorData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send quotation");
    }
  };

  const handleBookingStatus = async (bookingId, status) => {
    try {
      await api.put(`/api/bookings/${bookingId}/status`, { status });
      toast.success(`Booking marked ${status}`);
      loadVendorData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Status update failed");
    }
  };

  const handleBlockDate = async (e) => {
    e.preventDefault();
    if (!blockDate) return;
    try {
      await api.post("/api/vendor/availability/block", { dateKey: blockDate });
      toast.success("Date blocked");
      setBlockDate("");
      loadVendorData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not block date");
    }
  };

  const handleAddTeam = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/vendor/team", teamForm);
      toast.success("Team member added");
      setTeamForm({ name: "", email: "", role: "Staff" });
      loadVendorData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add team member");
    }
  };

  if (loading) return <div className="p-10 text-center">Loading Vendor Control Panel...</div>;
  if (!dashboard) return null;

  const { vendor, services, settlements, stats } = dashboard;

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "services", label: `Services (${services.length})`, icon: Briefcase },
    { id: "bookings", label: `Enquiries & Bookings (${bookings.length})`, icon: ClipboardList },
    { id: "calendar", label: "Calendar & Availability", icon: Calendar },
    { id: "equipment", label: `Equipment (${equipment.length})`, icon: Briefcase },
    { id: "team", label: "Team", icon: Users },
    { id: "branches", label: "Branches & Travel", icon: Building2 },
    { id: "b2b", label: "B2B Procurement", icon: Package },
    { id: "subscription", label: "Plan & Billing", icon: Crown },
    { id: "earnings", label: "Earnings & Payouts", icon: IndianRupee },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-white border-b md:border-r border-slate-200 p-4 shrink-0">
        <div className="mb-4 px-2">
          <span
            className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
              vendor.verificationStatus === "Approved"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {vendor.verificationStatus}
          </span>
          <h2 className="font-bold text-base text-slate-900 mt-1 truncate">
            {vendor.businessName}
          </h2>
          <p className="text-xs text-slate-500">{vendor.city}</p>
        </div>

        <nav className="flex md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap ${
                tab === item.id ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex-1 p-4 sm:p-6 max-w-6xl space-y-6">
        {tab === "overview" && (
          <>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Vendor Overview</h1>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">New Enquiries</span>
                <p className="text-2xl font-bold text-orange-600 mt-1">{stats.newEnquiries}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">Confirmed Bookings</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stats.confirmedBookings}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">Net Earnings</span>
                <p className="text-2xl font-bold text-emerald-700 mt-1">
                  {formatINR(stats.netEarningsPaise)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500">Conversion Rate</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stats.conversionRate}%</p>
              </div>
            </div>
          </>
        )}

        {tab === "services" && (
          <div className="space-y-6">
            <h1 className="text-xl font-bold text-slate-900">My Services</h1>
            <form
              onSubmit={handleAddService}
              className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <select
                required
                value={newService.categoryId}
                onChange={(e) => setNewService({ ...newService, categoryId: e.target.value })}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Select Category *</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.nameEn}
                  </option>
                ))}
              </select>
              <select
                value={newService.pricingModel}
                onChange={(e) => setNewService({ ...newService, pricingModel: e.target.value })}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
              >
                {Object.entries(PRICING_MODEL_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Service Title (English) *"
                value={newService.title}
                onChange={(e) => setNewService({ ...newService, title: e.target.value })}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Base Price (₹) *"
                value={newService.basePriceRupees}
                onChange={(e) => setNewService({ ...newService, basePriceRupees: e.target.value })}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Inclusions (comma separated)"
                value={newService.inclusionsText}
                onChange={(e) => setNewService({ ...newService, inclusionsText: e.target.value })}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Exclusions (comma separated)"
                value={newService.exclusionsText}
                onChange={(e) => setNewService({ ...newService, exclusionsText: e.target.value })}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-3 border border-dashed border-slate-300 rounded-lg p-3 bg-slate-50">
                <div className="flex-1">
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Service Photo (Upload or Paste URL)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleServiceImageUpload}
                      disabled={uploadingImage}
                      className="text-xs text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100"
                    />
                    {uploadingImage && (
                      <span className="text-xs text-orange-600 font-semibold">Uploading...</span>
                    )}
                  </div>
                </div>
                <input
                  type="url"
                  placeholder="Or paste image URL (https://...)"
                  value={newService.imageUrl}
                  onChange={(e) => setNewService({ ...newService, imageUrl: e.target.value })}
                  className="sm:w-64 border border-slate-200 bg-white rounded-lg px-3 py-2 text-xs"
                />
                {newService.imageUrl && (
                  <img
                    src={newService.imageUrl}
                    alt="Service preview"
                    className="w-16 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                )}
              </div>
              <button
                type="submit"
                disabled={uploadingImage}
                className="sm:col-span-2 py-2.5 rounded-lg bg-orange-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                Publish Service
              </button>
            </form>

            <div className="space-y-3">
              {services.map((s) => {
                const img = s.media?.images?.[0];
                return (
                  <div
                    key={s._id}
                    className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={img && !img.includes("placehold.co") ? img : "/images/wedding-mandap.webp"}
                        alt={s.title}
                        className="w-16 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 truncate">{s.title}</h3>
                        <p className="text-xs text-slate-500">
                          {s.categoryId?.nameEn} • {PRICING_MODEL_LABELS[s.pricingModel]} •{" "}
                          {formatINR(s.basePricePaise)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteService(s._id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "bookings" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Enquiries & Bookings</h1>
            {bookings.map((b) => (
              <div
                key={b._id}
                className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <span className="text-xs font-bold text-orange-700">{b.bookingCode}</span>
                  <h3 className="font-bold text-slate-900">
                    {b.customerId?.name} ({b.customerId?.phone})
                  </h3>
                  <p className="text-xs text-slate-500">
                    {formatDateIN(b.eventDate)} • {b.eventLocation} • {b.guestCount} guests
                  </p>
                  <p className="text-xs font-semibold text-slate-700 mt-1">
                    Total: {formatINR(b.pricing?.totalPaise)} | Status: {b.status}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 items-center text-xs">
                    <select
                      value={b.crmStage || "New"}
                      onChange={async (e) => {
                        await api.put(`/api/bookings/${b._id}/crm`, { crmStage: e.target.value });
                        toast.success("CRM stage updated");
                        loadVendorData();
                      }}
                      className="border rounded px-2 py-1 bg-slate-50"
                    >
                      {["New", "Contacted", "QuotationSent", "Negotiation", "Converted", "Lost"].map((st) => (
                        <option key={st} value={st}>
                          CRM: {st}
                        </option>
                      ))}
                    </select>
                    <select
                      value={b.vendorArrivalStatus || "NotArrived"}
                      onChange={async (e) => {
                        await api.put(`/api/bookings/${b._id}/crm`, { vendorArrivalStatus: e.target.value });
                        toast.success("Arrival status updated");
                        loadVendorData();
                      }}
                      className="border rounded px-2 py-1 bg-slate-50"
                    >
                      {["NotArrived", "OnTheWay", "Arrived", "Delayed", "SetupComplete"].map((st) => (
                        <option key={st} value={st}>
                          Arrival: {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setQuoteBooking(b)}
                    className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold"
                  >
                    Send Quote
                  </button>
                  <button
                    onClick={() => setChatBooking(b)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                  >
                    Live Chat
                  </button>
                  {b.status === "AwaitingPayment" && (
                    <button
                      onClick={() => handleBookingStatus(b._id, "Confirmed")}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Confirm
                    </button>
                  )}
                  {b.status === "Confirmed" && (
                    <button
                      onClick={() => handleBookingStatus(b._id, "Completed")}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "calendar" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Calendar & Availability</h1>
            <form onSubmit={handleBlockDate} className="bg-white p-4 rounded-xl border flex gap-3">
              <input
                type="date"
                required
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Block Date
              </button>
            </form>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {availability.map((slot) => (
                <div
                  key={slot._id}
                  className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <strong className="block text-sm">{slot.dateKey}</strong>
                    <span
                      className={
                        slot.status === "Booked" ? "text-emerald-700 font-bold" : "text-amber-700"
                      }
                    >
                      {slot.status}
                    </span>
                  </div>
                  {slot.status === "Blocked" && (
                    <button
                      onClick={async () => {
                        await api.delete(`/api/vendor/availability/block/${slot.dateKey}`);
                        loadVendorData();
                      }}
                      className="text-red-600 font-semibold"
                    >
                      Unblock
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "equipment" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Equipment Inventory</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post("/api/vendor/equipment", {
                  itemName: eqForm.itemName,
                  category: eqForm.category,
                  totalQuantity: Number(eqForm.totalQuantity),
                  dailyRatePaise: Number(eqForm.dailyRateRupees) * 100,
                });
                setEqForm({ itemName: "", category: "Furniture & Tent", totalQuantity: 50, dailyRateRupees: 100 });
                toast.success("Equipment added!");
                loadVendorData();
              }}
              className="bg-white p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-4 gap-2"
            >
              <input
                type="text"
                required
                placeholder="Item (e.g., Plastic Chairs)"
                value={eqForm.itemName}
                onChange={(e) => setEqForm({ ...eqForm, itemName: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Total Qty"
                value={eqForm.totalQuantity}
                onChange={(e) => setEqForm({ ...eqForm, totalQuantity: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Daily Rate (₹)"
                value={eqForm.dailyRateRupees}
                onChange={(e) => setEqForm({ ...eqForm, dailyRateRupees: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <button className="bg-orange-600 text-white rounded-lg text-xs font-semibold py-2">
                + Add Equipment
              </button>
            </form>
            <div className="space-y-2">
              {equipment.map((eq) => (
                <div key={eq._id} className="bg-white p-4 rounded-xl border flex justify-between items-center text-sm">
                  <div>
                    <strong>{eq.itemName}</strong> ({eq.category})
                    <p className="text-xs text-slate-500">
                      Available: {eq.totalQuantity - eq.bookedQuantity - eq.damagedQuantity} / {eq.totalQuantity} •{" "}
                      {formatINR(eq.dailyRatePaise)}/day
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      await api.delete(`/api/vendor/equipment/${eq._id}`);
                      loadVendorData();
                    }}
                    className="text-red-600 text-xs font-semibold"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "team" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Team Management</h1>
            <form onSubmit={handleAddTeam} className="bg-white p-4 rounded-xl border flex flex-wrap gap-2">
              <input
                type="text"
                required
                placeholder="Name"
                value={teamForm.name}
                onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={teamForm.email}
                onChange={(e) => setTeamForm({ ...teamForm, email: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={teamForm.role}
                onChange={(e) => setTeamForm({ ...teamForm, role: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="Manager">Manager</option>
                <option value="Staff">Staff</option>
                <option value="Accountant">Accountant</option>
              </select>
              <button className="px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold">
                Add Member
              </button>
            </form>
            <div className="space-y-2">
              {vendor.teamMembers?.map((m) => (
                <div key={m._id} className="bg-white p-3 rounded-xl border flex justify-between text-sm">
                  <span>
                    <strong>{m.name}</strong> ({m.email})
                  </span>
                  <span className="text-xs font-semibold text-slate-600">{m.role}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "earnings" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Earnings & Settlements</h1>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-xl border">
                <span className="text-xs text-slate-500">Gross Revenue</span>
                <p className="text-xl font-bold">{formatINR(stats.totalRevenuePaise)}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border">
                <span className="text-xs text-slate-500">Platform Commission</span>
                <p className="text-xl font-bold text-red-600">
                  -{formatINR(stats.platformCommissionPaise)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border">
                <span className="text-xs text-slate-500">Net Payable</span>
                <p className="text-xl font-bold text-emerald-700">
                  {formatINR(stats.netEarningsPaise)}
                </p>
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border">
              <h3 className="font-bold text-sm mb-2">Settlements ({settlements.length})</h3>
              {settlements.map((s) => (
                <div key={s._id} className="py-2 border-t text-xs flex justify-between">
                  <span>Ref: {s.payoutReference || "Pending"}</span>
                  <strong>{formatINR(s.netPayoutPaise)} ({s.status})</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "branches" && (
          <div className="space-y-5">
            <h1 className="text-xl font-bold text-slate-900">Multi-Branch & Travel Pricing</h1>
            <div className="bg-white p-5 rounded-xl border space-y-3">
              <h3 className="font-bold text-sm">Travel & Service Coverage Pricing</h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await api.put("/api/vendor/me", {
                    travelPricing: {
                      localTravelFeePaise: Number(travelForm.localTravelFeeRupees) * 100,
                      perKmPaise: Number(travelForm.perKmRupees) * 100,
                      outstationAvailable: travelForm.outstationAvailable,
                    },
                  });
                  toast.success("Travel pricing updated!");
                  loadVendorData();
                }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-3"
              >
                <div>
                  <label className="text-xs text-slate-500 block mb-1">Local Travel Fee (₹)</label>
                  <input
                    type="number"
                    value={travelForm.localTravelFeeRupees}
                    onChange={(e) => setTravelForm({ ...travelForm, localTravelFeeRupees: e.target.value })}
                    className="w-full border rounded-lg px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 block mb-1">Outstation Per-Km (₹)</label>
                  <input
                    type="number"
                    value={travelForm.perKmRupees}
                    onChange={(e) => setTravelForm({ ...travelForm, perKmRupees: e.target.value })}
                    className="w-full border rounded-lg px-3 py-1.5 text-sm"
                  />
                </div>
                <div className="flex items-end gap-3">
                  <label className="flex items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={travelForm.outstationAvailable}
                      onChange={(e) => setTravelForm({ ...travelForm, outstationAvailable: e.target.checked })}
                    />
                    <span>Outstation OK</span>
                  </label>
                  <button className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                    Save Travel
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white p-5 rounded-xl border space-y-3">
              <h3 className="font-bold text-sm">Branches ({vendor.branches?.length || 0})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {vendor.branches?.map((br, idx) => (
                  <div key={idx} className="p-3 rounded-lg border bg-slate-50 text-xs">
                    <strong className="text-slate-900">{br.branchName}</strong> ({br.city})
                    <p className="text-slate-500 mt-0.5">
                      Manager: {br.managerName || "Owner"} • PINs: {(br.pincodes || []).join(", ") || "All"}
                    </p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const updated = [
                    ...(vendor.branches || []),
                    {
                      branchName: branchForm.branchName,
                      city: branchForm.city,
                      pincodes: branchForm.pincodes.split(",").map((s) => s.trim()).filter(Boolean),
                      managerName: branchForm.managerName,
                    },
                  ];
                  await api.put("/api/vendor/me", { branches: updated });
                  setBranchForm({ branchName: "", city: "", pincodes: "", managerName: "" });
                  toast.success("Branch added!");
                  loadVendorData();
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t"
              >
                <input
                  required
                  placeholder="Branch Name (e.g. Bhopal)"
                  value={branchForm.branchName}
                  onChange={(e) => setBranchForm({ ...branchForm, branchName: e.target.value })}
                  className="border rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  required
                  placeholder="City"
                  value={branchForm.city}
                  onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })}
                  className="border rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Manager Name"
                  value={branchForm.managerName}
                  onChange={(e) => setBranchForm({ ...branchForm, managerName: e.target.value })}
                  className="border rounded-lg px-2.5 py-1.5 text-xs"
                />
                <button className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold">
                  + Add Branch
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === "b2b" && (
          <div className="space-y-5">
            <h1 className="text-xl font-bold text-slate-900">B2B Supplier & Wholesale Procurement</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {b2bProducts.map((p) => (
                <div key={p._id} className="bg-white p-4 rounded-xl border flex flex-col justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-orange-700">{p.category}</span>
                    <h4 className="font-bold text-sm text-slate-900">{p.name}</h4>
                    <p className="text-xs text-slate-500">
                      Supplier: {p.supplierName} ({p.city}) • MOQ: {p.minOrderQty} {p.unit}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t">
                    <strong className="text-sm text-emerald-700">
                      {formatINR(p.wholesalePricePaise)} / {p.unit}
                    </strong>
                    <button
                      onClick={async () => {
                        await api.post("/api/commerce/b2b/orders", {
                          items: [{ productId: p._id, quantity: p.minOrderQty }],
                        });
                        toast.success(`PO placed for ${p.minOrderQty} ${p.unit}!`);
                        loadVendorData();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                    >
                      Order MOQ ({p.minOrderQty})
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-white p-4 rounded-xl border">
              <h3 className="font-bold text-sm mb-2">My Purchase Orders ({b2bOrders.length})</h3>
              {b2bOrders.map((po) => (
                <div key={po._id} className="py-2 border-t text-xs flex justify-between">
                  <span>{po.orderCode} • {po.items?.map((i) => `${i.name} x${i.quantity}`).join(", ")}</span>
                  <strong>{formatINR(po.totalAmountPaise)} ({po.status})</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "subscription" && (
          <div className="space-y-5">
            <h1 className="text-xl font-bold text-slate-900">Vendor Subscription Plan</h1>
            <div className="bg-white p-5 rounded-xl border">
              <p className="text-xs text-slate-500">Current Plan</p>
              <h3 className="text-lg font-bold text-orange-700">
                {subscription?.planName || "Free"} ({subscription?.status || "Active"})
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { name: "Free", price: "₹0/mo", desc: "Basic profile, limited catalogue & standard enquiries." },
                { name: "Professional", price: "₹1,499/mo", desc: "Unlimited services, advanced calendar & analytics." },
                { name: "Business", price: "₹3,499/mo", desc: "Multi-branch management, team roles & priority RFQ leads." },
              ].map((pl) => (
                <div key={pl.name} className="bg-white p-5 rounded-xl border flex flex-col justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-base text-slate-900">{pl.name}</h4>
                    <p className="text-xl font-extrabold text-orange-600 mt-1">{pl.price}</p>
                    <p className="text-xs text-slate-600 mt-2">{pl.desc}</p>
                  </div>
                  <button
                    disabled={subscription?.planName === pl.name}
                    onClick={async () => {
                      await api.post("/api/commerce/subscription/upgrade", { planName: pl.name });
                      toast.success(`Switched to ${pl.name} plan!`);
                      loadVendorData();
                    }}
                    className="w-full py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40"
                  >
                    {subscription?.planName === pl.name ? "Current Plan" : `Select ${pl.name}`}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {quoteBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSendQuotation}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3"
          >
            <h3 className="font-bold text-lg">Send Quotation ({quoteBooking.bookingCode})</h3>
            <input
              type="text"
              required
              placeholder="Service Description"
              value={quoteForm.serviceName}
              onChange={(e) => setQuoteForm({ ...quoteForm, serviceName: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                placeholder="Unit Price (₹)"
                value={quoteForm.unitPriceRupees}
                onChange={(e) => setQuoteForm({ ...quoteForm, unitPriceRupees: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Advance (₹)"
                value={quoteForm.advanceRequiredRupees}
                onChange={(e) =>
                  setQuoteForm({ ...quoteForm, advanceRequiredRupees: e.target.value })
                }
                className="border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={quoteForm.terms}
              onChange={(e) => setQuoteForm({ ...quoteForm, terms: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setQuoteBooking(null)}
                className="flex-1 py-2 rounded-lg border text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold"
              >
                Send Quote
              </button>
            </div>
          </form>
        </div>
      )}

      {chatBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-base">
                Chat — {chatBooking.bookingCode}
              </h3>
              <button
                onClick={() => setChatBooking(null)}
                className="text-xs text-slate-500 font-semibold"
              >
                Close
              </button>
            </div>
            <RealtimeChatBox
              threadType="booking"
              threadId={chatBooking._id}
              title={`Customer: ${chatBooking.customerId?.name || "Customer"}`}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorDashboard;
