import Vendor from "../models/vendorModel.js";
import VendorService from "../models/vendorServiceModel.js";
import Package from "../models/packageModel.js";
import ServiceCategory from "../models/serviceCategoryModel.js";
import VendorAvailability from "../models/vendorAvailabilityModel.js";

const EVENT_ALLOCATIONS = {
  Weddings: [
    { slug: "venues-accommodation", share: 0.30, label: "Venue & Garden" },
    { slug: "food-catering", share: 0.35, label: "Food & Catering" },
    { slug: "tent-decoration", share: 0.15, label: "Tent & Mandap Decor" },
    { slug: "photography-entertainment", share: 0.12, label: "Photography & DJ" },
    { slug: "religious-pandit", share: 0.04, label: "Pandit & Rituals" },
    { slug: "wedding-traditional", share: 0.04, label: "Ghodi / Band / Baraat" },
  ],
  Birthdays: [
    { slug: "tent-decoration", share: 0.35, label: "Balloon & Theme Decor" },
    { slug: "food-catering", share: 0.40, label: "Snacks, Cake & Dinner" },
    { slug: "photography-entertainment", share: 0.25, label: "Photo & Entertainment" },
  ],
  "Griha Pravesh": [
    { slug: "religious-pandit", share: 0.35, label: "Vedic Pandit & Samagri" },
    { slug: "tent-decoration", share: 0.25, label: "Marigold & Home Decor" },
    { slug: "food-catering", share: 0.40, label: "Satvik Bhojan & Prasad" },
  ],
  Default: [
    { slug: "venues-accommodation", share: 0.25, label: "Venue" },
    { slug: "food-catering", share: 0.40, label: "Food & Catering" },
    { slug: "tent-decoration", share: 0.20, label: "Decoration" },
    { slug: "photography-entertainment", share: 0.15, label: "Photo & Sound" },
  ],
};

const generateChecklist = (eventType) => {
  const base = [
    { title: "Confirm event date & guest count", category: "Planning", completed: false },
    { title: "Lock venue or home space", category: "Venue", completed: false },
    { title: "Finalize catering menu & per-plate count", category: "Food", completed: false },
    { title: "Approve decoration & lighting theme", category: "Decor", completed: false },
    { title: "Verify vendor arrival timings 48h prior", category: "Execution", completed: false },
  ];
  if (eventType === "Weddings" || eventType === "Griha Pravesh") {
    base.splice(2, 0, {
      title: "Confirm Pandit ji & Puja Samagri list",
      category: "Rituals",
      completed: false,
    });
  }
  return base;
};

const generateTimeline = (eventType) => {
  if (eventType === "Weddings") {
    return [
      { time: "08:00 AM", title: "Decoration & Mandap Setup", status: "Pending" },
      { time: "10:00 AM", title: "Catering & Halwai Preparation", status: "Pending" },
      { time: "01:00 PM", title: "Photography & Videography Arrival", status: "Pending" },
      { time: "05:00 PM", title: "Ghodi, Baggi & Band Arrival", status: "Pending" },
      { time: "06:00 PM", title: "Baraat Procession", status: "Pending" },
      { time: "08:00 PM", title: "Varmala & Guest Reception", status: "Pending" },
      { time: "09:00 PM", title: "Family Dinner Service", status: "Pending" },
    ];
  }
  return [
    { time: "10:00 AM", title: "Venue & Decoration Setup", status: "Pending" },
    { time: "12:00 PM", title: "Food & Refreshment Setup", status: "Pending" },
    { time: "04:00 PM", title: "Guest Arrival & Welcome", status: "Pending" },
    { time: "06:00 PM", title: "Main Ceremony / Celebration", status: "Pending" },
    { time: "08:00 PM", title: "Dinner & Wrap-up", status: "Pending" },
  ];
};

