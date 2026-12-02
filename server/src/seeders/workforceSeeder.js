import dotenv from "dotenv";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/userModel.js";
import ServiceCategory from "../models/serviceCategoryModel.js";
import WorkerProfile from "../models/workerProfileModel.js";

dotenv.config();

const WORKFORCE_CATEGORIES = [
  {
    nameEn: "Bai / Maid & Cleaning Staff",
    nameHi: "बाई / सफाई वाली एवं क्लीनिंग स्टाफ",
    slug: "bai-maid-cleaning",
    kind: "worker",
    aliases: ["bai", "maid", "safai wali", "jhadu pocha", "bartan", "dishwashing", "house help", "cleaning", "बाई", "सफाई"],
    descriptionEn: "Hourly & shift-based bai, safai wali, bartan dhone wali, pre & post-event home cleaning.",
    descriptionHi: "घंटे या शिफ्ट के अनुसार बाई, सफाई वाली, बर्तन धोने और समारोह के बाद घर की सफाई।",
    icon: "Sparkles",
    sortOrder: 11,
  },
  {
    nameEn: "Cooking & Kitchen Staff",
    nameHi: "रसोइया एवं किचन हेल्पर",
    slug: "cooking-kitchen-staff",
    kind: "worker",
    aliases: ["cook", "bawarchi", "rasoiya", "kitchen helper", "halwai helper", "vegetable cutting", "रसोइया"],
    descriptionEn: "Home cooks, bawarchi, assistant halwai, vegetable cutting & live counter helpers.",
    descriptionHi: "घर का खाना बनाने वाले रसोइया, बावर्ची, सहायक हलवाई और किचन हेल्पर।",
    icon: "UtensilsCrossed",
    sortOrder: 12,
  },
  {
    nameEn: "Waiters & Serving Staff",
    nameHi: "वेटर एवं सर्विंग स्टाफ",
    slug: "waiters-serving-staff",
    kind: "worker",
    aliases: ["waiter", "waitress", "serving staff", "buffet staff", "water serving", "welcome staff", "वेटर"],
    descriptionEn: "Trained waiters, buffet servers, water serving & guest welcome staff for parties & weddings.",
    descriptionHi: "शादी और जन्मदिन के लिए अनुभवी वेटर, बफे स्टाफ और मेहमान स्वागत स्टाफ।",
    icon: "Users",
    sortOrder: 13,
  },
  {
    nameEn: "Event Helpers & Labour",
    nameHi: "इवेंट हेल्पर एवं लेबर",
    slug: "event-helpers-labour",
    kind: "worker",
    aliases: ["helper", "labour", "tent labour", "setup staff", "loading", "electrician", "generator operator", "हेल्पर"],
    descriptionEn: "Tent setup labour, furniture arrangement, loading/unloading, electrical & stage helpers.",
    descriptionHi: "टेंट लगाने, कुर्सी-टेबल सजाने, लोडिंग और लाइटिंग सहायता के लिए इवेंट हेल्पर।",
    icon: "Wrench",
    sortOrder: 14,
  },
  {
    nameEn: "Transport, Valet & Security",
    nameHi: "ड्राइवर, वैलेट पार्किंग एवं सुरक्षा",
    slug: "transport-security-support",
    kind: "worker",
    aliases: ["driver", "valet", "parking", "security", "bouncer", "runner", "गाड़ी पार्किंग"],
    descriptionEn: "Drivers, valet parking attendants, security guards & errand runners.",
    descriptionHi: "ड्राइवर, वैलेट पार्किंग स्टाफ, सिक्योरिटी गार्ड और इवेंट रनर।",
    icon: "ShieldCheck",
    sortOrder: 15,
  },
  {
    nameEn: "Post-Event Cleanup Team",
    nameHi: "समारोह के बाद सफाई टीम",
    slug: "post-event-cleaning",
    kind: "worker",
    aliases: ["post event cleaning", "after party cleanup", "marriage garden cleaning", "waste collection", "सफाई टीम"],
    descriptionEn: "Complete home, lawn & utensil cleanup after weddings, pujas and house parties.",
    descriptionHi: "शादी, पूजा या पार्टी के बाद घर, गार्डन और बर्तनों की पूरी सफाई।",
    icon: "CheckCircle2",
    sortOrder: 16,
  },
];

