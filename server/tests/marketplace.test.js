import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { calculateBookingPricing } from "../src/utils/pricingHelper.js";
import { parseSearchQuery } from "../src/utils/searchParser.js";
import { computeReadinessAndBudget } from "../src/controllers/eventController.js";
import { requireRoles } from "../src/middlewares/authMiddleware.js";
import { lockVendorDateAtomically } from "../src/controllers/bookingController.js";
import VendorAvailability from "../src/models/vendorAvailabilityModel.js";
import EventCart from "../src/models/eventCartModel.js";
import RFQ from "../src/models/rfqModel.js";
import ChatMessage from "../src/models/chatMessageModel.js";

dotenv.config();

test("calculateBookingPricing computes exact integer paise totals, commission, and vendor payable", () => {
  const result = calculateBookingPricing({
    basePaise: 2000000, // ₹20,000
    extraPaise: 0,
    travelPaise: 0,
    discountPaise: 0,
    taxRateBps: 0,
    platformFeeRateBps: 200, // 2% = ₹400
    commissionRateBps: 1000, // 10% = ₹2,000
    advanceRateBps: 2500, // 25% of ₹20,400 = ₹5,100
  });

  assert.equal(result.totalPaise, 2040000);
  assert.equal(result.platformFeePaise, 40000);
  assert.equal(result.advancePaise, 510000);
  assert.equal(result.commissionPaise, 200000);
  assert.equal(result.vendorPayablePaise, 1800000);
  assert.equal(result.currency, "INR");
});

test("requireRoles blocks unauthorized roles with 403", () => {
  const middleware = requireRoles("Finance", "Admin");
  let capturedErr = null;
  middleware(
    { user: { role: "Customer" } },
    {},
    (err) => {
      capturedErr = err;
    }
  );
  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 403);

  let allowedErr = null;
  middleware(
    { user: { role: "Finance" } },
    {},
    (err) => {
      allowedErr = err;
    }
  );
  assert.equal(allowedErr, undefined);
});

test("lockVendorDateAtomically prevents double-booking on same vendor and dateKey", async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const vendorId = new mongoose.Types.ObjectId();
  const booking1 = new mongoose.Types.ObjectId();
  const booking2 = new mongoose.Types.ObjectId();
  const dateKey = "2027-02-14";

  try {
    const firstLock = await lockVendorDateAtomically({
      vendorId,
      dateKey,
      bookingId: booking1,
    });
    assert.equal(firstLock.ok, true);

    const secondLock = await lockVendorDateAtomically({
      vendorId,
      dateKey,
      bookingId: booking2,
    });
    assert.equal(secondLock.ok, false);
    assert.match(secondLock.reason, /already has a confirmed booking/i);
  } finally {
    await VendorAvailability.deleteMany({ vendorId });
    await mongoose.connection.close();
  }
});

test("parseSearchQuery extracts Hinglish workforce & budget intents accurately", () => {
  const q1 = parseSearchQuery("Kal Vijay Nagar mein 2 bai 5 ghante ke liye");
  assert.equal(q1.categorySlug, "bai-maid-cleaning");
  assert.equal(q1.targetKind, "worker");
  assert.equal(q1.locality, "vijay nagar");
  assert.equal(q1.workerCount, 2);
  assert.equal(q1.durationHours, 5);
  assert.ok(q1.dateKey);

  const q2 = parseSearchQuery("50 logon ke liye 3 waiter");
  assert.equal(q2.categorySlug, "waiters-serving-staff");
  assert.equal(q2.guestCount, 50);
  assert.equal(q2.workerCount, 3);

  const q3 = parseSearchQuery("₹10,000 ke andar birthday package");
  assert.equal(q3.categorySlug, "birthday-anniversary");
  assert.equal(q3.maxBudgetPaise, 1000000);
});

test("computeReadinessAndBudget accurately tracks personal expenses, overruns, and readiness", () => {
  const { readiness, budgetSummary } = computeReadinessAndBudget(
    {
      budgetPaise: 1000000, // ₹10,000
      personalExpenses: [{ amountPaise: 300000 }], // ₹3,000
      checklist: [{ title: "Venue", completed: true }],
      guests: [{ name: "Amit" }],
      timeline: [{ time: "10:00 AM", title: "Setup" }],
    },
    [{ status: "Confirmed", pricing: { totalPaise: 800000, paidPaise: 200000, remainingPaise: 600000 } }],
    []
  );

  assert.equal(budgetSummary.confirmedBookingsPaise, 800000);
  assert.equal(budgetSummary.personalExpensesPaise, 300000);
  assert.equal(budgetSummary.totalCommittedPaise, 1100000);
  assert.equal(budgetSummary.overBudget, true);
  assert.equal(readiness.scorePercent, 100);
});

test("EventCart and RFQ schemas support split-cart multi-vendor totals and reverse-bidding", () => {
  const cart = new EventCart({
    userId: new mongoose.Types.ObjectId(),
    items: [
      { itemType: "vendor_service", title: "Decor", quantity: 1, estimatedPricePaise: 1500000 },
      { itemType: "worker", title: "3 Waiters", quantity: 3, estimatedPricePaise: 80000 },
    ],
  });
  const combinedPaise = cart.items.reduce(
    (sum, item) => sum + (item.estimatedPricePaise || 0) * (item.quantity || 1),
    0
  );
  assert.equal(combinedPaise, 1740000);

  const rfq = new RFQ({
    customerId: new mongoose.Types.ObjectId(),
    title: "Wedding Photographer in Bhopal",
    categorySlug: "photography",
    city: "Bhopal",
    eventDate: new Date("2027-03-10"),
    maxBudgetPaise: 3500000,
    bids: [
      {
        vendorId: new mongoose.Types.ObjectId(),
        vendorName: "Narmada Studio",
        amountPaise: 3200000,
        inclusions: "2 days + drone",
      },
    ],
  });
  assert.equal(rfq.bids.length, 1);
  assert.equal(rfq.bids[0].status, "Submitted");

  const chat = new ChatMessage({
    threadType: "booking",
    threadId: "bk_123",
    senderId: new mongoose.Types.ObjectId(),
    senderName: "Aarav",
    senderRole: "Customer",
    message: "Please arrive by 9 AM",
  });
  assert.equal(chat.threadType, "booking");
  assert.equal(chat.message, "Please arrive by 9 AM");
});
