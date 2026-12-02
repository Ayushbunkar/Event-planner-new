import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../config/Api";
import { useAuth } from "../context/AuthContext";
import { formatINR, formatDateIN } from "../utils/formatters";
import CustomerQueries from "../components/Admin/CustomerQueries";
import CustomerFeedback from "../components/Admin/CustomerFeedback";
import { toast } from "react-hot-toast";
import {
  LayoutDashboard,
  ShieldCheck,
  Tags,
  ClipboardList,
  Users,
  Ticket,
  MessageSquare,
  FileText,
  Sliders,
} from "lucide-react";

const AdminPanel = () => {
  const { isLogin, isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [vendorFilter, setVendorFilter] = useState("Pending");
  const [workers, setWorkers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [featureFlags, setFeatureFlags] = useState([]);

  const [newCat, setNewCat] = useState({ nameEn: "", nameHi: "", slug: "", sortOrder: 11 });
  const [newPkg, setNewPkg] = useState({ name: "", nameHi: "", eventType: "Birthdays", basePriceRupees: 4999, guestCapacity: 30, description: "" });
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discountType: "flat",
    discountValue: 50000,
    minOrderPaise: 300000,
    validUntil: "2027-12-31",
  });

  const loadAdmin = async () => {
    try {
      const [ov, ven, wrk, cat, pkg, bk, usr, cpn, flags] = await Promise.all([
        api.get("/api/platform/admin/overview"),
        api.get("/api/platform/admin/vendors"),
        api.get("/api/platform/admin/workers"),
        api.get("/api/marketplace/categories?includeInactive=true"),
        api.get("/api/marketplace/packages"),
        api.get("/api/platform/admin/bookings"),
        api.get("/api/platform/admin/users"),
        api.get("/api/platform/admin/coupons"),
        api.get("/api/commerce/feature-flags").catch(() => ({ data: { data: [] } })),
      ]);
      setOverview(ov.data.data);
      setVendors(ven.data.data || []);
      setWorkers(wrk.data.data || []);
      setCategories(cat.data.data || []);
      setPackages(pkg.data.data || []);
      setBookings(bk.data.data || []);
      setUsers(usr.data.data || []);
      setCoupons(cpn.data.data || []);
      setFeatureFlags(flags.data.data || []);
    } catch {
      toast.error("Admin permission required");
    }
  };

  useEffect(() => {
    if (!authLoading && (!isLogin || !isAdmin)) {
      navigate("/booknow");
      return;
    }
    if (isLogin && isAdmin) loadAdmin();
  }, [isLogin, isAdmin, authLoading]);

  const handleVerifyVendor = async (id, verificationStatus) => {
    const rejectionReason =
      verificationStatus === "Rejected" ? window.prompt("Rejection reason:") || "Incomplete docs" : "";
    try {
      await api.put(`/api/platform/admin/vendors/${id}/verify`, {
        verificationStatus,
        rejectionReason,
      });
      toast.success(`Vendor ${verificationStatus}`);
      loadAdmin();
    } catch {
      toast.error("Verification update failed");
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/platform/admin/categories", newCat);
      toast.success("Category saved");
      setNewCat({ nameEn: "", nameHi: "", slug: "", sortOrder: 11 });
      loadAdmin();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    }
  };

  const handleToggleCat = async (cat) => {
    await api.put(`/api/platform/admin/categories/${cat._id}`, { isActive: !cat.isActive });
    loadAdmin();
  };

  const handleRoleChange = async (userId, role) => {
    await api.put(`/api/platform/admin/users/${userId}/role`, { role });
    toast.success("Role updated");
    loadAdmin();
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    await api.post("/api/platform/admin/coupons", newCoupon);
    toast.success("Coupon created");
    loadAdmin();
  };

  const pendingVendors = vendors.filter((v) =>
    ["Submitted", "UnderReview", "AdditionalInfoRequired"].includes(v.verificationStatus)
  );
  const filteredVendors =
    vendorFilter === "Pending"
      ? pendingVendors
      : vendorFilter === "All"
      ? vendors
      : vendors.filter((v) => v.verificationStatus === vendorFilter);

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "vendors",
      label: `Vendors${pendingVendors.length ? ` (${pendingVendors.length} Pending)` : ` (${vendors.length})`}`,
      icon: ShieldCheck,
    },
    { id: "workers", label: `Workers (${workers.length})`, icon: Users },
    { id: "categories", label: "Categories", icon: Tags },
    { id: "packages", label: `Packages (${packages.length})`, icon: Ticket },
    { id: "bookings", label: "Bookings", icon: ClipboardList },
    { id: "users", label: "Users & Roles", icon: Users },
    { id: "coupons", label: "Coupons", icon: Ticket },
    { id: "features", label: "Feature Flags", icon: Sliders },
    { id: "queries", label: "Queries", icon: MessageSquare },
    { id: "feedback", label: "Feedback", icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-slate-900 text-slate-200 p-4 shrink-0">
        <h2 className="font-bold text-lg text-white px-2 mb-4">Super Admin</h2>
        <nav className="flex md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap ${
                tab === item.id ? "bg-orange-600 text-white" : "hover:bg-slate-800"
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex-1 p-4 sm:p-6 max-w-6xl space-y-6">
        {tab === "overview" && overview && (
          <>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Platform Overview</h1>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border">
                <span className="text-xs text-slate-500">Customers</span>
                <p className="text-2xl font-bold">{overview.metrics.totalCustomers}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border">
                <span className="text-xs text-slate-500">Verified / Pending Vendors</span>
                <p className="text-2xl font-bold">
                  {overview.metrics.verifiedVendors} /{" "}
                  <span className="text-amber-600">{overview.metrics.pendingVerifications}</span>
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border">
                <span className="text-xs text-slate-500">Gross Booking Value</span>
                <p className="text-2xl font-bold text-slate-900">
                  {formatINR(overview.metrics.grossBookingValuePaise)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border">
                <span className="text-xs text-slate-500">Platform Commission</span>
                <p className="text-2xl font-bold text-emerald-700">
                  {formatINR(overview.metrics.platformRevenuePaise)}
                </p>
              </div>
            </div>

            {pendingVendors.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 p-5 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-amber-900">
                    Pending Vendor Approvals ({pendingVendors.length})
                  </h3>
                  <button
                    onClick={() => setTab("vendors")}
                    className="text-xs font-semibold text-orange-700 hover:underline"
                  >
                    Manage All →
                  </button>
                </div>
                {pendingVendors.slice(0, 5).map((v) => (
                  <div
                    key={v._id}
                    className="bg-white p-3 rounded-lg border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <strong>{v.businessName}</strong> ({v.vendorType}) • {v.city}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleVerifyVendor(v._id, "Approved")}
                        className="px-3 py-1 rounded bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Approve & Publish
                      </button>
                      <button
                        onClick={() => handleVerifyVendor(v._id, "Rejected")}
                        className="px-3 py-1 rounded bg-red-600 text-white text-xs font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white p-5 rounded-xl border">
              <h3 className="font-bold text-sm mb-3">Recent Audit Logs</h3>
              <div className="space-y-2 text-xs">
                {overview.recentAudits?.map((a) => (
                  <div key={a._id} className="flex justify-between border-b pb-1.5">
                    <span>
                      <strong>{a.action}</strong> on {a.targetType} ({a.targetId})
                    </span>
                    <span className="text-slate-500">{formatDateIN(a.createdAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === "vendors" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-xl font-bold">Vendor Verification</h1>
              <div className="flex gap-2">
                {["Pending", "Approved", "Rejected", "All"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setVendorFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      vendorFilter === f
                        ? "bg-slate-900 text-white"
                        : "bg-white border border-slate-200 text-slate-700"
                    }`}
                  >
                    {f} {f === "Pending" ? `(${pendingVendors.length})` : ""}
                  </button>
                ))}
              </div>
            </div>
            {filteredVendors.length === 0 ? (
              <div className="bg-white p-6 rounded-xl border text-sm text-slate-500 text-center">
                No vendors in "{vendorFilter}" status.
              </div>
            ) : (
              filteredVendors.map((v) => (
                <div
                  key={v._id}
                  className="bg-white p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="font-bold">{v.businessName}</h3>
                    <p className="text-xs text-slate-500">
                      {v.ownerName} • {v.city} • {v.vendorType} • Status:{" "}
                      <strong>{v.verificationStatus}</strong>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleVerifyVendor(v._id, "Approved")}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleVerifyVendor(v._id, "Rejected")}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleVerifyVendor(v._id, "Suspended")}
                      className="px-3 py-1.5 rounded-lg border text-xs font-semibold"
                    >
                      Suspend
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "workers" && (
          <div className="space-y-3">
            <h1 className="text-xl font-bold">Worker Verification</h1>
            {workers.map((w) => (
              <div
                key={w._id}
                className="bg-white p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-bold">{w.displayName}</h3>
                  <p className="text-xs text-slate-500">
                    {w.categoryLabel} • {w.city} • {formatINR(w.ratePaise)}/
                    {w.pricingModel.replace("per_", "")} • Status:{" "}
                    <strong>{w.verificationStatus}</strong>
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      await api.put(`/api/platform/admin/workers/${w._id}/verify`, {
                        verificationStatus: "Approved",
                      });
                      toast.success("Worker Approved");
                      loadAdmin();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Approve
                  </button>
                  <button
                    onClick={async () => {
                      await api.put(`/api/platform/admin/workers/${w._id}/verify`, {
                        verificationStatus: "Suspended",
                      });
                      toast.success("Worker Suspended");
                      loadAdmin();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                  >
                    Suspend
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "categories" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold">Service Categories (Bilingual)</h1>
            <form onSubmit={handleCreateCategory} className="bg-white p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                required
                placeholder="English Name"
                value={newCat.nameEn}
                onChange={(e) => setNewCat({ ...newCat, nameEn: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Hindi Name (हिंदी)"
                value={newCat.nameHi}
                onChange={(e) => setNewCat({ ...newCat, nameHi: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="slug-name"
                value={newCat.slug}
                onChange={(e) => setNewCat({ ...newCat, slug: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <button className="bg-orange-600 text-white rounded-lg text-xs font-semibold py-2">
                Add Category
              </button>
            </form>
            <div className="space-y-2">
              {categories.map((c) => (
                <div key={c._id} className="bg-white p-3 rounded-xl border flex justify-between items-center text-sm gap-2">
                  <span>
                    <strong>{c.nameEn}</strong> / {c.nameHi} ({c.slug})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        const nameEn = window.prompt("Edit English Name:", c.nameEn);
                        if (!nameEn) return;
                        const nameHi = window.prompt("Edit Hindi Name:", c.nameHi) || c.nameHi;
                        await api.put(`/api/platform/admin/categories/${c._id}`, { nameEn, nameHi });
                        toast.success("Category updated");
                        loadAdmin();
                      }}
                      className="px-2.5 py-1 rounded text-xs font-semibold border border-slate-200"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleToggleCat(c)}
                      className={`px-3 py-1 rounded text-xs font-semibold ${
                        c.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {c.isActive ? "Active" : "Inactive"}
                    </button>
                    <button
                      onClick={async () => {
                        await api.delete(`/api/platform/admin/categories/${c._id}`);
                        toast.success("Category deleted");
                        loadAdmin();
                      }}
                      className="px-2.5 py-1 rounded text-xs font-semibold text-red-600 border border-red-200"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "packages" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold">Platform Packages</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post("/api/platform/admin/packages", {
                  name: newPkg.name,
                  nameHi: newPkg.nameHi,
                  eventType: newPkg.eventType,
                  basePricePaise: Number(newPkg.basePriceRupees) * 100,
                  guestCapacity: Number(newPkg.guestCapacity),
                  description: newPkg.description,
                  type: "platform",
                });
                toast.success("Package created!");
                setNewPkg({ name: "", nameHi: "", eventType: "Birthdays", basePriceRupees: 4999, guestCapacity: 30, description: "" });
                loadAdmin();
              }}
              className="bg-white p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-3 gap-2"
            >
              <input
                type="text"
                required
                placeholder="Package Name *"
                value={newPkg.name}
                onChange={(e) => setNewPkg({ ...newPkg, name: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Hindi Name"
                value={newPkg.nameHi}
                onChange={(e) => setNewPkg({ ...newPkg, nameHi: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Event Type (Birthdays, Weddings...)"
                value={newPkg.eventType}
                onChange={(e) => setNewPkg({ ...newPkg, eventType: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Price (₹)"
                value={newPkg.basePriceRupees}
                onChange={(e) => setNewPkg({ ...newPkg, basePriceRupees: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Guests"
                value={newPkg.guestCapacity}
                onChange={(e) => setNewPkg({ ...newPkg, guestCapacity: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <button className="bg-orange-600 text-white rounded-lg text-xs font-semibold py-2">
                + Add Package
              </button>
            </form>
            <div className="space-y-2">
              {packages.map((p) => (
                <div key={p._id} className="bg-white p-3 rounded-xl border flex justify-between items-center text-sm">
                  <span>
                    <strong>{p.name}</strong> ({p.eventType}) • {formatINR(p.basePricePaise)}
                  </span>
                  <button
                    onClick={async () => {
                      await api.put(`/api/platform/admin/packages/${p._id}`, { isActive: !p.isActive });
                      loadAdmin();
                    }}
                    className={`px-3 py-1 rounded text-xs font-semibold ${
                      p.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {p.isActive ? "Active" : "Inactive"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "bookings" && (
          <div className="space-y-3">
            <h1 className="text-xl font-bold">All Platform Bookings</h1>
            {bookings.map((b) => (
              <div key={b._id} className="bg-white p-4 rounded-xl border flex justify-between text-sm">
                <div>
                  <strong>{b.bookingCode}</strong> — {b.customerId?.name} → {b.vendorId?.businessName}
                  <p className="text-xs text-slate-500">
                    {formatDateIN(b.eventDate)} • {formatINR(b.pricing?.totalPaise)} • {b.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "users" && (
          <div className="space-y-3">
            <h1 className="text-xl font-bold">User & Role Management</h1>
            {users.map((u) => (
              <div key={u._id} className="bg-white p-3 rounded-xl border flex justify-between items-center text-sm">
                <div>
                  <strong>{u.name}</strong> ({u.email})
                </div>
                <select
                  value={u.role}
                  onChange={(e) => handleRoleChange(u._id, e.target.value)}
                  className="border rounded-lg px-2 py-1 text-xs bg-white"
                >
                  {[
                    "Customer",
                    "Vendor",
                    "EventManager",
                    "Operations",
                    "Finance",
                    "Support",
                    "Admin",
                    "SuperAdmin",
                  ].map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {tab === "coupons" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold">Coupons</h1>
            <form onSubmit={handleCreateCoupon} className="bg-white p-4 rounded-xl border flex flex-wrap gap-2">
              <input
                type="text"
                required
                placeholder="CODE"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Discount (paise)"
                value={newCoupon.discountValue}
                onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })}
                className="border rounded-lg px-3 py-2 text-sm"
              />
              <button className="px-4 py-2 bg-orange-600 text-white rounded-lg text-xs font-semibold">
                Create Coupon
              </button>
            </form>
            {coupons.map((c) => (
              <div key={c._id} className="bg-white p-3 rounded-xl border flex justify-between text-sm">
                <strong>{c.code}</strong>
                <span>{formatINR(c.discountValue)} off</span>
              </div>
            ))}
          </div>
        )}

        {tab === "features" && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold">Platform Feature Flags & Monetization Controls</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {featureFlags.map((flag) => (
                <div
                  key={flag.key}
                  className="bg-white p-4 rounded-xl border flex items-center justify-between gap-3"
                >
                  <div>
                    <strong className="text-sm text-slate-900 block">{flag.label}</strong>
                    <span className="text-xs text-slate-500">Key: {flag.key}</span>
                  </div>
                  <button
                    onClick={async () => {
                      await api.put(`/api/commerce/feature-flags/${flag.key}`, {
                        enabled: !flag.enabled,
                      });
                      toast.success(`${flag.label} ${!flag.enabled ? "enabled" : "disabled"}`);
                      loadAdmin();
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      flag.enabled
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {flag.enabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "queries" && <CustomerQueries />}
        {tab === "feedback" && <CustomerFeedback />}
      </main>
    </div>
  );
};

export default AdminPanel;
