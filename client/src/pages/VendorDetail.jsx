import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../config/Api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { formatINR, PRICING_MODEL_LABELS } from "../utils/formatters";
import { getVendorImage } from "../utils/mediaAssets";
import SafeImage from "../components/SafeImage";
import Footer from "../components/Footer";
import { toast } from "react-hot-toast";
import {
  MapPin,
  ShieldCheck,
  Star,
  CheckCircle2,
  XCircle,
  Bookmark,
  Calendar,
  ShoppingCart,
  Video,
} from "lucide-react";

const VendorDetail = () => {
  const { idOrSlug } = useParams();
  const { isLogin } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [myEvents, setMyEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [saved, setSaved] = useState(false);

  const [bookingForm, setBookingForm] = useState({
    eventId: "",
    eventDate: "",
    startTime: "10:00",
    endTime: "21:00",
    eventLocation: "",
    guestCount: 50,
    couponCode: "",
    specialInstructions: "",
    mode: "enquiry",
    categoryAnswers: {},
  });
  const [submitting, setSubmitting] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [bookingConsult, setBookingConsult] = useState(false);
  const [consultForm, setConsultForm] = useState({
    visitType: "venue_visit",
    dateKey: "",
    timeSlot: "11:00",
    notes: "",
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/api/marketplace/vendors/${idOrSlug}`);
        setData(res.data.data);
        if (res.data.data?.services?.length > 0) {
          setSelectedService(res.data.data.services[0]);
        }
        if (isLogin) {
          const evRes = await api.get("/api/events");
          setMyEvents(evRes.data.data || []);
        }
      } catch (err) {
        toast.error("Vendor not found");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [idOrSlug, isLogin]);

  const handleSaveVendor = async () => {
    if (!isLogin) return toast.error(t.loginRequired);
    try {
      const res = await api.post(`/api/events/saved-vendors/${data.vendor._id}`);
      setSaved(res.data.saved);
      toast.success(res.data.saved ? "Vendor saved!" : "Removed from saved");
    } catch {
      toast.error("Could not update saved vendors");
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!isLogin) {
      toast.error(t.loginRequired);
      return navigate("/booknow");
    }
    setSubmitting(true);
    try {
      const res = await api.post("/api/bookings", {
        vendorId: data.vendor._id,
        serviceId: selectedService?._id || null,
        eventId: bookingForm.eventId || null,
        eventDate: bookingForm.eventDate,
        startTime: bookingForm.startTime,
        endTime: bookingForm.endTime,
        eventLocation: bookingForm.eventLocation,
        city: data.vendor.city,
        guestCount: Number(bookingForm.guestCount),
        couponCode: bookingForm.couponCode,
        specialInstructions: bookingForm.specialInstructions,
        categoryAnswers: bookingForm.categoryAnswers,
        mode: bookingForm.mode,
      });
      toast.success(`Booking ${res.data.data.bookingCode} created!`);
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCart = async () => {
    if (!isLogin) {
      toast.error(t.loginRequired);
      return navigate("/booknow");
    }
    setAddingToCart(true);
    try {
      await api.post("/api/commerce/cart/items", {
        eventId: bookingForm.eventId || null,
        itemType: "vendor_service",
        vendorId: data.vendor._id,
        serviceId: selectedService?._id || null,
        title: selectedService ? `${data.vendor.businessName} — ${selectedService.title}` : data.vendor.businessName,
        eventDate: bookingForm.eventDate || undefined,
        quantity: 1,
        durationUnits: 1,
        estimatedPricePaise: selectedService?.basePricePaise || data.vendor.startingPricePaise || 0,
        eventLocation: bookingForm.eventLocation || data.vendor.city,
        notes: bookingForm.specialInstructions || "",
      });
      toast.success("Added to your Event Cart!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add to cart");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBookConsultation = async (e) => {
    e.preventDefault();
    if (!isLogin) {
      toast.error(t.loginRequired);
      return navigate("/booknow");
    }
    setBookingConsult(true);
    try {
      await api.post("/api/commerce/consultations", {
        vendorId: data.vendor._id,
        visitType: consultForm.visitType,
        dateKey: consultForm.dateKey,
        timeSlot: consultForm.timeSlot,
        notes: consultForm.notes,
      });
      toast.success("Site visit / consultation scheduled!");
      setConsultForm({ visitType: "venue_visit", dateKey: "", timeSlot: "11:00", notes: "" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not schedule consultation");
    } finally {
      setBookingConsult(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-slate-500">Loading vendor profile...</div>;
  }
  if (!data?.vendor) {
    return <div className="p-10 text-center text-red-600">Vendor not found.</div>;
  }

  const { vendor, services, reviews } = data;
  const dynamicFields = selectedService?.categoryId?.bookingFieldsSchema || [];

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex-1">
        {/* Vendor Header */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden mb-6">
          <div className="h-48 sm:h-64 w-full">
            <SafeImage
              src={getVendorImage(vendor)}
              alt={`${vendor.businessName} cover`}
              eager
              badge={
                vendor.coverImage && !vendor.coverImage.includes("placehold.co")
                  ? "Vendor Cover"
                  : "Illustrative Category Photo"
              }
            />
          </div>
          <div className="p-6">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 text-xs font-semibold">
                  {vendor.vendorType}
                </span>
                {vendor.verificationStatus === "Approved" && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {t.verifiedBadge}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
                {vendor.businessName}
              </h1>
              <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-1">
                <MapPin className="w-4 h-4 text-orange-600" />
                {vendor.locality ? `${vendor.locality}, ` : ""}
                {vendor.city} • {vendor.experienceYears} years experience
              </p>
              <p className="text-sm text-slate-700 mt-3 max-w-2xl">{vendor.description}</p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 px-3 py-1 rounded-lg font-bold text-sm">
                  <Star className="w-4 h-4 fill-emerald-600" />
                  <span>{vendor.ratingAvg || "New"}</span>
                  <span className="text-xs font-normal">({vendor.reviewCount})</span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {t.startingFrom}{" "}
                  <strong className="text-slate-900">{formatINR(vendor.startingPricePaise)}</strong>
                </div>
              </div>
              <button
                onClick={handleSaveVendor}
                className={`p-2.5 rounded-xl border transition ${
                  saved
                    ? "bg-orange-50 border-orange-300 text-orange-600"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
                title="Save Vendor"
              >
                <Bookmark className="w-5 h-5" />
              </button>
            </div>
          </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Services & Reviews */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">
                {lang === "hi" ? "उपलब्ध सेवाएं और पारदर्शी कीमतें" : "Services & Transparent Pricing"}
              </h2>
              <div className="space-y-4">
                {services.map((svc) => {
                  const isSelected = selectedService?._id === svc._id;
                  return (
                    <div
                      key={svc._id}
                      onClick={() => setSelectedService(svc)}
                      className={`p-4 rounded-xl border cursor-pointer transition ${
                        isSelected
                          ? "border-orange-500 bg-orange-50/40"
                          : "border-slate-200 hover:border-orange-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {svc.media?.images?.[0] && !svc.media.images[0].includes("placehold.co") && (
                            <img
                              src={svc.media.images[0]}
                              alt={svc.title}
                              className="w-20 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          )}
                          <div>
                            <h3 className="font-bold text-base text-slate-900">
                              {lang === "hi" && svc.titleHi ? svc.titleHi : svc.title}
                            </h3>
                            <span className="text-xs text-slate-500">
                              {PRICING_MODEL_LABELS[svc.pricingModel] || svc.pricingModel}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-lg font-extrabold text-orange-700">
                            {formatINR(svc.basePricePaise)}
                          </span>
                          {svc.minBookingPaise > 0 && (
                            <span className="block text-[11px] text-slate-500">
                              Min booking: {formatINR(svc.minBookingPaise)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <strong className="text-emerald-700 block mb-1">Inclusions:</strong>
                          {svc.inclusions?.map((inc, idx) => (
                            <div key={idx} className="flex items-center gap-1 text-slate-700">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>{inc}</span>
                            </div>
                          ))}
                        </div>
                        {svc.exclusions?.length > 0 && (
                          <div>
                            <strong className="text-slate-600 block mb-1">Exclusions / Extra:</strong>
                            {svc.exclusions.map((exc, idx) => (
                              <div key={idx} className="flex items-center gap-1 text-slate-500">
                                <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{exc}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Verified Reviews */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">
                Verified Customer Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">No reviews yet. Be the first after booking!</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev._id} className="border-b border-slate-100 pb-4 last:border-0">
                      <div className="flex items-center justify-between">
                        <strong className="text-sm text-slate-900">
                          {rev.customerId?.name || "Verified Customer"}
                        </strong>
                        <span className="text-xs font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                          ★ {rev.overallRating}/5
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 mt-1">{rev.comment}</p>
                      {rev.vendorReply && (
                        <div className="mt-2 ml-4 p-2.5 rounded-lg bg-slate-50 text-xs text-slate-600">
                          <strong>Vendor Reply:</strong> {rev.vendorReply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Category-Specific Dynamic Booking Form */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 h-fit sticky top-20">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-orange-600" />
              <span>{t.bookNow}</span>
            </h2>
            {selectedService && (
              <p className="text-xs text-orange-700 font-semibold mt-1">
                Selected: {selectedService.title} ({formatINR(selectedService.basePricePaise)})
              </p>
            )}

            <form onSubmit={handleBookingSubmit} className="mt-4 space-y-3">
              {myEvents.length > 0 && (
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Attach to My Event (Optional)
                  </label>
                  <select
                    value={bookingForm.eventId}
                    onChange={(e) => setBookingForm({ ...bookingForm, eventId: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Standalone Booking</option>
                    {myEvents.map((ev) => (
                      <option key={ev._id} value={ev._id}>
                        {ev.name} ({ev.city})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Event Date *
                </label>
                <input
                  type="date"
                  required
                  value={bookingForm.eventDate}
                  onChange={(e) => setBookingForm({ ...bookingForm, eventDate: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={bookingForm.startTime}
                    onChange={(e) => setBookingForm({ ...bookingForm, startTime: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Guest Count
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={bookingForm.guestCount}
                    onChange={(e) => setBookingForm({ ...bookingForm, guestCount: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Venue / Home Address *
                </label>
                <input
                  type="text"
                  required
                  placeholder="House / Garden address & locality"
                  value={bookingForm.eventLocation}
                  onChange={(e) =>
                    setBookingForm({ ...bookingForm, eventLocation: e.target.value })
                  }
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              {/* Dynamic Category-Specific Fields */}
              {dynamicFields.map((field) => (
                <div key={field.key}>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    {lang === "hi" ? field.labelHi : field.labelEn}
                    {field.required ? " *" : ""}
                  </label>
                  {field.type === "select" ? (
                    <select
                      required={field.required}
                      value={bookingForm.categoryAnswers[field.key] || ""}
                      onChange={(e) =>
                        setBookingForm({
                          ...bookingForm,
                          categoryAnswers: {
                            ...bookingForm.categoryAnswers,
                            [field.key]: e.target.value,
                          },
                        })
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Select...</option>
                      {field.options?.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : field.type === "boolean" ? (
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(bookingForm.categoryAnswers[field.key])}
                        onChange={(e) =>
                          setBookingForm({
                            ...bookingForm,
                            categoryAnswers: {
                              ...bookingForm.categoryAnswers,
                              [field.key]: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Yes</span>
                    </label>
                  ) : (
                    <input
                      type={field.type === "number" ? "number" : "text"}
                      required={field.required}
                      value={bookingForm.categoryAnswers[field.key] || ""}
                      onChange={(e) =>
                        setBookingForm({
                          ...bookingForm,
                          categoryAnswers: {
                            ...bookingForm.categoryAnswers,
                            [field.key]: e.target.value,
                          },
                        })
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  )}
                </div>
              ))}

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Coupon Code (Try SHUBH500)
                </label>
                <input
                  type="text"
                  value={bookingForm.couponCode}
                  onChange={(e) => setBookingForm({ ...bookingForm, couponCode: e.target.value })}
                  placeholder="Optional promo code"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm uppercase"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Booking Mode
                </label>
                <select
                  value={bookingForm.mode}
                  onChange={(e) => setBookingForm({ ...bookingForm, mode: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="enquiry">Request Custom Quotation (Free)</option>
                  <option value="direct_booking">Direct Book & Pay Advance</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-orange-600 text-white font-bold text-sm hover:bg-orange-700 transition disabled:opacity-60"
              >
                {submitting ? "Submitting..." : t.bookNow}
              </button>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={addingToCart}
                className="w-full py-2.5 rounded-xl border border-orange-300 bg-orange-50 text-orange-700 font-semibold text-sm hover:bg-orange-100 transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{addingToCart ? "Adding..." : "Add to Event Cart"}</span>
              </button>
            </form>

            {/* Site Visit & Consultation Scheduling */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-2">
                <Video className="w-4 h-4 text-emerald-600" />
                <span>Book Site Visit / Consultation</span>
              </h3>
              <form onSubmit={handleBookConsultation} className="space-y-2.5">
                <select
                  value={consultForm.visitType}
                  onChange={(e) => setConsultForm({ ...consultForm, visitType: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-xs bg-white"
                >
                  <option value="venue_visit">In-Person Venue / Garden Visit</option>
                  <option value="catering_tasting">Catering Tasting</option>
                  <option value="decor_consult">Decor & Theme Consultation</option>
                  <option value="virtual_call">Virtual Video Consultation</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    required
                    value={consultForm.dateKey}
                    onChange={(e) => setConsultForm({ ...consultForm, dateKey: e.target.value })}
                    className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={consultForm.timeSlot}
                    onChange={(e) => setConsultForm({ ...consultForm, timeSlot: e.target.value })}
                    className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="10:00">10:00 AM</option>
                    <option value="11:00">11:00 AM</option>
                    <option value="14:00">02:00 PM</option>
                    <option value="16:00">04:00 PM</option>
                    <option value="18:00">06:00 PM</option>
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Optional notes (e.g. tasting menu preference)"
                  value={consultForm.notes}
                  onChange={(e) => setConsultForm({ ...consultForm, notes: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={bookingConsult}
                  className="w-full py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60"
                >
                  {bookingConsult ? "Scheduling..." : "Schedule Free Visit / Call"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default VendorDetail;
