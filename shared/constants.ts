import type { UserRole } from "./types";

export const formatINR = (paise = 0): string => {
  const rupees = Math.round(Number(paise || 0) / 100);
  return `₹${rupees.toLocaleString("en-IN")}`;
};

export const formatDateIN = (dateStr?: string): string => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export type RoleGroup = "customer" | "vendor" | "worker" | "admin";

export const getRoleGroup = (role?: UserRole | string): RoleGroup => {
  if (role === "IndividualWorker") return "worker";
  if (["Vendor", "VendorManager", "VendorStaff"].includes(role || "")) return "vendor";
  if (
    ["Admin", "SuperAdmin", "Operations", "FieldCoordinator", "EventManager", "Finance", "Support"].includes(
      role || ""
    )
  ) {
    return "admin";
  }
  return "customer";
};

export const WORKER_CATEGORY_OPTIONS = [
  { slug: "", label: "All Workers" },
  { slug: "bai-maid-cleaning", label: "Bai / Maid / Safai Wali" },
  { slug: "cooking-kitchen-staff", label: "Cook / Bawarchi / Kitchen" },
  { slug: "waiters-serving-staff", label: "Waiters & Serving Staff" },
  { slug: "event-helpers-labour", label: "Event Helpers & Labour" },
  { slug: "transport-security-support", label: "Driver / Valet / Security" },
  { slug: "post-event-cleaning", label: "Post-Event Cleanup" },
];