const SAMPLE_WORKERS = [
  {
    email: "sunitabai@desievents.in",
    displayName: "Sunita Bai (Home & Event Help)",
    categorySlug: "bai-maid-cleaning",
    categoryLabel: "Bai / Maid & Cleaning Staff",
    categoryLabelHi: "बाई / सफाई वाली",
    skills: ["Jhadu Pocha", "Bartan Cleaning", "Kitchen Cleanup", "Post-Event Home Cleaning"],
    bio: "8+ years experience in home functions, Satyanarayan puja & birthday post-event cleaning in Vijay Nagar, Indore.",
    city: "Indore",
    locality: "Vijay Nagar",
    languages: ["Hindi"],
    experienceYears: 8,
    pricingModel: "per_hour",
    ratePaise: 15000, // ₹150/hour
    minDuration: 3,
    travelChargePaise: 5000, // ₹50
    maxTeamSize: 3,
    photo: "/images/event-support.jpg",
    ratingAvg: 4.8,
    completedJobsCount: 46,
  },
  {
    email: "rameshwaiter@desievents.in",
    displayName: "Ramesh & Team Waiters",
    categorySlug: "waiters-serving-staff",
    categoryLabel: "Waiters & Serving Staff",
    categoryLabelHi: "वेटर एवं सर्विंग स्टाफ",
    skills: ["Buffet Serving", "Table Service", "Water & Welcome Drinks", "Guest Assistance"],
    bio: "Uniformed polite waiters for birthdays, anniversaries & family weddings. Can bring up to 8 waiters.",
    city: "Indore",
    locality: "Palasia",
    languages: ["Hindi", "English"],
    experienceYears: 6,
    pricingModel: "per_day",
    ratePaise: 60000, // ₹600/day
    minDuration: 1,
    travelChargePaise: 10000,
    maxTeamSize: 8,
    photo: "/images/food-catering.jpg",
    ratingAvg: 4.7,
    completedJobsCount: 38,
  },
  {
    email: "mohanrasoiya@desievents.in",
    displayName: "Mohan Lal (Cook & Kitchen Helper)",
    categorySlug: "cooking-kitchen-staff",
    categoryLabel: "Cooking & Kitchen Staff",
    categoryLabelHi: "रसोइया एवं किचन हेल्पर",
    skills: ["Home Puja Bhojan", "Halwai Assistant", "Vegetable Cutting", "Tea & Snacks Counter"],
    bio: "Pure veg Satvik cook & kitchen helper for 20-150 guest home functions and katha.",
    city: "Indore",
    locality: "Rajwada",
    languages: ["Hindi"],
    experienceYears: 11,
    pricingModel: "per_day",
    ratePaise: 70000, // ₹700/day
    minDuration: 1,
    travelChargePaise: 5000,
    maxTeamSize: 4,
    photo: "/images/food-catering.jpg",
    ratingAvg: 4.9,
    completedJobsCount: 62,
  },
  {
    email: "kamlaclean@desievents.in",
    displayName: "Kamla Devi Cleaning Team",
    categorySlug: "post-event-cleaning",
    categoryLabel: "Post-Event Cleanup Team",
    categoryLabelHi: "समारोह के बाद सफाई टीम",
    skills: ["Post-Event Cleaning", "Utensil Washing", "Waste Collection", "Furniture Reset"],
    bio: "Fast post-function home & garden cleanup team. Ideal for after-party & next-morning wedding cleanup.",
    city: "Jaipur",
    locality: "Vaishali Nagar",
    languages: ["Hindi"],
    experienceYears: 5,
    pricingModel: "per_shift",
    ratePaise: 50000, // ₹500/shift
    minDuration: 1,
    travelChargePaise: 5000,
    maxTeamSize: 5,
    photo: "/images/griha-pravesh.jpg",
    ratingAvg: 4.6,
    completedJobsCount: 29,
  },
  {
    email: "rajulabour@desievents.in",
    displayName: "Raju Tent & Setup Helpers",
    categorySlug: "event-helpers-labour",
    categoryLabel: "Event Helpers & Labour",
    categoryLabelHi: "इवेंट हेल्पर एवं लेबर",
    skills: ["Tent Setup", "Chair & Table Arrangement", "Loading/Unloading", "Stage Helper"],
    bio: "Reliable event labour for furniture arrangement, decoration assistance and dismantling.",
    city: "Lucknow",
    locality: "Gomti Nagar",
    languages: ["Hindi"],
    experienceYears: 7,
    pricingModel: "per_day",
    ratePaise: 55000, // ₹550/day
    minDuration: 1,
    travelChargePaise: 8000,
    maxTeamSize: 6,
    photo: "/images/tent-decoration.jpg",
    ratingAvg: 4.5,
    completedJobsCount: 34,
  },
];

export const seedWorkforce = async () => {
  console.log("👷 Seeding Workforce Categories & Verified Workers...");

  for (const cat of WORKFORCE_CATEGORIES) {
    await ServiceCategory.findOneAndUpdate({ slug: cat.slug }, cat, {
      upsert: true,
      new: true,
    });
  }

  const passwordHash = await bcrypt.hash("DesiEvent@123", 10);

  for (const w of SAMPLE_WORKERS) {
    const userDoc = await User.findOneAndUpdate(
      { email: w.email },
      {
        name: w.displayName,
        email: w.email,
        phone: "9898989898",
        role: "IndividualWorker",
        city: w.city,
        password: passwordHash,
        photo: w.photo,
      },
      { upsert: true, new: true }
    );

    await WorkerProfile.findOneAndUpdate(
      { userId: userDoc._id },
      {
        ...w,
        userId: userDoc._id,
        isAvailableNow: true,
        verificationStatus: "Approved",
        privateInfo: { phone: "9898989898", upiId: `${w.email.split("@")[0]}@upi` },
      },
      { upsert: true, new: true }
    );
  }

  console.log("✅ Workforce seeded successfully!");
};

if (process.argv[1]?.includes("workforceSeeder.js")) {
  connectDB()
    .then(() => seedWorkforce())
    .then(() => mongoose.connection.close())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Workforce seeder failed:", err);
      process.exit(1);
    });
}
