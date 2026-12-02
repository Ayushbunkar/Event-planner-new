import Event from "../models/eventModel.js";
import Booking from "../models/bookingModel.js";
import WorkerBooking from "../models/workerBookingModel.js";
import User from "../models/userModel.js";
import { createNotification } from "../utils/notificationHelper.js";

const canAccessEvent = (event, userId, role) => {
  if (["Admin", "SuperAdmin", "Operations"].includes(role)) return true;
  if (String(event.customerId) === String(userId)) return true;
  if (event.assignedManagerId && String(event.assignedManagerId) === String(userId)) return true;
  return event.members?.some(
    (m) => m.userId && String(m.userId) === String(userId) && m.status === "Accepted"
  );
};

const canEditEvent = (event, userId, role) => {
  if (["Admin", "SuperAdmin", "EventManager"].includes(role)) return true;
  if (String(event.customerId) === String(userId)) return true;
  return event.members?.some(
    (m) =>
      m.userId &&
      String(m.userId) === String(userId) &&
      m.status === "Accepted" &&
      ["Owner", "CoPlanner"].includes(m.role)
  );
};

export const createEvent = async (req, res, next) => {
  try {
    const {
      name,
      eventCategory,
      eventDate,
      startTime,
      endTime,
      city,
      venueAddress,
      guestCount,
      budgetPaise,
      description,
      coverImage,
    } = req.body;

    if (!name || !eventCategory || !eventDate || !city) {
      return res.status(400).json({ message: "Name, category, date and city are required" });
    }

    const defaultChecklist = [
      { title: "Finalize guest list", category: "Planning", completed: false },
      { title: "Shortlist venue / garden", category: "Venue", completed: false },
      { title: "Confirm catering menu", category: "Food", completed: false },
      { title: "Book decoration & lighting", category: "Decor", completed: false },
    ];

    const event = await Event.create({
      customerId: req.user._id,
      name,
      eventCategory,
      eventDate,
      startTime,
      endTime,
      city,
      venueAddress,
      guestCount: Number(guestCount) || 50,
      budgetPaise: Math.round(Number(budgetPaise) || 0),
      description,
      coverImage,
      checklist: defaultChecklist,
      members: [
        {
          userId: req.user._id,
          email: req.user.email,
          name: req.user.name,
          role: "Owner",
          status: "Accepted",
        },
      ],
    });

    res.status(201).json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
};

export const getMyEvents = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const events = await Event.find({
      $or: [
        { customerId: userId },
        { "members.userId": userId, "members.status": "Accepted" },
      ],
    }).sort({ eventDate: 1 });

    // Attach booking summary counts
    const eventIds = events.map((e) => e._id);
    const bookings = await Booking.find({ eventId: { $in: eventIds } }).select(
      "eventId pricing.totalPaise pricing.paidPaise status"
    );

    const enriched = events.map((ev) => {
      const evBookings = bookings.filter((b) => String(b.eventId) === String(ev._id));
      const bookedTotalPaise = evBookings
        .filter((b) => b.status !== "Cancelled")
        .reduce((acc, b) => acc + (b.pricing?.totalPaise || 0), 0);
      const paidTotalPaise = evBookings.reduce((acc, b) => acc + (b.pricing?.paidPaise || 0), 0);
      return {
        ...ev.toObject(),
        bookingCount: evBookings.length,
        bookedTotalPaise,
        paidTotalPaise,
      };
    });

    res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
};

