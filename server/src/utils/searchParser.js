const CATEGORY_SYNONYMS = [
  {
    slug: "bai-maid-cleaning",
    kind: "worker",
    terms: ["bai", "maid", "safai", "safai wali", "jhadu", "pocha", "bartan", "dishwashing", "house help", "cleaning", "cleanup", "housekeeping", "बाई", "सफाई"],
  },
  {
    slug: "cooking-kitchen-staff",
    kind: "worker",
    terms: ["cook", "bawarchi", "rasoiya", "kitchen helper", "food prep", "cutting", "halwai helper", "रसोइया", "बावर्ची"],
  },
  {
    slug: "waiters-serving-staff",
    kind: "worker",
    terms: ["waiter", "waiters", "waitress", "serving", "buffet", "welcome staff", "वेटर"],
  },
  {
    slug: "event-helpers-labour",
    kind: "worker",
    terms: ["helper", "helpers", "labour", "labor", "tent labour", "setup", "dismantling", "loading", "electrician", "generator", "मजदूर", "हेल्पर"],
  },
  {
    slug: "transport-security-support",
    kind: "worker",
    terms: ["driver", "tempo", "valet", "parking", "bouncer", "security", "guard", "runner"],
  },
  {
    slug: "religious-pandit",
    kind: "vendor",
    terms: ["pandit", "puja", "pooja", "griha pravesh", "katha", "havan", "mundan", "namkaran", "samagri", "पंडित", "पूजा"],
  },
  {
    slug: "wedding-traditional",
    kind: "vendor",
    terms: ["ghodi", "baggi", "baraat", "band baaja", "dhol", "shehnai", "mandap", "varmala", "palki", "घोड़ी", "बग्गी"],
  },
  {
    slug: "tent-decoration",
    kind: "vendor",
    terms: ["tent", "shamiana", "decor", "decoration", "flower", "lights", "lighting", "chairs", "tables", "stage", "टेंट", "सजावट"],
  },
  {
    slug: "food-catering",
    kind: "vendor",
    terms: ["catering", "caterer", "halwai", "thali", "chaat", "golgappa", "sweets", "mithai", "food", "कैटरिंग", "हलवाई"],
  },
  {
    slug: "birthday-anniversary",
    kind: "vendor",
    terms: ["birthday", "anniversary", "cake", "balloon", "magician", "mascot", "जन्मदिन", "सालगिरह"],
  },
  {
    slug: "photography-entertainment",
    kind: "vendor",
    terms: ["photo", "photographer", "video", "drone", "dj", "sound", "singer", "anchor", "डीजे", "फोटो"],
  },
  {
    slug: "venues-accommodation",
    kind: "vendor",
    terms: ["garden", "marriage garden", "banquet", "hall", "dharamshala", "farmhouse", "venue", "गार्डन", "हॉल"],
  },
  {
    slug: "makeup-styling",
    kind: "vendor",
    terms: ["makeup", "bridal", "mehendi", "mehndi", "henna", "hairstylist", "मेहंदी", "मेकअप"],
  },
];

const KNOWN_CITIES = ["indore", "jaipur", "lucknow", "bhopal", "varanasi", "delhi", "pune", "nagpur", "udaipur", "jodhpur"];
const KNOWN_LOCALITIES = ["vijay nagar", "palasia", "vaishali nagar", "gomti nagar", "ab road", "bhawarkua", "rajwada"];

export const parseSearchQuery = (rawQuery = "") => {
  const q = rawQuery.trim();
  const qLower = q.toLowerCase();

  let matchedCategory = null;
  for (const cat of CATEGORY_SYNONYMS) {
    if (cat.terms.some((t) => qLower.includes(t))) {
      matchedCategory = cat;
      break;
    }
  }

  const city = KNOWN_CITIES.find((c) => qLower.includes(c)) || null;
  const locality = KNOWN_LOCALITIES.find((l) => qLower.includes(l)) || null;

  // Date parsing ("aaj"/"today", "kal"/"tomorrow")
  let dateKey = null;
  if (qLower.includes("aaj") || qLower.includes("today") || qLower.includes("आज")) {
    dateKey = new Date().toISOString().slice(0, 10);
  } else if (qLower.includes("kal") || qLower.includes("tomorrow") || qLower.includes("कल")) {
    dateKey = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  }

  // Worker count (e.g., "2 bai", "3 waiter", "5 helpers")
  const workerCountMatch = qLower.match(/(\d+)\s*(?:bai|maid|safai|waiter|waiters|cook|cooks|halwai|helper|helpers|labour|staff)/i);
  const workerCount = workerCountMatch ? Number(workerCountMatch[1]) : null;

  // Duration hours (e.g., "5 ghante", "4 hours", "6 hr")
  const durationMatch = qLower.match(/(\d+)\s*(?:ghante|ghanta|hour|hours|hr|hrs|घंटे)/i);
  const durationHours = durationMatch ? Number(durationMatch[1]) : null;

  // Guest count (e.g., "300 people", "50 logon", "200 guests")
  const guestMatch = qLower.match(/(\d+)\s*(?:people|guests|logon|logo|person|persons|लोगों)/i);
  const guestCount = guestMatch ? Number(guestMatch[1]) : null;

  // Budget (e.g., "under 5000", "10000 ke andar", "₹10,000")
  const cleaned = qLower.replace(/,/g, "");
  const budgetMatch =
    cleaned.match(/(?:under|below|budget|₹|rs\.?)\s*(\d{3,7})/i) ||
    cleaned.match(/(\d{3,7})\s*(?:ke andar|tak|me|mein)/i);
  const maxBudgetPaise = budgetMatch ? Number(budgetMatch[1]) * 100 : null;

  return {
    rawQuery: q,
    categorySlug: matchedCategory?.slug || null,
    targetKind: matchedCategory?.kind || "all",
    city,
    locality,
    dateKey,
    workerCount,
    durationHours,
    guestCount,
    maxBudgetPaise,
  };
};
