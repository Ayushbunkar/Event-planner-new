import React, { useEffect, useState } from "react";
import api from "../config/Api";
import { formatDateIN } from "../utils/formatters";
import { toast } from "react-hot-toast";

const ManagerDashboard = () => {
  const [data, setData] = useState({ events: [], bookings: [] });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get("/api/platform/manager/dashboard");
      setData(res.data.data);
    } catch {
      toast.error("Event Manager access required");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateEventStatus = async (eventId, status) => {
    await api.put(`/api/events/${eventId}`, { status });
    toast.success("Event progress updated");
    load();
  };

  if (loading) return <div className="p-10 text-center">Loading Event Manager Dashboard...</div>;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Event Manager Execution Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.events.map((ev) => (
          <div key={ev._id} className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
            <h3 className="font-bold text-lg">{ev.name}</h3>
            <p className="text-xs text-slate-500">
              {ev.eventCategory} • {formatDateIN(ev.eventDate)} • {ev.city} • Customer:{" "}
              {ev.customerId?.name} ({ev.customerId?.phone})
            </p>
            <div className="flex gap-2 pt-2">
              {["Confirmed", "InProgress", "Completed"].map((st) => (
                <button
                  key={st}
                  onClick={() => updateEventStatus(ev._id, st)}
                  className={`px-3 py-1 rounded text-xs font-semibold ${
                    ev.status === st ? "bg-orange-600 text-white" : "border text-slate-700"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="font-bold text-base mb-3">Associated Vendor Bookings ({data.bookings.length})</h2>
        <div className="space-y-2 text-sm">
          {data.bookings.map((b) => (
            <div key={b._id} className="p-3 rounded-lg bg-slate-50 flex justify-between">
              <span>
                <strong>{b.bookingCode}</strong> — {b.vendorId?.businessName} ({b.vendorId?.mobile})
              </span>
              <span className="font-semibold">{b.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ManagerDashboard;