export const computeReadinessAndBudget = (event, bookings = [], workerBookings = []) => {
  const activeChecklist = (event.checklist || []).filter((c) => !c.notApplicable);
  const completedTasks = activeChecklist.filter((c) => c.completed).length;
  const checklistOk = activeChecklist.length > 0 && completedTasks === activeChecklist.length;

  const activeBookings = bookings.filter((b) => b.status !== "Cancelled");
  const confirmedVendors = activeBookings.filter((b) =>
    ["Confirmed", "InProgress", "Completed"].includes(b.status)
  );
  const confirmedWorkers = workerBookings.filter((w) =>
    ["Confirmed", "CheckedIn", "Completed"].includes(w.status)
  );

  const checks = [
    { key: "vendors", label: "At least 1 vendor confirmed", done: confirmedVendors.length > 0 },
    { key: "checklist", label: "Checklist tasks completed", done: checklistOk },
    {
      key: "payments",
      label: "Advance payments up to date",
      done: activeBookings.length === 0 || activeBookings.every((b) => (b.pricing?.paidPaise || 0) > 0),
    },
    { key: "guests", label: "Guest list created", done: (event.guests || []).length > 0 },
    { key: "schedule", label: "Event timeline prepared", done: (event.timeline || []).length > 0 },
    {
      key: "workers",
      label: "Event workers assigned (if booked)",
      done: workerBookings.length === 0 || confirmedWorkers.length === workerBookings.length,
    },
  ];

  const doneCount = checks.filter((c) => c.done).length;
  const scorePercent = Math.round((doneCount / checks.length) * 100);

  const confirmedBookingsPaise = activeBookings.reduce(
    (s, b) => s + (b.pricing?.totalPaise || 0),
    0
  );
  const workerTotalPaise = workerBookings
    .filter((w) => !["Cancelled", "Rejected"].includes(w.status))
    .reduce((s, w) => s + (w.pricing?.totalPaise || 0), 0);
  const actualPaidPaise = activeBookings.reduce((s, b) => s + (b.pricing?.paidPaise || 0), 0);
  const outstandingPaise = activeBookings.reduce(
    (s, b) => s + (b.pricing?.remainingPaise || 0),
    0
  );
  const personalExpensesPaise = (event.personalExpenses || []).reduce(
    (s, e) => s + (e.amountPaise || 0),
    0
  );
  const allocatedTotalPaise = (event.budgetAllocations || []).reduce(
    (s, a) => s + (a.allocatedPaise || 0),
    0
  );

  const totalCommittedPaise = confirmedBookingsPaise + workerTotalPaise + personalExpensesPaise;
  const remainingBudgetPaise = (event.budgetPaise || 0) - totalCommittedPaise;

  return {
    readiness: {
      scorePercent,
      doneCount,
      totalChecks: checks.length,
      checks,
      nextAction: checks.find((c) => !c.done)?.label || "All core readiness checks complete!",
    },
    budgetSummary: {
      totalBudgetPaise: event.budgetPaise || 0,
      contingencyReservePaise: event.contingencyReservePaise || 0,
      allocatedTotalPaise,
      confirmedBookingsPaise,
      workerTotalPaise,
      personalExpensesPaise,
      totalCommittedPaise,
      actualPaidPaise,
      outstandingPaise,
      remainingBudgetPaise,
      overBudget: (event.budgetPaise || 0) > 0 && remainingBudgetPaise < 0,
    },
  };
};

export const getEventDetail = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate(
      "assignedManagerId",
      "name email phone"
    );
    if (!event) return res.status(404).json({ message: "Event not found" });

    if (!canAccessEvent(event, req.user._id, req.user.role)) {
      return res.status(403).json({ message: "Forbidden: You do not have access to this event" });
    }

    const [bookings, workerBookings] = await Promise.all([
      Booking.find({ eventId: event._id })
        .populate("vendorId", "businessName city locality mobile vendorType")
        .populate("serviceId", "title pricingModel")
        .populate("packageId", "name")
        .sort({ createdAt: -1 }),
      WorkerBooking.find({ eventId: event._id })
        .populate("workerId", "displayName categoryLabel city locality photo")
        .sort({ dateKey: 1 }),
    ]);

    const { readiness, budgetSummary } = computeReadinessAndBudget(event, bookings, workerBookings);

    res.json({
      success: true,
      data: { event, bookings, workerBookings, readiness, budgetSummary },
    });
  } catch (err) {
    next(err);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    if (!canEditEvent(event, req.user._id, req.user.role)) {
      return res.status(403).json({ message: "Forbidden: Edit permission required" });
    }

    const allowed = [
      "name",
      "eventCategory",
      "eventDate",
      "startTime",
      "endTime",
      "city",
      "venueAddress",
      "guestCount",
      "budgetPaise",
      "contingencyReservePaise",
      "budgetAllocations",
      "contingencyPlans",
      "seatingZones",
      "description",
      "status",
      "checklist",
      "timeline",
      "notes",
      "issues",
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) event[key] = req.body[key];
    }

    await event.save();
    res.json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
};

