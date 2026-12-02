import WorkerProfile from "../models/workerProfileModel.js";
import WorkerBooking from "../models/workerBookingModel.js";
import User from "../models/userModel.js";
import { generateCode } from "../utils/pricingHelper.js";
import { createNotification } from "../utils/notificationHelper.js";

export const searchWorkers = async (req, res, next) => {
  try {
    const {
      city,
      locality,
      categorySlug,
      q,
      maxRatePaise,
      shift,
      availableDate,
      urgency,
      minTeamSize,
    } = req.query;

    const filter = { verificationStatus: "Approved" };
    if (city) filter.city = { $regex: city, $options: "i" };
    if (locality) filter.locality = { $regex: locality, $options: "i" };
    if (categorySlug) filter.categorySlug = categorySlug;
    if (maxRatePaise) filter.ratePaise = { $lte: Number(maxRatePaise) };
    if (shift) filter.availableShifts = shift;
    if (urgency === "Today") filter.isAvailableNow = true;
    if (minTeamSize) filter.maxTeamSize = { $gte: Number(minTeamSize) };
    if (availableDate) filter.blockedDates = { $ne: availableDate };

    if (q) {
      filter.$or = [
        { displayName: { $regex: q, $options: "i" } },
        { categoryLabel: { $regex: q, $options: "i" } },
        { categoryLabelHi: { $regex: q, $options: "i" } },
        { skills: { $regex: q, $options: "i" } },
        { locality: { $regex: q, $options: "i" } },
        { city: { $regex: q, $options: "i" } },
      ];
    }

    const workers = await WorkerProfile.find(filter)
      .select("-privateInfo")
      .sort({ ratingAvg: -1, completedJobsCount: -1 })
      .limit(40);

    res.json({ success: true, data: workers });
  } catch (err) {
    next(err);
  }
};

export const getWorkerPublicDetail = async (req, res, next) => {
  try {
    const worker = await WorkerProfile.findById(req.params.id).select("-privateInfo");
    if (!worker) return res.status(404).json({ message: "Worker not found" });
    res.json({ success: true, data: worker });
  } catch (err) {
    next(err);
  }
};

export const registerWorker = async (req, res, next) => {
  try {
    const existing = await WorkerProfile.findOne({ userId: req.user._id });
    if (existing) {
      return res.status(409).json({ message: "Worker profile already exists for this account" });
    }

    const {
      displayName,
      categorySlug,
      categoryLabel,
      categoryLabelHi = "",
      skills = [],
      bio = "",
      city,
      locality = "",
      serviceRadiusKm = 15,
      languages = ["Hindi"],
      experienceYears = 1,
      pricingModel = "per_hour",
      rateRupees,
      ratePaise,
      minDuration = 3,
      travelChargeRupees = 0,
      availableShifts = ["Morning", "Afternoon", "Evening"],
      maxTeamSize = 1,
      phone = "",
      homeAddress = "",
      aadhaarLast4 = "",
      upiId = "",
    } = req.body;

    if (!displayName || !city || !categorySlug) {
      return res.status(400).json({ message: "Display name, category, and city are required" });
    }

    const computedRatePaise =
      ratePaise !== undefined ? Math.round(Number(ratePaise)) : Math.round(Number(rateRupees || 150) * 100);

    const worker = await WorkerProfile.create({
      userId: req.user._id,
      displayName,
      photo: req.user.photo && !req.user.photo.includes("placehold.co") ? req.user.photo : "/images/event-support.jpg",
      categorySlug,
      categoryLabel: categoryLabel || categorySlug,
      categoryLabelHi,
      skills,
      bio,
      city,
      locality,
      serviceRadiusKm: Number(serviceRadiusKm) || 15,
      languages,
      experienceYears: Number(experienceYears) || 1,
      pricingModel,
      ratePaise: computedRatePaise,
      minDuration: Number(minDuration) || 3,
      travelChargePaise: Math.round(Number(travelChargeRupees || 0) * 100),
      availableShifts,
      maxTeamSize: Number(maxTeamSize) || 1,
      privateInfo: {
        phone: phone || req.user.phone,
        homeAddress,
        aadhaarMasked: aadhaarLast4 ? `XXXX-XXXX-${aadhaarLast4}` : "",
        upiId,
      },
      verificationStatus: "Submitted",
    });

    await User.findByIdAndUpdate(req.user._id, {
      role: ["Admin", "SuperAdmin"].includes(req.user.role) ? req.user.role : "IndividualWorker",
    });

    res.status(201).json({ success: true, data: worker });
  } catch (err) {
    next(err);
  }
};

