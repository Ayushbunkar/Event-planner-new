import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../config/Api";
import { useAuth } from "../context/AuthContext";
import { formatINR } from "../utils/formatters";
import { toast } from "react-hot-toast";
import { CheckCircle2, XCircle, MapPin, Clock, IndianRupee, Power } from "lucide-react";

const WorkerDashboard = () => {
  const { isLogin, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [tab, setTab] = useState("jobs");
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      const res = await api.get("/api/workers/me/dashboard");
      setData(res.data.data);
    } catch (err) {
      if (err.response?.status === 404) {
        navigate("/workers");
      } else {
        toast.error("Failed to load worker dashboard");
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
    if (isLogin) loadDashboard();
  }, [isLogin, authLoading]);

  const toggleAvailability = async () => {
    try {
      const next = !data.worker.isAvailableNow;
      await api.put("/api/workers/me/availability", { isAvailableNow: next });
      toast.success(next ? "You are now Available for Same-Day jobs" : "Marked Offline");
      loadDashboard();
    } catch {
      toast.error("Could not update availability");
    }
  };

  const handleJobAction = async (bookingId, action) => {
    try {
      await api.put(`/api/workers/bookings/${bookingId}/action`, { action });
      toast.success(`Job ${action} successful!`);
      loadDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed");
    }
  };

  if (loading) return <div className="p-10 text-center">Loading Worker App...</div>;
  if (!data) return null;

  const { worker, jobs, stats } = data;

  return (
    <div className="min-h-screen bg-stone-50 pb-20">
      {/* Mobile-First Header */}
      <div className="bg-white border-b border-slate-200 px-4 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase text-orange-600">
              {worker.categoryLabel} • {worker.verificationStatus}
            </span>
            <h1 className="text-xl font-bold text-slate-900">{worker.displayName}</h1>
            <p className="text-xs text-slate-500">
              {worker.locality ? `${worker.locality}, ` : ""}
              {worker.city} • {formatINR(worker.ratePaise)}/{worker.pricingModel.replace("per_", "")}
            </p>
          </div>
          <button
            onClick={toggleAvailability}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
              worker.isAvailableNow
                ? "bg-emerald-600 text-white"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{worker.isAvailableNow ? "Available" : "Offline"}</span>
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-5 space-y-5">
        {/* Compact Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-500">New Requests</span>
            <p className="text-xl font-bold text-orange-600">{stats.newRequestsCount}</p>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-500">Today's Jobs</span>
            <p className="text-xl font-bold text-slate-900">{stats.todaysCount}</p>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-500">Completed</span>
            <p className="text-xl font-bold text-emerald-700">{stats.completedCount}</p>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-500">Total Earnings</span>
            <p className="text-xl font-bold text-slate-900">
              {formatINR(stats.grossEarningsPaise)}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          <button
            onClick={() => setTab("jobs")}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold ${
              tab === "jobs" ? "bg-slate-900 text-white" : "bg-white border text-slate-700"
            }`}
          >
            Job Requests & Work ({jobs.length})
          </button>
          <button
            onClick={() => setTab("earnings")}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold ${
              tab === "earnings" ? "bg-slate-900 text-white" : "bg-white border text-slate-700"
            }`}
          >
            Earnings & Payouts
          </button>
        </div>

        {tab === "jobs" ? (
          jobs.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border text-center text-sm text-slate-500">
              No job requests yet. Keep your availability ON to receive local requests!
            </div>
          ) : (
            <div className="space-y-4">
              {jobs.map((job) => (
                <div
                  key={job._id}
                  className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-bold text-orange-700">{job.bookingCode}</span>
                      <h3 className="font-bold text-base text-slate-900">
                        {job.workerCount} Worker(s) • {job.shift} Shift
                      </h3>
                      <p className="text-xs text-slate-600 flex items-center gap-1 mt-1">
                        <Clock className="w-3.5 h-3.5" />
                        {job.dateKey} • {job.durationUnits}{" "}
                        {job.pricingModel === "per_hour" ? "hours" : "unit"}
                      </p>
                      <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-orange-600" />
                        {job.exactAddress}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-extrabold text-emerald-700 block">
                        {formatINR(job.pricing?.workerPayoutPaise)}
                      </span>
                      <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-800">
                        {job.status}
                      </span>
                    </div>
                  </div>

                  {job.foodArrangement && (
                    <span className="inline-block text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                      ✓ Food / Tea Included
                    </span>
                  )}

                  {/* Large Mobile-Friendly Action Buttons */}
                  {job.status === "Requested" && (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        onClick={() => handleJobAction(job._id, "Accept")}
                        className="py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Accept Job
                      </button>
                      <button
                        onClick={() => handleJobAction(job._id, "Reject")}
                        className="py-3 rounded-xl bg-red-50 text-red-700 border border-red-200 font-bold text-sm inline-flex items-center justify-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  )}

                  {job.status === "Confirmed" && (
                    <button
                      onClick={() => handleJobAction(job._id, "CheckIn")}
                      className="w-full py-3 rounded-xl bg-orange-600 text-white font-bold text-sm"
                    >
                      Mark Check-In (Arrived at Venue)
                    </button>
                  )}

                  {job.status === "CheckedIn" && (
                    <button
                      onClick={() => handleJobAction(job._id, "CheckOut")}
                      className="w-full py-3 rounded-xl bg-slate-900 text-white font-bold text-sm"
                    >
                      Check-Out & Mark Work Completed
                    </button>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
            <h3 className="font-bold text-base flex items-center gap-1.5">
              <IndianRupee className="w-4 h-4 text-emerald-600" />
              Payout Summary
            </h3>
            <p className="text-sm text-slate-600">
              Pending Payouts: <strong>{formatINR(stats.pendingPayoutPaise)}</strong>
            </p>
            <div className="space-y-2 pt-2">
              {jobs
                .filter((j) => j.status === "Completed")
                .map((j) => (
                  <div key={j._id} className="p-3 rounded-lg bg-slate-50 flex justify-between text-xs">
                    <span>
                      {j.bookingCode} ({j.dateKey})
                    </span>
                    <strong className="text-emerald-700">
                      {formatINR(j.pricing?.workerPayoutPaise)} • {j.payoutStatus}
                    </strong>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkerDashboard;
