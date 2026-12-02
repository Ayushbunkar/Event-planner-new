import ServiceCategory from "../models/serviceCategoryModel.js";
import Vendor from "../models/vendorModel.js";
import VendorService from "../models/vendorServiceModel.js";
import Package from "../models/packageModel.js";
import Review from "../models/reviewModel.js";
import VendorAvailability from "../models/vendorAvailabilityModel.js";
import WorkerProfile from "../models/workerProfileModel.js";
import Booking from "../models/bookingModel.js";
import { parseSearchQuery } from "../utils/searchParser.js";

let categoriesCache = { data: null, expiresAt: 0 };

export const getCategories = async (req, res, next) => {
  try {
    const { includeInactive, q } = req.query;
    if (!includeInactive && !q && categoriesCache.data && Date.now() < categoriesCache.expiresAt) {
      return res.json({ success: true, data: categoriesCache.data });
    }
    const filter = includeInactive === "true" ? {} : { isActive: true };
    if (q) {
      filter.$or = [
        { nameEn: { $regex: q, $options: "i" } },
        { nameHi: { $regex: q, $options: "i" } },
      ];
    }
    const categories = await ServiceCategory.find(filter).sort({ sortOrder: 1, nameEn: 1 }).lean();
    if (!includeInactive && !q) {
      categoriesCache = { data: categories, expiresAt: Date.now() + 30_000 };
    }
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
};

export const searchVendors = async (req, res, next) => {
  try {
    const {
      city,
      locality,
      category,
      q,
      maxBudgetPaise,
      minRating,
      verifiedOnly,
      vendorType,
      availableDate,
      sort = "rating",
      page = 1,
      limit = 20,
    } = req.query;

    const filter = { isDeleted: false, verificationStatus: "Approved" };
    if (verifiedOnly === "false") {
      delete filter.verificationStatus;
      filter.verificationStatus = { $ne: "Suspended" };
    }
    if (city) filter.city = { $regex: city, $options: "i" };
    if (locality) filter.locality = { $regex: locality, $options: "i" };
    if (vendorType) filter.vendorType = vendorType;
    if (minRating) filter.ratingAvg = { $gte: Number(minRating) };
    if (maxBudgetPaise) filter.startingPricePaise = { $lte: Number(maxBudgetPaise) };

    if (category) {
      const catDoc = await ServiceCategory.findOne({
        $or: [{ slug: category }, ...(category.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: category }] : [])],
      });
      if (catDoc) filter.categories = catDoc._id;
    }

    if (q) {
      filter.$or = [
        { businessName: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
        { city: { $regex: q, $options: "i" } },
        { locality: { $regex: q, $options: "i" } },
        { vendorType: { $regex: q, $options: "i" } },
      ];
    }

    if (availableDate) {
      const unavailable = await VendorAvailability.find({
        dateKey: availableDate,
        status: { $in: ["Booked", "Blocked"] },
      }).distinct("vendorId");
      if (unavailable.length > 0) {
        filter._id = { $nin: unavailable };
      }
    }

    let sortObj = { isFeatured: -1, ratingAvg: -1, reviewCount: -1 };
    if (sort === "price_asc") sortObj = { startingPricePaise: 1, ratingAvg: -1 };
    if (sort === "price_desc") sortObj = { startingPricePaise: -1, ratingAvg: -1 };

    const skip = (Number(page) - 1) * Number(limit);
    const [vendors, total] = await Promise.all([
      Vendor.find(filter)
        .select("-documents -bankDetails")
        .populate("categories", "nameEn nameHi slug icon")
        .sort(sortObj)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Vendor.countDocuments(filter),
    ]);

    const sanitized = vendors.map((obj) => {
      if (!obj.showPublicAddress) delete obj.businessAddress;
      return obj;
    });

    res.json({
      success: true,
      data: sanitized,
      pagination: { page: Number(page), limit: Number(limit), total },
    });
  } catch (err) {
    next(err);
  }
};

export const getVendorDetail = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: idOrSlug, isDeleted: false }
      : { slug: idOrSlug, isDeleted: false };

    const vendor = await Vendor.findOne(query)
      .select("-documents -bankDetails")
      .populate("categories", "nameEn nameHi slug icon bookingFieldsSchema");

    if (!vendor) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    const [services, packages, reviews] = await Promise.all([
      VendorService.find({ vendorId: vendor._id, isActive: true, isDeleted: false })
        .populate("categoryId", "nameEn nameHi slug bookingFieldsSchema")
        .lean(),
      Package.find({ vendorId: vendor._id, isActive: true }).lean(),
      Review.find({ vendorId: vendor._id, moderationStatus: "Published" })
        .populate("customerId", "name photo")
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    const vendorObj = vendor.toObject();
    if (!vendorObj.showPublicAddress) delete vendorObj.businessAddress;

    res.json({
      success: true,
      data: { vendor: vendorObj, services, packages, reviews },
    });
  } catch (err) {
    next(err);
  }
};