export const inviteFamilyMember = async (req, res, next) => {
  try {
    const { email, name = "", role = "CoPlanner" } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    if (String(event.customerId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Only the event owner can invite family members" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = event.members.find((m) => m.email === normalizedEmail);
    if (existing) {
      return res.status(409).json({ message: "Member already invited" });
    }

    const invitedUser = await User.findOne({ email: normalizedEmail });
    const inviteToken = Math.random().toString(36).substring(2, 12);

    event.members.push({
      userId: invitedUser ? invitedUser._id : null,
      email: normalizedEmail,
      name: name || invitedUser?.name || normalizedEmail,
      role: ["Owner", "CoPlanner", "Viewer"].includes(role) ? role : "Viewer",
      inviteToken,
      status: invitedUser ? "Accepted" : "Invited",
    });

    await event.save();

    if (invitedUser) {
      await createNotification({
        userId: invitedUser._id,
        type: "event_invite",
        title: `Invited to "${event.name}"`,
        titleHi: `"${event.name}" में आमंत्रित किया गया`,
        message: `${req.user.name} added you as ${role} for ${event.name}.`,
        link: "/dashboard",
      });
    }

    res.json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
};

export const toggleSavedVendor = async (req, res, next) => {
  try {
    const { vendorId } = req.params;
    const user = await User.findById(req.user._id);
    const exists = user.savedVendors.some((id) => String(id) === String(vendorId));
    if (exists) {
      user.savedVendors = user.savedVendors.filter((id) => String(id) !== String(vendorId));
    } else {
      user.savedVendors.push(vendorId);
    }
    await user.save();
    res.json({ success: true, saved: !exists, savedVendors: user.savedVendors });
  } catch (err) {
    next(err);
  }
};

export const getSavedVendors = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "savedVendors",
      select: "-documents -bankDetails",
    });
    res.json({ success: true, data: user?.savedVendors || [] });
  } catch (err) {
    next(err);
  }
};

