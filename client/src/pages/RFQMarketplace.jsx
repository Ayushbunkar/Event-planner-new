import React, { useEffect, useState } from "react";
import api from "../config/Api";
import { useAuth } from "../context/AuthContext";
import { formatINR } from "../utils/formatters";
import Footer from "../components/Footer";
import RealtimeChatBox from "../components/RealtimeChatBox";
import { toast } from "react-hot-toast";
import { FileText, Plus, Award, Send, MapPin, Calendar, Users } from "lucide-react";

const RFQMarketplace = () => {
  const { isLogin, user } = useAuth();
  const isVendor = user?.role === "vendor";

  const [rfqs, setRfqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    title: "",
    categorySlug: "catering",
    city: "Indore",
    eventDate: "",
    guestCount: 150,
    maxBudgetRupees: 35000,
    description: "",
    isPublic: true,
  });

  const [bidForms, setBidForms] = useState({});

  const loadRfqs = async () => {
    if (!isLogin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get("/api/commerce/rfq");
      setRfqs(res.data.data || []);
    } catch {
      toast.error("Could not load RFQs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRfqs();
  }, [isLogin]);

  const handleCreateRfq = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/commerce/rfq", {
        title: form.title,
        categorySlug: form.categorySlug,
        city: form.city,
        eventDate: form.eventDate,
        guestCount: Number(form.guestCount),
        maxBudgetPaise: Math.round(Number(form.maxBudgetRupees) * 100),
        description: form.description,
        isPublic: form.isPublic,
      });
      toast.success("Quotation request published to matching vendors!");
      setShowCreate(false);
      setForm({
        title: "",
        categorySlug: "catering",
        city: "Indore",
        eventDate: "",
        guestCount: 150,
        maxBudgetRupees: 35000,
        description: "",
        isPublic: true,
      });
      loadRfqs();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to publish RFQ");
    }
  };

  const handleSubmitBid = async (rfqId) => {
    const b = bidForms[rfqId] || {};
    if (!b.amountRupees) return toast.error("Enter your quote amount in ₹");
    try {
      await api.post(`/api/commerce/rfq/${rfqId}/bids`, {
        amountPaise: Math.round(Number(b.amountRupees) * 100),
        inclusions: b.inclusions || "",
        exclusions: b.exclusions || "",
        notes: b.notes || "",
      });
      toast.success("Quotation submitted!");
      loadRfqs();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit bid");
    }
  };

  const handleAwardBid = async (rfqId, bidId) => {
    try {
      const res = await api.post(`/api/commerce/rfq/${rfqId}/award/${bidId}`);
      toast.success(
        `Bid awarded! Booking ${res.data.data?.booking?.bookingCode || ""} created.`
      );
      loadRfqs();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not award bid");
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-7 h-7 text-orange-600" />
              <span>Reverse-Bidding & Custom Quote Marketplace (RFQ)</span>
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {isVendor
                ? "Browse open customer requirements and submit competitive quotations."
                : "Post your exact budget & requirements — verified vendors will send custom quotations to compare."}
            </p>
          </div>
          {isLogin && !isVendor && (
            <button
              onClick={() => setShowCreate(!showCreate)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
            >
              <Plus className="w-4 h-4" />
              <span>Post Requirement</span>
            </button>
          )}
        </div>

        {!isLogin ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-slate-700 font-medium">
              Please login to post requirements or submit vendor quotations.
            </p>
          </div>
        ) : (
          <>
            {showCreate && !isVendor && (
              <form
                onSubmit={handleCreateRfq}
                className="bg-white rounded-2xl border border-orange-200 p-6 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Requirement Title *
                  </label>
                  <input
                    required
                    placeholder="e.g. Wedding Photographer & Videographer for 2 Days in Bhopal"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Category
                  </label>
                  <select
                    value={form.categorySlug}
                    onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    <option value="catering">Food & Catering</option>
                    <option value="decoration">Tent & Mandap Decor</option>
                    <option value="photography">Photography & Video</option>
                    <option value="venue">Venue & Garden</option>
                    <option value="dj-music">DJ, Sound & Lighting</option>
                    <option value="makeup">Bridal Makeup</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">City</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Event Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">
                      Guests
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={form.guestCount}
                      onChange={(e) => setForm({ ...form, guestCount: e.target.value })}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">
                      Max Budget (₹) *
                    </label>
                    <input
                      type="number"
                      min="500"
                      required
                      value={form.maxBudgetRupees}
                      onChange={(e) => setForm({ ...form, maxBudgetRupees: e.target.value })}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Detailed Instructions
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Mention timings, veg/non-veg, special deliverables..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div className="md:col-span-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
                  >
                    Publish Request
                  </button>
                </div>
              </form>
            )}

            {loading ? (
              <div className="p-8 text-center text-slate-500">Loading quotation requests...</div>
            ) : rfqs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
                No active RFQs found yet.
              </div>
            ) : (
              <div className="space-y-5">
                {rfqs.map((rfq) => (
                  <div
                    key={rfq._id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-orange-700 uppercase">
                          {rfq.categorySlug} • {rfq.status}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900 mt-1">{rfq.title}</h3>
                        <p className="text-sm text-slate-600 mt-1">{rfq.description}</p>
                        <div className="flex flex-wrap gap-4 text-xs text-slate-500 mt-2">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" /> {rfq.city}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />{" "}
                            {new Date(rfq.eventDate).toLocaleDateString("en-IN")}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" /> {rfq.guestCount} guests
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-slate-500">Target Max Budget</p>
                        <p className="text-xl font-bold text-slate-900">
                          {formatINR(rfq.maxBudgetPaise)}
                        </p>
                      </div>
                    </div>

                    {/* Bids List */}
                    <div className="mt-5 pt-4 border-t border-slate-100">
                      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-3">
                        Quotations Received ({rfq.bids?.length || 0})
                      </h4>
                      {(!rfq.bids || rfq.bids.length === 0) && (
                        <p className="text-xs text-slate-400">No vendor quotes submitted yet.</p>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {rfq.bids?.map((bid) => (
                          <div
                            key={bid._id}
                            className={`p-3.5 rounded-xl border ${
                              bid.status === "Accepted"
                                ? "border-emerald-300 bg-emerald-50/50"
                                : "border-slate-200 bg-slate-50"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-sm text-slate-900">
                                {bid.vendorName || "Verified Vendor"}
                              </span>
                              <span className="font-bold text-orange-700 text-sm">
                                {formatINR(bid.amountPaise)}
                              </span>
                            </div>
                            {bid.inclusions && (
                              <p className="text-xs text-slate-600 mt-1">
                                <strong>Includes:</strong> {bid.inclusions}
                              </p>
                            )}
                            {bid.notes && (
                              <p className="text-xs text-slate-500 mt-0.5">{bid.notes}</p>
                            )}
                            {!isVendor && rfq.status === "Open" && bid.status === "Submitted" && (
                              <button
                                onClick={() => handleAwardBid(rfq._id, bid._id)}
                                className="mt-2.5 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                              >
                                <Award className="w-3.5 h-3.5" />
                                <span>Accept & Create Booking</span>
                              </button>
                            )}
                            {bid.status === "Accepted" && (
                              <span className="inline-block mt-2 text-xs font-bold text-emerald-700">
                                Awarded
                              </span>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Vendor Bid Form */}
                      {isVendor && rfq.status === "Open" && (
                        <div className="mt-4 p-3 rounded-xl bg-orange-50/50 border border-orange-200 grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <input
                            type="number"
                            placeholder="Your Quote (₹)"
                            value={bidForms[rfq._id]?.amountRupees || ""}
                            onChange={(e) =>
                              setBidForms({
                                ...bidForms,
                                [rfq._id]: {
                                  ...bidForms[rfq._id],
                                  amountRupees: e.target.value,
                                },
                              })
                            }
                            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Inclusions (e.g. album + drone)"
                            value={bidForms[rfq._id]?.inclusions || ""}
                            onChange={(e) =>
                              setBidForms({
                                ...bidForms,
                                [rfq._id]: {
                                  ...bidForms[rfq._id],
                                  inclusions: e.target.value,
                                },
                              })
                            }
                            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white sm:col-span-2"
                          />
                          <button
                            onClick={() => handleSubmitBid(rfq._id)}
                            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Submit Quote</span>
                          </button>
                        </div>
                      )}

                      <div className="mt-4">
                        <RealtimeChatBox
                          threadType="rfq"
                          threadId={rfq._id}
                          title="RFQ Clarification Chat"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default RFQMarketplace;
