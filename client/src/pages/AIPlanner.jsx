import React, { useState } from "react";
import { Link } from "react-router-dom";
import api from "../config/Api";
import { useLanguage } from "../context/LanguageContext";
import { formatINR } from "../utils/formatters";
import SafeImage from "../components/SafeImage";
import VoiceSearchButton from "../components/VoiceSearchButton";
import Footer from "../components/Footer";
import { toast } from "react-hot-toast";
import { Sparkles, Send, CheckCircle2, AlertTriangle, Lightbulb } from "lucide-react";

const AIPlanner = () => {
  const { lang } = useLanguage();

  const [form, setForm] = useState({
    eventType: "Weddings",
    city: "Indore",
    eventDate: "",
    budgetRupees: 200000,
    guestCount: 200,
  });
  const [plan, setPlan] = useState(null);
  const [loadingPlan, setLoadingPlan] = useState(false);

  const [assistantQuery, setAssistantQuery] = useState("");
  const [assistantRes, setAssistantRes] = useState(null);
  const [loadingAssistant, setLoadingAssistant] = useState(false);
  const [inspirationPreview, setInspirationPreview] = useState(null);

  const handleGeneratePlan = async (e) => {
    e.preventDefault();
    setLoadingPlan(true);
    try {
      const res = await api.post("/api/ai-planner/plan", {
        eventType: form.eventType,
        city: form.city,
        eventDate: form.eventDate,
        budgetPaise: Number(form.budgetRupees) * 100,
        guestCount: Number(form.guestCount),
      });
      setPlan(res.data.data);
    } catch {
      toast.error("Failed to generate AI plan");
    } finally {
      setLoadingPlan(false);
    }
  };

  const handleAskAssistant = async (e) => {
    e.preventDefault();
    if (!assistantQuery.trim()) return;
    setLoadingAssistant(true);
    try {
      const res = await api.post("/api/ai-planner/assistant", { query: assistantQuery });
      setAssistantRes(res.data.data);
    } catch {
      toast.error("Assistant query failed");
    } finally {
      setLoadingAssistant(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex-1 space-y-8">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Real Marketplace Data • Zero Fake Estimates
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
            {lang === "hi" ? "AI इवेंट प्लानर और बजट ऑप्टिमाइज़र" : "AI Event Planner & Budget Optimizer"}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {lang === "hi"
              ? "अपना बजट और शहर बताएं — हम असली सत्यापित विक्रेताओं से आपका पूरा प्लान बनाएंगे।"
              : "Enter your budget, city and guest count to get real vendor matches, checklists & timelines."}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Planner Form */}
          <form
            onSubmit={handleGeneratePlan}
            className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
          >
            <h2 className="font-bold text-base text-slate-900">1. Event Requirements</h2>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Event Type</label>
              <select
                value={form.eventType}
                onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="Weddings">Wedding / Vivah</option>
                <option value="Birthdays">Birthday Party</option>
                <option value="Griha Pravesh">Griha Pravesh</option>
                <option value="Anniversaries">Anniversary</option>
                <option value="Engagements">Engagement</option>
                <option value="Satyanarayan Katha">Satyanarayan Katha</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Indore, Jaipur, Lucknow..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Budget (₹)</label>
                <input
                  type="number"
                  min="2000"
                  value={form.budgetRupees}
                  onChange={(e) => setForm({ ...form, budgetRupees: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Guests</label>
                <input
                  type="number"
                  min="10"
                  value={form.guestCount}
                  onChange={(e) => setForm({ ...form, guestCount: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                Event Date (Checks Availability)
              </label>
              <input
                type="date"
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loadingPlan}
              className="w-full py-3 rounded-xl bg-orange-600 text-white font-bold text-sm hover:bg-orange-700 transition"
            >
              {loadingPlan ? "Generating Plan..." : "Generate Complete Plan"}
            </button>

            {/* Natural Language Assistant */}
            <div className="pt-4 border-t border-slate-200">
              <h3 className="font-bold text-sm text-slate-900 mb-2">Ask AI Assistant (EN / हिंदी)</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={assistantQuery}
                  onChange={(e) => setAssistantQuery(e.target.value)}
                  placeholder="e.g., Find a pandit in Indore"
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
                <VoiceSearchButton onTranscript={(text) => setAssistantQuery(text)} />
                <button
                  type="button"
                  onClick={handleAskAssistant}
                  disabled={loadingAssistant}
                  className="px-3 py-2 rounded-lg bg-slate-900 text-white"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Upload Decor Inspiration Photo (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setInspirationPreview(URL.createObjectURL(file));
                  }}
                  className="text-[11px] text-slate-600"
                />
                {inspirationPreview && (
                  <div className="mt-2 h-28 rounded-xl overflow-hidden border border-slate-200">
                    <SafeImage
                      src={inspirationPreview}
                      alt="Decor inspiration reference"
                      badge="Reference Inspiration (Not a Vendor Portfolio)"
                    />
                  </div>
                )}
              </div>
              {assistantRes && (
                <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                  <p className="font-semibold text-slate-800">{assistantRes.reply}</p>
                  {assistantRes.vendors?.map((v) => (
                    <Link
                      key={v._id}
                      to={`/vendors/${v.slug || v._id}`}
                      className="block p-2 rounded bg-white border border-slate-200 hover:border-orange-300"
                    >
                      <span className="font-bold text-slate-900">{v.businessName}</span> • {v.city} (
                      {formatINR(v.startingPricePaise)})
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </form>

          {/* Plan Output */}
          <div className="lg:col-span-2 space-y-5">
            {!plan ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
                Fill your event details on the left and click <strong>Generate Complete Plan</strong> to see real vendor matches, budget allocation, checklist & timeline.
              </div>
            ) : (
              <>
                <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-lg text-slate-900">
                      {plan.summary.eventType} in {plan.summary.city} ({plan.summary.guestCount} guests)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Target Budget: {formatINR(plan.summary.targetBudgetPaise)} • Marketplace Estimate:{" "}
                      <strong>{formatINR(plan.summary.estimatedTotalPaise)}</strong>
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      plan.summary.withinBudget
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {plan.summary.withinBudget ? "Within Budget" : "Optimization Suggested"}
                  </span>
                </div>

                {/* Vendor Matches */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <h4 className="font-bold text-sm text-slate-900">
                    Recommended Marketplace Services
                  </h4>
                  {plan.recommendations.map((rec, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <span className="text-[11px] font-semibold text-orange-700 bg-orange-50 px-2 py-0.5 rounded">
                          {rec.categoryLabel} (Budget: {formatINR(rec.allocatedBudgetPaise)})
                        </span>
                        <h5 className="font-bold text-sm text-slate-900 mt-1.5">
                          {rec.recommendedService?.title}
                        </h5>
                        <p className="text-xs text-slate-500">
                          {rec.recommendedService?.vendorId?.businessName} •{" "}
                          {rec.recommendedService?.vendorId?.city}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-base font-extrabold text-slate-900 block">
                          {formatINR(rec.estimatedPricePaise)}
                        </span>
                        <Link
                          to={`/vendors/${rec.recommendedService?.vendorId?.slug || rec.recommendedService?.vendorId?._id}`}
                          className="text-xs font-semibold text-orange-600 hover:underline"
                        >
                          View & Request Quote →
                        </Link>
                      </div>
                    </div>
                  ))}
                  {plan.missingServices?.length > 0 && (
                    <div className="p-3 rounded-lg bg-amber-50 text-xs text-amber-800 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>No local listing found yet for: {plan.missingServices.join(", ")}</span>
                    </div>
                  )}
                </div>

                {/* Tips, Checklist & Timeline */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <h4 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Generated Checklist
                    </h4>
                    <ul className="space-y-2 text-xs text-slate-700">
                      {plan.checklist.map((c, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-orange-500" />
                          <span>{c.title}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <h4 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 text-amber-500" />
                      Event Day Timeline & Tips
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {plan.timeline.map((tl, idx) => (
                        <li key={idx}>
                          <strong className="text-slate-900">{tl.time}</strong> — {tl.title}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-1">
                      {plan.costSavingTips.map((tip, idx) => (
                        <p key={idx} className="text-[11px] text-emerald-700">
                          • {tip}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default AIPlanner;