export const getMyWorkerDashboard = async (req, res, next) => {
  try {
    const worker = await WorkerProfile.findOne({ userId: req.user._id });
    if (!worker) return res.status(404).json({ message: "Worker profile not found" });

    const rawJobs = await WorkerBooking.find({ workerId: worker._id })
      .populate("customerId", "name")
      .populate("eventId", "name eventCategory")
      .sort({ dateKey: 1, createdAt: -1 });

    // Protect exactAddress until worker accepts/confirms the job
    const jobs = rawJobs.map((j) => {
      const obj = j.toObject();
      if (["Requested", "Rejected", "Cancelled"].includes(obj.status)) {
        obj.exactAddress = `${obj.locality || obj.city} (Revealed after acceptance)`;
      }
      return obj;
    });

    const todayKey = new Date().toISOString().slice(0, 10);
    const todaysJobs = jobs.filter(
      (j) => j.dateKey === todayKey && ["Accepted", "Confirmed", "CheckedIn"].includes(j.status)
    );
    const newRequests = jobs.filter((j) => j.status === "Requested");
    const completedJobs = jobs.filter((j) => j.status === "Completed");
    const grossEarningsPaise = completedJobs.reduce(
      (sum, j) => sum + (j.pricing?.workerPayoutPaise || 0),
      0
    );
    const pendingPayoutPaise = completedJobs
      .filter((j) => j.payoutStatus === "Pending")
      .reduce((sum, j) => sum + (j.pricing?.workerPayoutPaise || 0), 0);

    res.json({
      success: true,
      data: {
        worker,
        jobs,
        stats: {
          todaysCount: todaysJobs.length,
          newRequestsCount: newRequests.length,
          completedCount: completedJobs.length,
          grossEarningsPaise,
          pendingPayoutPaise,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateWorkerAvailability = async (req, res, next) => {
  try {
    const worker = await WorkerProfile.findOne({ userId: req.user._id });
    if (!worker) return res.status(404).json({ message: "Worker profile not found" });

    const { isAvailableNow, blockedDates } = req.body;
    if (isAvailableNow !== undefined) worker.isAvailableNow = Boolean(isAvailableNow);
    if (Array.isArray(blockedDates)) worker.blockedDates = blockedDates;
    await worker.save();
    res.json({ success: true, data: worker });
  } catch (err) {
    next(err);
  }
};

const createSingleWorkerBookingRecord = async ({
  customerId,
  workerId,
  eventId = null,
  dateKey,
  shift = "Morning",
  urgency = "Scheduled",
  workerCount = 1,
  durationUnits = 4,
  exactAddress,
  taskDescription = "",
  foodArrangement = false,
}) => {
  const worker = await WorkerProfile.findById(workerId);
  if (!worker) {
    const err = new Error("Worker not found");
    err.statusCode = 404;
    throw err;
  }
  if (worker.blockedDates.includes(dateKey)) {
    const err = new Error(`${worker.displayName} is unavailable on ${dateKey}`);
    err.statusCode = 409;
    throw err;
  }

  const count = Math.max(1, Number(workerCount));
  const duration = Math.max(worker.minDuration || 1, Number(durationUnits));
  const unitRatePaise = worker.ratePaise;
  const multiplier = worker.pricingModel === "per_hour" ? duration : 1;
  const labourTotalPaise = unitRatePaise * count * multiplier;
  const travelChargePaise = (worker.travelChargePaise || 0) * count;
  const emergencyChargePaise = urgency === "Today" ? 10000 * count : 0; // ₹100 disclosed emergency fee
  const platformFeePaise = Math.round(labourTotalPaise * 0.05); // 5% platform fee
  const totalPaise = labourTotalPaise + travelChargePaise + emergencyChargePaise + platformFeePaise;
  const workerPayoutPaise = labourTotalPaise + travelChargePaise + emergencyChargePaise;

  const booking = await WorkerBooking.create({
    bookingCode: generateCode("WK"),
    customerId,
    workerId: worker._id,
    eventId,
    categoryLabel: worker.categoryLabel,
    dateKey,
    shift,
    urgency,
    workerCount: count,
    durationUnits: duration,
    pricingModel: worker.pricingModel,
    city: worker.city,
    locality: worker.locality,
    exactAddress,
    taskDescription,
    foodArrangement,
    pricing: {
      unitRatePaise,
      labourTotalPaise,
      travelChargePaise,
      emergencyChargePaise,
      platformFeePaise,
      totalPaise,
      workerPayoutPaise,
      currency: "INR",
    },
    status: "Requested",
  });

  await createNotification({
    userId: worker.userId,
    type: "worker_job_request",
    title: `New Job Request (${booking.bookingCode})`,
    titleHi: `नया काम अनुरोध (${booking.bookingCode})`,
    message: `${count} worker(s) needed on ${dateKey} (${shift}). Payout: ₹${Math.round(
      workerPayoutPaise / 100
    )}`,
    link: "/worker-dashboard",
  });

  return booking;
};

export const createWorkerBooking = async (req, res, next) => {
  try {
    const booking = await createSingleWorkerBookingRecord({
      customerId: req.user._id,
      ...req.body,
    });
    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
};

export const createBatchWorkerBooking = async (req, res, next) => {
  try {
    const { items = [], eventId = null, dateKey, shift = "FullDay", urgency = "Scheduled", exactAddress } = req.body;
    if (!Array.isArray(items) || items.length === 0 || !dateKey || !exactAddress) {
      return res.status(400).json({ message: "items, dateKey and exactAddress are required" });
    }

    const created = [];
    for (const item of items) {
      const bk = await createSingleWorkerBookingRecord({
        customerId: req.user._id,
        workerId: item.workerId,
        eventId,
        dateKey,
        shift: item.shift || shift,
        urgency,
        workerCount: item.workerCount || 1,
        durationUnits: item.durationUnits || 4,
        exactAddress,
        taskDescription: item.taskDescription || "",
        foodArrangement: Boolean(item.foodArrangement),
      });
      created.push(bk);
    }

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
};

export const getMyWorkerBookings = async (req, res, next) => {
  try {
    const bookings = await WorkerBooking.find({ customerId: req.user._id })
      .populate("workerId", "displayName categoryLabel city locality photo ratingAvg")
      .populate("eventId", "name eventDate")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
};

export const updateWorkerBookingAction = async (req, res, next) => {
  try {
    const { action, issueNote = "" } = req.body;
    const booking = await WorkerBooking.findById(req.params.id).populate("workerId", "userId displayName");
    if (!booking) return res.status(404).json({ message: "Worker booking not found" });

    const isWorker = String(booking.workerId?.userId) === String(req.user._id);
    const isCustomer = String(booking.customerId) === String(req.user._id);
    const isOps = ["Operations", "FieldCoordinator", "Admin", "SuperAdmin"].includes(req.user.role);

    if (!isWorker && !isCustomer && !isOps) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (action === "Accept" && (isWorker || isOps)) {
      booking.status = "Confirmed";
    } else if (action === "Reject" && (isWorker || isOps)) {
      booking.status = "Rejected";
    } else if (action === "CheckIn" && (isWorker || isOps)) {
      booking.status = "CheckedIn";
      booking.checkInAt = new Date();
    } else if (action === "CheckOut" && (isWorker || isOps)) {
      booking.status = "Completed";
      booking.checkOutAt = new Date();
      await WorkerProfile.findByIdAndUpdate(booking.workerId._id, {
        $inc: { completedJobsCount: 1 },
      });
    } else if (action === "ConfirmCompletion" && (isCustomer || isOps)) {
      booking.customerConfirmedCompletion = true;
      booking.status = "Completed";
      booking.payoutStatus = "Released";
    } else if (action === "ReportNoShow" && (isCustomer || isOps)) {
      booking.status = "ReplacementRequested";
      booking.issueNote = issueNote || "Customer requested urgent replacement";
    } else if (action === "Cancel" && (isCustomer || isOps)) {
      booking.status = "Cancelled";
    } else {
      return res.status(400).json({ message: "Invalid action for your role" });
    }

    await booking.save();
    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
};
