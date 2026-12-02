import React, { useEffect, useState } from "react";
import api from "../config/Api";
import { formatINR, formatDateIN } from "../utils/formatters";
import { toast } from "react-hot-toast";
import { Download } from "lucide-react";

const FinanceDashboard = () => {
  const [data, setData] = useState(null);

  const load = async () => {
    try {
      const res = await api.get("/api/payments/finance-dashboard");
      setData(res.data.data);
    } catch {
      toast.error("Finance access required");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRefundAction = async (id, status) => {
    await api.put(`/api/payments/refunds/${id}/process`, { status });
    toast.success(`Refund ${status}`);
    load();
  };

  const exportCSV = () => {
    if (!data?.ledger) return;
    const rows = [
      ["Date", "Type", "Booking", "Amount (INR)", "Description"],
      ...data.ledger.map((e) => [
        formatDateIN(e.createdAt),
        e.entryType,
        e.bookingId?.bookingCode || "",
        (e.amountPaise / 100).toFixed(2),
        `"${e.description.replace(/"/g, '""')}"`,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `financial-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  if (!data) return <div className="p-10 text-center">Loading Finance Ledger...</div>;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold text-slate-900">Finance & Reconciliation Dashboard</h1>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold"
          >
            Print / Save PDF
          </button>
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Export Ledger CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border">
          <span className="text-xs text-slate-500">Customer Payments</span>
          <p className="text-xl font-bold">{formatINR(data.summary.customerPaymentsPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border">
          <span className="text-xs text-slate-500">Platform Commission</span>
          <p className="text-xl font-bold text-emerald-700">
            {formatINR(data.summary.platformCommissionPaise)}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border">
          <span className="text-xs text-slate-500">Vendor Payable</span>
          <p className="text-xl font-bold text-orange-700">
            {formatINR(data.summary.vendorPayablePaise)}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border">
          <span className="text-xs text-slate-500">Refunds</span>
          <p className="text-xl font-bold text-red-600">{formatINR(data.summary.refundsPaise)}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border">
          <span className="text-xs text-slate-500">Settlements Paid</span>
          <p className="text-xl font-bold">{formatINR(data.summary.settlementsPaidPaise)}</p>
        </div>
      </div>

      {data.refunds?.length > 0 && (
        <div className="bg-white p-5 rounded-xl border space-y-3">
          <h2 className="font-bold text-base">Refund Requests</h2>
          {data.refunds.map((r) => (
            <div key={r._id} className="p-3 rounded-lg bg-slate-50 flex justify-between items-center text-sm">
              <span>
                {r.bookingId?.bookingCode} • {formatINR(r.amountPaise)} • {r.reason} ({r.status})
              </span>
              {r.status === "Requested" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleRefundAction(r._id, "Processed")}
                    className="px-3 py-1 rounded bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Approve & Process
                  </button>
                  <button
                    onClick={() => handleRefundAction(r._id, "Rejected")}
                    className="px-3 py-1 rounded bg-red-600 text-white text-xs font-semibold"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Entry Type</th>
              <th className="p-3">Booking</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Description</th>
            </tr>
          </thead>
          <tbody>
            {data.ledger.map((e) => (
              <tr key={e._id} className="border-t">
                <td className="p-3 text-xs">{formatDateIN(e.createdAt)}</td>
                <td className="p-3 font-semibold text-xs">{e.entryType}</td>
                <td className="p-3 text-xs">{e.bookingId?.bookingCode || "-"}</td>
                <td className="p-3 font-bold">{formatINR(e.amountPaise)}</td>
                <td className="p-3 text-xs text-slate-600">{e.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FinanceDashboard;