export const addEventFunction = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (!canEditEvent(event, req.user._id, req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const { name, functionType, date, startTime, endTime, venueAddress, guestCount, budgetPaise } = req.body;
    event.functions.push({
      name,
      functionType: functionType || "Ceremony",
      date: new Date(date),
      startTime: startTime || "10:00",
      endTime: endTime || "22:00",
      venueAddress: venueAddress || event.venueAddress,
      guestCount: Number(guestCount) || event.guestCount,
      budgetPaise: Math.round(Number(budgetPaise) || 0),
    });
    await event.save();
    res.status(201).json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
};

export const addPersonalExpense = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (!canEditEvent(event, req.user._id, req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const { title, category = "Miscellaneous", amountPaise, paidPaise = 0, notes = "" } = req.body;
    const amt = Math.round(Number(amountPaise));
    const isOwner = String(event.customerId) === String(req.user._id);
    const threshold = event.expenseApprovalThresholdPaise || 500000;
    const approvalStatus = !isOwner && amt > threshold ? "PendingOwnerApproval" : "Approved";

    event.personalExpenses.push({
      title,
      category,
      amountPaise: amt,
      paidPaise: Math.round(Number(paidPaise)),
      notes,
      approvalStatus,
      addedByName: req.user.name,
    });
    await event.save();
    res.status(201).json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
};

export const approvePersonalExpense = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (String(event.customerId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Only the event owner can approve expenses above threshold" });
    }
    const exp = event.personalExpenses.id(req.params.expenseId);
    if (!exp) return res.status(404).json({ message: "Expense not found" });
    exp.approvalStatus = "Approved";
    await event.save();
    res.json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
};

export const analyzeEventChange = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (!canAccessEvent(event, req.user._id, req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const { newGuestCount, newDate, newBudgetPaise } = req.body;
    const bookings = await Booking.find({ eventId: event._id, status: { $ne: "Cancelled" } }).populate(
      "vendorId",
      "businessName vendorType"
    );

    const impacts = [];
    if (newGuestCount && Number(newGuestCount) !== event.guestCount) {
      const diff = Number(newGuestCount) - event.guestCount;
      impacts.push(
        `Guest count change (${event.guestCount} → ${newGuestCount}): Catering, chairs/seating, and serving staff need ${diff > 0 ? "increase" : "adjustment"}.`
      );
      bookings.forEach((b) => {
        if (["Catering Business", "Marriage Garden", "Tent House"].includes(b.vendorId?.vendorType)) {
          impacts.push(`Affected booking: ${b.vendorId.businessName} (${b.bookingCode}) — request revised quotation.`);
        }
      });
    }
    if (newDate && new Date(newDate).toISOString().slice(0, 10) !== new Date(event.eventDate).toISOString().slice(0, 10)) {
      impacts.push(`Date change to ${newDate}: Availability must be re-validated for ${bookings.length} active booking(s).`);
    }
    if (newBudgetPaise !== undefined) {
      impacts.push(`Budget target will update to ₹${Math.round(Number(newBudgetPaise) / 100).toLocaleString("en-IN")}.`);
    }

    res.json({ success: true, data: { impacts, affectedBookingsCount: bookings.length } });
  } catch (err) {
    next(err);
  }
};

export const addGiftRegistryItem = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (!canEditEvent(event, req.user._id, req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const { title, category = "Home", quantity = 1 } = req.body;
    event.giftRegistry.push({ title, category, quantity: Number(quantity) || 1 });
    await event.save();
    res.status(201).json({ success: true, data: event.giftRegistry });
  } catch (err) {
    next(err);
  }
};

export const reserveGiftPublic = async (req, res, next) => {
  try {
    const { giftId, guestName } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    const gift = event.giftRegistry.id(giftId);
    if (!gift) return res.status(404).json({ message: "Gift item not found" });
    if (gift.status !== "Available") {
      return res.status(409).json({ message: "This gift has already been reserved" });
    }
    gift.status = "Reserved";
    gift.reservedByName = guestName || "A Well-Wisher";
    await event.save();
    res.json({ success: true, data: gift });
  } catch (err) {
    next(err);
  }
};

export const addEventGuest = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (!canEditEvent(event, req.user._id, req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const { name, phone = "", group = "Family", dietaryPreference = "Veg", plusOnes = 0 } = req.body;
    const qrToken = `QR-${event._id.toString().slice(-6)}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    event.guests.push({
      name,
      phone,
      group,
      dietaryPreference,
      plusOnes: Number(plusOnes) || 0,
      qrToken,
    });
    await event.save();
    res.status(201).json({ success: true, data: event.guests });
  } catch (err) {
    next(err);
  }
};

export const checkInGuestQR = async (req, res, next) => {
  try {
    const { qrToken, guestId } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (!canEditEvent(event, req.user._id, req.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const guest = event.guests.find(
      (g) => (qrToken && g.qrToken === qrToken) || (guestId && String(g._id) === String(guestId))
    );
    if (!guest) return res.status(404).json({ message: "Guest / QR code not found" });
    if (guest.checkedInAt) {
      return res.status(409).json({
        message: `${guest.name} already checked in at ${new Date(guest.checkedInAt).toLocaleTimeString()}`,
      });
    }
    guest.checkedInAt = new Date();
    guest.rsvpStatus = "Confirmed";
    await event.save();
    res.json({ success: true, data: guest });
  } catch (err) {
    next(err);
  }
};

export const getPublicEventInvite = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).select(
      "name eventCategory eventDate startTime endTime city venueAddress description functions giftRegistry micrositePrivacy"
    );
    if (!event || event.micrositePrivacy === "Disabled") {
      return res.status(404).json({ message: "Invitation not found or disabled" });
    }
    res.json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
};

export const submitPublicRSVP = async (req, res, next) => {
  try {
    const { name, phone = "", rsvpStatus = "Confirmed", plusOnes = 0, dietaryPreference = "Veg" } = req.body;
    if (!name) return res.status(400).json({ message: "Name is required" });
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const qrToken = `QR-${event._id.toString().slice(-6)}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    event.guests.push({ name, phone, rsvpStatus, plusOnes: Number(plusOnes) || 0, dietaryPreference, qrToken });
    await event.save();
    res.status(201).json({ success: true, data: { name, rsvpStatus, qrToken } });
  } catch (err) {
    next(err);
  }
};

export const getEventWeather = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).select("city eventDate");
    if (!event) return res.status(404).json({ message: "Event not found" });

    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(event.city)}&count=1`
    );
    const geo = await geoRes.json();
    const loc = geo?.results?.[0];
    if (!loc) {
      return res.json({ success: true, data: { available: false, message: "City coordinates unavailable" } });
    }

    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata`
    );
    const wx = await wxRes.json();
    res.json({
      success: true,
      data: {
        available: true,
        city: loc.name,
        provider: "Open-Meteo",
        updatedAt: new Date().toISOString(),
        daily: wx.daily || null,
      },
    });
  } catch {
    res.json({ success: true, data: { available: false, message: "Weather service temporarily unreachable" } });
  }
};