export const generateAIEventPlan = async (req, res, next) => {
  try {
    const {
      eventType = "Weddings",
      city = "",
      eventDate = "",
      budgetPaise = 5000000, // ₹50,000 default
      guestCount = 100,
    } = req.body;

    const totalBudget = Math.max(100000, Number(budgetPaise));
    const allocations = EVENT_ALLOCATIONS[eventType] || EVENT_ALLOCATIONS.Default;

    let unavailableVendorIds = [];
    if (eventDate) {
      const dateKey = new Date(eventDate).toISOString().slice(0, 10);
      unavailableVendorIds = await VendorAvailability.find({
        dateKey,
        status: { $in: ["Booked", "Blocked"] },
      }).distinct("vendorId");
    }

    const recommendations = [];
    const missingServices = [];
    let estimatedTotalPaise = 0;

    for (const alloc of allocations) {
      const allocatedPaise = Math.round(totalBudget * alloc.share);
      const cat = await ServiceCategory.findOne({ slug: alloc.slug });

      const svcFilter = { isActive: true, isDeleted: false };
      if (cat) svcFilter.categoryId = cat._id;
      if (city) svcFilter.city = { $regex: city, $options: "i" };
      if (unavailableVendorIds.length > 0) svcFilter.vendorId = { $nin: unavailableVendorIds };

      let matchingServices = await VendorService.find(svcFilter)
        .populate("vendorId", "businessName slug city locality ratingAvg verificationStatus")
        .sort({ basePricePaise: 1 })
        .limit(3);

      // Fallback across all cities if none in requested city
      if (matchingServices.length === 0 && city) {
        delete svcFilter.city;
        matchingServices = await VendorService.find(svcFilter)
          .populate("vendorId", "businessName slug city locality ratingAvg verificationStatus")
          .sort({ basePricePaise: 1 })
          .limit(3);
      }

      if (matchingServices.length === 0) {
        missingServices.push(alloc.label);
      } else {
        const bestFit =
          matchingServices.find((s) => s.basePricePaise <= allocatedPaise) ||
          matchingServices[0];

        const estPrice = ["per_plate", "per_guest", "per_person"].includes(bestFit.pricingModel)
          ? Math.max(bestFit.minBookingPaise || 0, bestFit.basePricePaise * Number(guestCount))
          : bestFit.basePricePaise;

        estimatedTotalPaise += estPrice;
        recommendations.push({
          categoryLabel: alloc.label,
          categorySlug: alloc.slug,
          allocatedBudgetPaise: allocatedPaise,
          estimatedPricePaise: estPrice,
          priceType: "Estimated from Marketplace Listing (Confirm via Quotation)",
          withinBudget: estPrice <= allocatedPaise,
          recommendedService: bestFit,
          alternatives: matchingServices.slice(1),
        });
      }
    }

    const pkgFilter = { isActive: true, basePricePaise: { $lte: totalBudget * 1.15 } };
    const matchingPackages = await Package.find(pkgFilter).sort({ basePricePaise: 1 }).limit(4);

    const costSavingTips = [];
    if (estimatedTotalPaise > totalBudget) {
      costSavingTips.push(
        `Estimated total (₹${Math.round(estimatedTotalPaise / 100).toLocaleString(
          "en-IN"
        )}) exceeds your ₹${Math.round(totalBudget / 100).toLocaleString(
          "en-IN"
        )} budget. Consider a curated package or reducing per-plate count.`
      );
    }
    if (guestCount <= 40) {
      costSavingTips.push(
        "Small-Function Tip: Hosting at home or a community hall can save 25–35% on venue costs."
      );
    }
    costSavingTips.push(
      "Book verified local vendors in your locality to avoid outstation travel surcharges."
    );

    res.json({
      success: true,
      data: {
        summary: {
          eventType,
          city: city || "All Cities",
          guestCount: Number(guestCount),
          targetBudgetPaise: totalBudget,
          estimatedTotalPaise,
          withinBudget: estimatedTotalPaise <= totalBudget,
        },
        recommendations,
        matchingPackages,
        missingServices,
        checklist: generateChecklist(eventType),
        timeline: generateTimeline(eventType),
        costSavingTips,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const optimizeBudget = async (req, res, next) => {
  try {
    const { budgetPaise, selectedServiceIds = [], guestCount = 100 } = req.body;
    const services = await VendorService.find({ _id: { $in: selectedServiceIds } }).populate(
      "vendorId",
      "businessName city"
    );

    const items = services.map((s) => {
      const est = ["per_plate", "per_guest", "per_person"].includes(s.pricingModel)
        ? Math.max(s.minBookingPaise || 0, s.basePricePaise * Number(guestCount))
        : s.basePricePaise;
      return { service: s, estimatedPaise: est };
    });

    const currentTotalPaise = items.reduce((sum, i) => sum + i.estimatedPaise, 0);
    const overBudgetPaise = Math.max(0, currentTotalPaise - Number(budgetPaise));

    // Find cheaper alternatives for the most expensive items
    const sorted = [...items].sort((a, b) => b.estimatedPaise - a.estimatedPaise);
    const alternatives = [];

    for (const item of sorted.slice(0, 2)) {
      const cheaper = await VendorService.find({
        categoryId: item.service.categoryId,
        basePricePaise: { $lt: item.service.basePricePaise },
        isActive: true,
        isDeleted: false,
      })
        .populate("vendorId", "businessName city ratingAvg")
        .sort({ basePricePaise: 1 })
        .limit(2);

      if (cheaper.length > 0) {
        alternatives.push({
          expensiveServiceTitle: item.service.title,
          currentEstimatedPaise: item.estimatedPaise,
          cheaperOptions: cheaper,
        });
      }
    }

    const packages = await Package.find({
      isActive: true,
      basePricePaise: { $lte: Number(budgetPaise) },
    })
      .sort({ basePricePaise: -1 })
      .limit(3);

    res.json({
      success: true,
      data: {
        budgetPaise: Number(budgetPaise),
        currentTotalPaise,
        overBudgetPaise,
        alternatives,
        budgetPackages: packages,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const aiAssistantQuery = async (req, res, next) => {
  try {
    const { query = "" } = req.body;
    const qLower = query.toLowerCase();

    // Extract budget in INR if mentioned (e.g., "under 10000", "₹10,000", "10000")
    const budgetMatch = query.replace(/,/g, "").match(/(?:under|below|budget|₹|rs\.?)\s*(\d{3,7})/i);
    const maxBudgetPaise = budgetMatch ? Number(budgetMatch[1]) * 100 : null;

    // Extract city if mentioned
    const knownCities = ["indore", "jaipur", "lucknow", "bhopal", "varanasi", "delhi", "pune", "nagpur"];
    const matchedCity = knownCities.find((c) => qLower.includes(c));

    // Keyword -> category slug mapping (English + Hindi)
    let categorySlug = null;
    if (qLower.includes("pandit") || qLower.includes("puja") || qLower.includes("पंडित") || qLower.includes("पूजा")) {
      categorySlug = "religious-pandit";
    } else if (qLower.includes("garden") || qLower.includes("hall") || qLower.includes("venue") || qLower.includes("गार्डन")) {
      categorySlug = "venues-accommodation";
    } else if (qLower.includes("cater") || qLower.includes("food") || qLower.includes("halwai") || qLower.includes("कैटरिंग")) {
      categorySlug = "food-catering";
    } else if (qLower.includes("photo") || qLower.includes("dj") || qLower.includes("फोटो")) {
      categorySlug = "photography-entertainment";
    } else if (qLower.includes("decor") || qLower.includes("tent") || qLower.includes("birthday") || qLower.includes("सजावट")) {
      categorySlug = "tent-decoration";
    }

    const vendorFilter = { isDeleted: false, verificationStatus: "Approved" };
    if (matchedCity) vendorFilter.city = { $regex: matchedCity, $options: "i" };
    if (maxBudgetPaise) vendorFilter.startingPricePaise = { $lte: maxBudgetPaise };
    if (categorySlug) {
      const cat = await ServiceCategory.findOne({ slug: categorySlug });
      if (cat) vendorFilter.categories = cat._id;
    }

    const [vendors, packages] = await Promise.all([
      Vendor.find(vendorFilter)
        .select("-documents -bankDetails")
        .populate("categories", "nameEn nameHi slug")
        .sort({ ratingAvg: -1 })
        .limit(5),
      Package.find({
        isActive: true,
        ...(maxBudgetPaise ? { basePricePaise: { $lte: maxBudgetPaise } } : {}),
      })
        .sort({ basePricePaise: 1 })
        .limit(3),
    ]);

    res.json({
      success: true,
      data: {
        parsedIntent: {
          city: matchedCity || "Any",
          maxBudgetPaise,
          categorySlug,
        },
        reply:
          vendors.length > 0 || packages.length > 0
            ? `Found ${vendors.length} verified vendor(s) and ${packages.length} package(s) matching your request.`
            : "No exact match found in that filter. Try broadening your city or budget.",
        vendors,
        packages,
      },
    });
  } catch (err) {
    next(err);
  }
};
