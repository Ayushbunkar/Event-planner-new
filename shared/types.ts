export type UserRole =
  | "Customer"
  | "User"
  | "IndividualWorker"
  | "Vendor"
  | "VendorManager"
  | "VendorStaff"
  | "EventManager"
  | "Operations"
  | "FieldCoordinator"
  | "Finance"
  | "Support"
  | "Admin"
  | "SuperAdmin";

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  photo?: string;
  city?: string;
  preferredLanguage?: "en" | "hi";
  vendorId?: string | null;
}

export interface ServiceCategory {
  _id: string;
  nameEn: string;
  nameHi: string;
  slug: string;
  kind?: "vendor" | "worker" | "both";
  descriptionEn?: string;
  descriptionHi?: string;
}

export interface VendorSummary {
  _id: string;
  businessName: string;
  slug: string;
  vendorType: string;
  city: string;
  locality?: string;
  description?: string;
  startingPricePaise: number;
  ratingAvg: number;
  reviewCount: number;
  experienceYears: number;
  verificationStatus: string;
  coverImage?: string;
}

export interface WorkerSummary {
  _id: string;
  displayName: string;
  photo?: string;
  categorySlug: string;
  categoryLabel: string;
  categoryLabelHi?: string;
  skills: string[];
  bio?: string;
  city: string;
  locality?: string;
  experienceYears: number;
  pricingModel: "per_hour" | "per_shift" | "per_day" | "per_event" | "per_task";
  ratePaise: number;
  minDuration: number;
  travelChargePaise: number;
  maxTeamSize: number;
  ratingAvg: number;
  verificationStatus: string;
}

export interface EventSummary {
  _id: string;
  name: string;
  eventCategory: string;
  eventDate: string;
  city: string;
  guestCount: number;
  budgetPaise: number;
  status: string;
  bookingCount?: number;
  bookedTotalPaise?: number;
  paidTotalPaise?: number;
}

export interface BookingSummary {
  _id: string;
  bookingCode: string;
  eventDate: string;
  dateKey: string;
  eventLocation: string;
  guestCount: number;
  status: string;
  paymentStatus: string;
  vendorId?: { _id: string; businessName: string; city: string; mobile?: string };
  customerId?: { _id: string; name: string; phone?: string; email?: string };
  pricing: {
    totalPaise: number;
    advancePaise: number;
    paidPaise: number;
    remainingPaise: number;
    currency: string;
  };
}

export interface WorkerBookingSummary {
  _id: string;
  bookingCode: string;
  categoryLabel: string;
  dateKey: string;
  shift: string;
  urgency: string;
  workerCount: number;
  durationUnits: number;
  pricingModel: string;
  city: string;
  locality?: string;
  exactAddress: string;
  status: string;
  payoutStatus: string;
  workerId?: { _id: string; displayName: string; categoryLabel: string; city: string };
  pricing: {
    totalPaise: number;
    workerPayoutPaise: number;
  };
}
