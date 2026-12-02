import React, { useEffect, useState } from "react";
import api from "../config/Api";
import { formatINR, formatDateIN } from "../utils/formatters";
import { toast } from "react-hot-toast";

const OperationsDashboard = () => {
  const [data, setData] = useState({
    unverifiedBookings: [],
    pendingPayments: [],
    openTickets: [],
    workerBookings: [],
  });
  const [controlEventId, setControlEventId] = useState("");
  const [controlRoom, setControlRoom] = useState(null);

  const load = async () => {
    try {
      const res = await api.get("/api/platform/ops/dashboard");
      setData(res.data.data);
    } catch {
      toast.error("Operations access required");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const verifyBooking = async (id) => {
    await api.put(`/api/platform/ops/bookings/${id}/verify`, { opsVerified: true });
    toast.success("Booking verified by Operations");
    load();
  };

  const reconcilePayment = async (paymentId) => {
    await api.post("/api/payments/verify", {
      paymentId,
      manualVerificationNote: "Reconciled by Operations",
    });
    toast.success("Payment reconciled!");
    load();
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Operations & Live Control Room</h1>

      {/* Live Event Control Room Lookup */}
      <div className="bg-slate-900 text-white p-5 rounded-xl space-y-3">
        <h2 className="font-bold text-base">Live Event Control Room</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Enter Event ID to monitor live readiness & arrivals"
            value={controlEventId}
            onChange={(e) => setControlEventId(e.target.value)}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
          <button
            onClick={async () => {
              if (!controlEventId.trim()) return;
              try {
                const res = await api.get(`/api/platform/ops/control-room/${controlEventId.trim()}`);
                setControlRoom(res.data.data);
              } catch {
                toast.error("Event not found");
              }
            }}
            className="px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-bold"
          >
            Open Control Room
          </button>
        </div>
        {controlRoom && (
          <div className="bg-slate-800 p-4 rounded-xl space-y-2 text-xs">
            <div className="flex justify-between">
              <strong className="text-sm">{controlRoom.event.name}</strong>
              <span className="text-emerald-400 font-bold">
                Readiness: {controlRoom.readiness.scorePercent}%
              </span>
            </div>
            {controlRoom.alerts?.length > 0 && (
              <div className="bg-red-900/50 border border-red-700 p-2 rounded text-red-200">
                Alerts: {controlRoom.alerts.join(" | ")}
              </div>
            )}
            <div>
              Vendors: {controlRoom.bookings.map((b) => `${b.vendorId?.businessName} (${b.vendorArrivalStatus})`).join(", ") || "None"}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <h2 className="font-bold text-base">
          Bookings Pending Ops Verification ({data.unverifiedBookings.length})
        </h2>
        {data.unverifiedBookings.map((b) => (
          <div key={b._id} className="p-3 rounded-lg bg-slate-50 flex justify-between items-center text-sm">
            <div>
              <strong>{b.bookingCode}</strong> — {b.customerId?.name} → {b.vendorId?.businessName} (
              {formatDateIN(b.eventDate)})
            </div>
            <button
              onClick={() => verifyBooking(b._id)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
            >
              Verify Booking
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <h2 className="font-bold text-base">
          Pending Payment Reconciliations ({data.pendingPayments.length})
        </h2>
        {data.pendingPayments.map((p) => (
          <div key={p._id} className="p-3 rounded-lg bg-slate-50 flex justify-between items-center text-sm">
            <span>
              {p.receiptNumber} • {p.bookingId?.bookingCode} • {p.method} •{" "}
              <strong>{formatINR(p.amountPaise)}</strong>
            </span>
            <button
              onClick={() => reconcilePayment(p._id)}
              className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold"
            >
              Confirm Receipt
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <h2 className="font-bold text-base">
          Worker Check-Ins & Replacement Requests ({data.workerBookings?.length || 0})
        </h2>
        {data.workerBookings?.map((wb) => (
          <div key={wb._id} className="p-3 rounded-lg bg-slate-50 flex justify-between items-center text-sm">
            <div>
              <strong>{wb.bookingCode}</strong> — {wb.workerId?.displayName} ({wb.categoryLabel}) •{" "}
              {wb.dateKey} ({wb.shift}) • Status:{" "}
              <strong className={wb.status === "ReplacementRequested" ? "text-red-600" : "text-slate-900"}>
                {wb.status}
              </strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OperationsDashboard;
