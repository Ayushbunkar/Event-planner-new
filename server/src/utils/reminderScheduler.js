import nodemailer from "nodemailer";
import Booking from "../models/bookingModel.js";
import Consultation from "../models/consultationModel.js";
import Event from "../models/eventModel.js";
import { createNotification } from "./notificationHelper.js";

const buildWhatsappUrl = (phone, message) => {
  const digits = String(phone || "").replace(/\D/g, "");
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  return formatted
    ? `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
};

const sendEmailIfConfigured = async ({ to, subject, text }) => {
  if (!to || !process.env.SMTP_USER || !process.env.SMTP_PASS) return false;
  try {
    const transporter = nodemailer.createTransport({
      service: process.env.SMTP_SERVICE || "gmail",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to,
      subject,
      text,
    });
    return true;
  } catch {
    return false;
  }
};

export const runAutomatedReminders = async () => {
  const now = new Date();
  const targetOffsets = [
    { days: 7, tag: "T-7" },
    { days: 1, tag: "T-1" },
  ];

  const summary = { bookingReminders: 0, consultationReminders: 0, rsvpReminders: 0, whatsappLinks: [] };

  for (const { days, tag } of targetOffsets) {
    const targetDate = new Date(now.getTime() + days * 86400000);
    const dateKey = targetDate.toISOString().slice(0, 10);

    // 1. Vendor booking arrival reminders
    const bookings = await Booking.find({
      dateKey,
      status: { $in: ["Confirmed", "InProgress"] },
    })
      .populate("customerId", "name email phone")
      .populate("vendorId", "businessName ownerId phone");

    for (const b of bookings) {
      const msg = `Reminder (${tag}): ${b.vendorId?.businessName || "Vendor"} arrival for ${b.bookingCode} on ${dateKey} at ${b.eventLocation}.`;
      await createNotification({
        userId: b.customerId?._id || b.customerId,
        type: "reminder",
        title: `${tag} Vendor Arrival Reminder (${b.bookingCode})`,
        message: msg,
        link: "/dashboard",
        dedupeKey: `rem_${tag}_bk_cust_${b._id}`,
      });
      if (b.vendorId?.ownerId) {
        await createNotification({
          userId: b.vendorId.ownerId,
          type: "reminder",
          title: `${tag} Service Schedule Reminder (${b.bookingCode})`,
          message: msg,
          link: "/vendor-dashboard",
          dedupeKey: `rem_${tag}_bk_vend_${b._id}`,
        });
      }
      await sendEmailIfConfigured({
        to: b.customerId?.email,
        subject: `UtsavSetu ${tag} Reminder: ${b.bookingCode}`,
        text: msg,
      });
      summary.whatsappLinks.push({
        type: "booking",
        code: b.bookingCode,
        tag,
        url: buildWhatsappUrl(b.customerId?.phone, msg),
      });
      summary.bookingReminders += 1;
    }

    // 2. Site Visit / Consultation reminders (T-1)
    if (days === 1) {
      const visits = await Consultation.find({ dateKey, status: "Scheduled" })
        .populate("customerId", "name email phone")
        .populate("vendorId", "businessName ownerId");

      for (const v of visits) {
        const msg = `Reminder (T-1): ${v.visitType} with ${v.vendorId?.businessName || "Vendor"} tomorrow (${dateKey}) at ${v.timeSlot}.`;
        await createNotification({
          userId: v.customerId?._id || v.customerId,
          type: "reminder",
          title: `Tomorrow: Site Visit / Consultation`,
          message: msg,
          link: "/dashboard",
          dedupeKey: `rem_T1_visit_${v._id}`,
        });
        summary.whatsappLinks.push({
          type: "consultation",
          tag: "T-1",
          url: buildWhatsappUrl(v.customerId?.phone, msg),
        });
        summary.consultationReminders += 1;
      }
    }

    // 3. Guest RSVP reminders
    const dayStart = new Date(`${dateKey}T00:00:00.000Z`);
    const dayEnd = new Date(`${dateKey}T23:59:59.999Z`);
    const events = await Event.find({
      eventDate: { $gte: dayStart, $lte: dayEnd },
    }).populate("ownerId", "name email phone");

    for (const ev of events) {
      const pendingRsvps = (ev.guests || []).filter((g) => g.rsvpStatus === "Pending").length;
      if (pendingRsvps > 0) {
        const msg = `Reminder (${tag}): Your event "${ev.name}" on ${dateKey} still has ${pendingRsvps} pending guest RSVP(s).`;
        await createNotification({
          userId: ev.ownerId?._id || ev.ownerId,
          type: "reminder",
          title: `${tag} Guest RSVP Follow-Up (${ev.name})`,
          message: msg,
          link: "/dashboard",
          dedupeKey: `rem_${tag}_rsvp_${ev._id}`,
        });
        summary.rsvpReminders += 1;
      }
    }
  }

  return summary;
};

export const startReminderScheduler = () => {
  // Run once 30s after startup, then every 6 hours
  setTimeout(() => {
    runAutomatedReminders().catch(() => {});
  }, 30_000);
  setInterval(() => {
    runAutomatedReminders().catch(() => {});
  }, 6 * 60 * 60 * 1000);
};
