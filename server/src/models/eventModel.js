import mongoose from "mongoose";

const eventMemberSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, default: "" },
    role: {
      type: String,
      enum: ["Owner", "CoPlanner", "Viewer"],
      default: "Viewer",
    },
    inviteToken: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Invited", "Accepted"],
      default: "Invited",
    },
  },
  { _id: true, timestamps: true }
);

const checklistItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    category: { type: String, default: "General" },
    dueDate: { type: Date, default: null },
    priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
    completed: { type: Boolean, default: false },
    notApplicable: { type: Boolean, default: false },
    assignedTo: { type: String, default: "" },
  },
  { _id: true }
);

const eventFunctionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    functionType: { type: String, default: "Ceremony" },
    date: { type: Date, required: true },
    startTime: { type: String, default: "10:00" },
    endTime: { type: String, default: "22:00" },
    venueAddress: { type: String, default: "" },
    guestCount: { type: Number, default: 50 },
    budgetPaise: { type: Number, default: 0 },
    status: { type: String, enum: ["Planning", "Confirmed", "Completed"], default: "Planning" },
  },
  { _id: true }
);

const timelineItemSchema = new mongoose.Schema(
  {
    time: { type: String, required: true },
    title: { type: String, required: true },
    vendorName: { type: String, default: "" },
    assignedTo: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Pending", "InProgress", "Completed", "Delayed"],
      default: "Pending",
    },
    notes: { type: String, default: "" },
  },
  { _id: true }
);

const eventSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    eventCategory: { type: String, required: true, index: true },
    eventDate: { type: Date, required: true },
    startTime: { type: String, default: "09:00" },
    endTime: { type: String, default: "22:00" },
    city: { type: String, required: true },
    venueAddress: { type: String, default: "" },
    guestCount: { type: Number, default: 50, min: 1 },
    budgetPaise: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "INR" },
    description: { type: String, default: "" },
    coverImage: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Planning", "Confirmed", "InProgress", "Completed", "Cancelled"],
      default: "Planning",
      index: true,
    },
    assignedManagerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    members: { type: [eventMemberSchema], default: [] },
    checklist: { type: [checklistItemSchema], default: [] },
    timeline: { type: [timelineItemSchema], default: [] },
    functions: { type: [eventFunctionSchema], default: [] },
    budgetAllocations: {
      type: [
        {
          category: { type: String, required: true },
          allocatedPaise: { type: Number, default: 0, min: 0 },
        },
      ],
      default: [],
    },
    personalExpenses: {
      type: [
        {
          title: { type: String, required: true },
          category: { type: String, default: "Miscellaneous" },
          amountPaise: { type: Number, required: true, min: 0 },
          paidPaise: { type: Number, default: 0, min: 0 },
          date: { type: Date, default: Date.now },
          notes: { type: String, default: "" },
          approvalStatus: {
            type: String,
            enum: ["Approved", "PendingOwnerApproval"],
            default: "Approved",
          },
          addedByName: { type: String, default: "" },
        },
      ],
      default: [],
    },
    expenseApprovalThresholdPaise: { type: Number, default: 500000 }, // ₹5,000 default
    micrositePrivacy: {
      type: String,
      enum: ["Public", "Unlisted", "Disabled"],
      default: "Public",
    },
    giftRegistry: {
      type: [
        {
          title: { type: String, required: true },
          category: { type: String, default: "Home" },
          quantity: { type: Number, default: 1 },
          reservedByName: { type: String, default: "" },
          status: { type: String, enum: ["Available", "Reserved", "Received"], default: "Available" },
        },
      ],
      default: [],
    },
    contingencyReservePaise: { type: Number, default: 0 },
    contingencyPlans: {
      type: [
        {
          title: { type: String, required: true },
          triggerCondition: { type: String, default: "" },
          backupArrangement: { type: String, default: "" },
          status: { type: String, enum: ["Planned", "Activated"], default: "Planned" },
        },
      ],
      default: [],
    },
    seatingZones: {
      type: [
        {
          zoneName: { type: String, required: true },
          tableName: { type: String, default: "" },
          capacity: { type: Number, default: 8 },
          assignedGuestNames: { type: [String], default: [] },
        },
      ],
      default: [],
    },
    guests: {
      type: [
        {
          name: { type: String, required: true },
          phone: { type: String, default: "" },
          group: { type: String, default: "Family" },
          dietaryPreference: { type: String, default: "Veg" },
          rsvpStatus: {
            type: String,
            enum: ["Pending", "Confirmed", "Declined"],
            default: "Pending",
          },
          plusOnes: { type: Number, default: 0 },
          qrToken: { type: String, default: "" },
          checkedInAt: { type: Date, default: null },
        },
      ],
      default: [],
    },
    notes: { type: String, default: "" },
    documents: {
      type: [{ title: String, url: String, uploadedAt: { type: Date, default: Date.now } }],
      default: [],
    },
    issues: {
      type: [
        {
          title: String,
          severity: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
          status: { type: String, enum: ["Open", "Resolved"], default: "Open" },
          reportedBy: String,
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

const Event = mongoose.model("Event", eventSchema);
export default Event;