export const searchServices = async (req, res, next) => {
  try {
    const { category, city, q, maxPricePaise, pricingModel, page = 1, limit = 24 } = req.query;
    const filter = { isActive: true, isDeleted: false };

    if (city) filter.city = { $regex: city, $options: "i" };
    if (pricingModel) filter.pricingModel = pricingModel;
    if (maxPricePaise) filter.basePricePaise = { $lte: Number(maxPricePaise) };

    if (category) {
      const catDoc = await ServiceCategory.findOne({
        $or: [{ slug: category }, ...(category.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: category }] : [])],
      });
      if (catDoc) filter.categoryId = catDoc._id;
    }

    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { titleHi: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [services, total] = await Promise.all([
      VendorService.find(filter)
        .populate("vendorId", "businessName slug city locality ratingAvg reviewCount verificationStatus vendorType")
        .populate("categoryId", "nameEn nameHi slug bookingFieldsSchema")
        .sort({ basePricePaise: 1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      VendorService.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: services,
      pagination: { page: Number(page), limit: Number(limit), total },
    });
  } catch (err) {
    next(err);
  }
};

let packagesCache = { data: null, expiresAt: 0 };

export const getPackages = async (req, res, next) => {
  try {
    const { eventType, city, maxBudgetPaise, type } = req.query;
    const isUnfiltered = !eventType && !city && !maxBudgetPaise && !type;
    if (isUnfiltered && packagesCache.data && Date.now() < packagesCache.expiresAt) {
      return res.json({ success: true, data: packagesCache.data });
    }
    const filter = { isActive: true };
    if (eventType) filter.eventType = { $regex: eventType, $options: "i" };
    if (type) filter.type = type;
    if (maxBudgetPaise) filter.basePricePaise = { $lte: Number(maxBudgetPaise) };
    if (city && city !== "All Cities") {
      filter.$or = [{ city: "All Cities" }, { city: { $regex: city, $options: "i" } }];
    }

    const packages = await Package.find(filter)
      .populate("vendorId", "businessName city locality ratingAvg")
      .sort({ isFeatured: -1, basePricePaise: 1 })
      .lean();

    if (isUnfiltered) {
      packagesCache = { data: packages, expiresAt: Date.now() + 30_000 };
    }

    res.json({ success: true, data: packages });
  } catch (err) {
    next(err);
  }
};

export const customizePackagePrice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { removedItemIds = [], selectedOptionLabels = [] } = req.body;
    const pkg = await Package.findById(id);
    if (!pkg) return res.status(404).json({ message: "Package not found" });

    let totalPaise = pkg.basePricePaise;

    for (const item of pkg.includedServices) {
      if (item.removable && removedItemIds.includes(String(item._id))) {
        totalPaise -= item.pricePaise;
      }
    }

    for (const opt of pkg.customizableOptions) {
      if (selectedOptionLabels.includes(opt.label)) {
        totalPaise += opt.pricePaise;
      }
    }

    totalPaise = Math.max(0, totalPaise);
    res.json({
      success: true,
      data: {
        packageId: pkg._id,
        basePricePaise: pkg.basePricePaise,
        customizedTotalPaise: totalPaise,
        currency: "INR",
      },
    });
  } catch (err) {
    next(err);
  }
};

