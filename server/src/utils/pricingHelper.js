// All monetary math uses integer paise (1 INR = 100 paise)

export const calculateBookingPricing = ({
  basePaise = 0,
  extraPaise = 0,
  travelPaise = 0,
  discountPaise = 0,
  taxRateBps = 0, // e.g., 1800 = 18%, 0 for small/exempt
  platformFeeRateBps = 200, // 2% platform convenience fee
  commissionRateBps = 1000, // 10% vendor commission
  advanceRateBps = 2500, // 25% default advance
}) => {
  const subtotal = Math.max(0, Math.round(basePaise + extraPaise + travelPaise - discountPaise));
  const taxPaise = Math.round((subtotal * taxRateBps) / 10000);
  const platformFeePaise = Math.round((subtotal * platformFeeRateBps) / 10000);
  const totalPaise = subtotal + taxPaise + platformFeePaise;
  const advancePaise = Math.round((totalPaise * advanceRateBps) / 10000);
  const commissionPaise = Math.round((subtotal * commissionRateBps) / 10000);
  const vendorPayablePaise = Math.max(0, subtotal - commissionPaise);

  return {
    basePaise: Math.round(basePaise),
    extraPaise: Math.round(extraPaise),
    travelPaise: Math.round(travelPaise),
    taxPaise,
    platformFeePaise,
    discountPaise: Math.round(discountPaise),
    totalPaise,
    advancePaise,
    paidPaise: 0,
    remainingPaise: totalPaise,
    commissionRateBps,
    commissionPaise,
    vendorPayablePaise,
    currency: "INR",
  };
};

export const generateCode = (prefix = "BK") => {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
};
