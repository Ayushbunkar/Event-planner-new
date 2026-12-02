export const formatINR = (paise = 0) => {
  const rupees = Math.round(Number(paise || 0) / 100);
  return `₹${rupees.toLocaleString("en-IN")}`;
};

export const formatDateIN = (dateStr) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const PRICING_MODEL_LABELS = {
  fixed: "Fixed Price",
  per_hour: "Per Hour",
  per_day: "Per Day",
  per_plate: "Per Plate",
  per_guest: "Per Guest",
  per_person: "Per Person",
  per_item: "Per Item",
  per_km: "Per Km",
  custom: "Custom Quote",
  starting_price: "Starting Price",
};