export const unifiedSearch = async (req, res, next) => {
  try {
    const { q = "", city = "", locality = "", category = "", date = "", maxBudgetPaise = "" } = req.query;
    const parsed = parseSearchQuery(q);

    const effectiveCity = city || parsed.city || "";
    const effectiveLocality = locality || parsed.locality || "";
    const effectiveCategory = category || parsed.categorySlug || "";
    const effectiveDate = date || parsed.dateKey || "";
    const effectiveBudget = maxBudgetPaise ? Number(maxBudgetPaise) : parsed.maxBudgetPaise;

    // 1. Query Workers
    const workerFilter = { verificationStatus: "Approved" };
    if (effectiveCity) workerFilter.city = { $regex: effectiveCity, $options: "i" };
    if (effectiveLocality) workerFilter.locality = { $regex: effectiveLocality, $options: "i" };
    if (effectiveCategory && parsed.targetKind !== "vendor") {
      workerFilter.categorySlug = effectiveCategory;
    } else if (q && !effectiveCategory) {
      workerFilter.$or = [
        { displayName: { $regex: q, $options: "i" } },
        { categoryLabel: { $regex: q, $options: "i" } },
        { skills: { $regex: q, $options: "i" } },
      ];
    }
    if (effectiveDate) workerFilter.blockedDates = { $ne: effectiveDate };
    if (effectiveBudget && parsed.targetKind === "worker") {
      workerFilter.ratePaise = { $lte: effectiveBudget };
    }

    // 2. Query Vendors
    const vendorFilter = { isDeleted: false, verificationStatus: "Approved" };
    if (effectiveCity) vendorFilter.city = { $regex: effectiveCity, $options: "i" };
    if (effectiveLocality) vendorFilter.locality = { $regex: effectiveLocality, $options: "i" };
    if (effectiveCategory) {
      const catDoc = await ServiceCategory.findOne({ slug: effectiveCategory });
      if (catDoc) vendorFilter.categories = catDoc._id;
    } else if (q) {
      vendorFilter.$or = [
        { businessName: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
        { vendorType: { $regex: q, $options: "i" } },
      ];
    }
    if (effectiveBudget) vendorFilter.startingPricePaise = { $lte: effectiveBudget };

    // 3. Query Services & Packages
    const svcFilter = { isActive: true, isDeleted: false };
    if (effectiveCity) svcFilter.city = { $regex: effectiveCity, $options: "i" };
    if (effectiveBudget) svcFilter.basePricePaise = { $lte: effectiveBudget };
    if (q && !effectiveCategory) {
      svcFilter.$or = [
        { title: { $regex: q, $options: "i" } },
        { titleHi: { $regex: q, $options: "i" } },
      ];
    }

    const pkgFilter = { isActive: true };
    if (effectiveBudget) pkgFilter.basePricePaise = { $lte: effectiveBudget };

    const [workers, vendors, services, packages] = await Promise.all([
      WorkerProfile.find(workerFilter).select("-privateInfo").sort({ ratingAvg: -1 }).limit(12),
      Vendor.find(vendorFilter)
        .select("-documents -bankDetails")
        .populate("categories", "nameEn nameHi slug")
        .sort({ ratingAvg: -1 })
        .limit(12),
      VendorService.find(svcFilter)
        .populate("vendorId", "businessName slug city locality ratingAvg vendorType")
        .populate("categoryId", "nameEn nameHi slug")
        .sort({ basePricePaise: 1 })
        .limit(12),
      Package.find(pkgFilter).sort({ basePricePaise: 1 }).limit(8),
    ]);

    res.json({
      success: true,
      data: {
        parsedIntent: {
          ...parsed,
          city: effectiveCity || null,
          locality: effectiveLocality || null,
          categorySlug: effectiveCategory || null,
          dateKey: effectiveDate || null,
          maxBudgetPaise: effectiveBudget || null,
        },
        workers,
        vendors,
        services,
        packages,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const compareVendors = async (req, res, next) => {
  try {
    const { vendorIds = [] } = req.body;
    if (!Array.isArray(vendorIds) || vendorIds.length < 2 || vendorIds.length > 4) {
      return res.status(400).json({ message: "Select between 2 and 4 vendors to compare" });
    }

    const vendors = await Vendor.find({ _id: { $in: vendorIds }, isDeleted: false })
      .select("-documents -bankDetails")
      .populate("categories", "nameEn nameHi");

    const results = await Promise.all(
      vendors.map(async (v) => {
        const [services, completedBookings] = await Promise.all([
          VendorService.find({ vendorId: v._id, isActive: true, isDeleted: false }).select(
            "title pricingModel basePricePaise minBookingPaise inclusions exclusions attributes"
          ),
          Booking.countDocuments({ vendorId: v._id, status: "Completed" }),
        ]);

        const primaryService = services[0] || null;
        return {
          _id: v._id,
          businessName: v.businessName,
          slug: v.slug,
          vendorType: v.vendorType,
          verificationStatus: v.verificationStatus,
          city: v.city,
          locality: v.locality,
          experienceYears: v.experienceYears,
          startingPricePaise: v.startingPricePaise,
          ratingAvg: v.ratingAvg,
          reviewCount: v.reviewCount,
          completedBookings,
          primaryService,
          servicesCount: services.length,
        };
      })
    );

    res.json({ success: true, data: results });
  } catch (err) {
    next(err);
  }
};
