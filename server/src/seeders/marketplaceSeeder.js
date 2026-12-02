import dotenv from "dotenv";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/userModel.js";
import ServiceCategory from "../models/serviceCategoryModel.js";
import Vendor from "../models/vendorModel.js";
import VendorService from "../models/vendorServiceModel.js";
import Package from "../models/packageModel.js";
import Coupon from "../models/couponModel.js";

dotenv.config();

const MAIN_CATEGORIES = [
  {
    nameEn: "Wedding & Traditional Services",
    nameHi: "विवाह एवं पारंपरिक सेवाएं",
    slug: "wedding-traditional",
    descriptionEn: "Ghodi, Baggi, Band Baaja, Varmala, Mandap and traditional baraat essentials.",
    descriptionHi: "घोड़ी, बग्गी, बैंड बाजा, वरमाला, मंडप और पारंपरिक बारात सेवाएं।",
    icon: "Crown",
    requiredVendorType: "Event Management Company",
    sortOrder: 1,
    bookingFieldsSchema: [
      { key: "ceremonyType", labelEn: "Ceremony Type", labelHi: "समारोह का प्रकार", type: "select", options: ["Baraat", "Varmala", "Mandap", "Full Wedding"], required: true },
      { key: "baraatDistanceKm", labelEn: "Baraat Distance (km)", labelHi: "बारात की दूरी (किमी)", type: "number", required: false },
    ],
  },
  {
    nameEn: "Tent & Decoration",
    nameHi: "टेंट और सजावट",
    slug: "tent-decoration",
    descriptionEn: "Tent house, shamiana, flower decoration, stage, lighting, tables & chairs.",
    descriptionHi: "टेंट हाउस, शामियाना, फूलों की सजावट, स्टेज, लाइटिंग और फर्नीचर।",
    icon: "Sparkles",
    requiredVendorType: "Tent House",
    sortOrder: 2,
    bookingFieldsSchema: [
      { key: "setupType", labelEn: "Setup Type", labelHi: "सजावट का प्रकार", type: "select", options: ["Home Function", "Lawn / Garden", "Banquet Hall", "Street / Pandal"], required: true },
      { key: "themeColor", labelEn: "Preferred Theme / Colors", labelHi: "पसंदीदा थीम / रंग", type: "text", required: false },
      { key: "generatorNeeded", labelEn: "Generator Backup Needed?", labelHi: "क्या जनरेटर बैकअप चाहिए?", type: "boolean", required: false },
    ],
  },
  {
    nameEn: "Religious Services & Pandit",
    nameHi: "धार्मिक सेवाएं एवं पंडित जी",
    slug: "religious-pandit",
    descriptionEn: "Pandit ji for Griha Pravesh, Satyanarayan Katha, Havan, Mundan, Vivah & Jagran.",
    descriptionHi: "गृह प्रवेश, सत्यनारायण कथा, हवन, मुंडन, विवाह और जागरण के लिए पंडित जी।",
    icon: "Flame",
    requiredVendorType: "Pandit",
    sortOrder: 3,
    bookingFieldsSchema: [
      { key: "pujaType", labelEn: "Puja Type", labelHi: "पूजा का प्रकार", type: "select", options: ["Griha Pravesh", "Satyanarayan Katha", "Havan", "Vivah Puja", "Mundan", "Namkaran", "Bhagwat Katha", "Mata Ki Chowki"], required: true },
      { key: "language", labelEn: "Preferred Language", labelHi: "पसंदीदा भाषा", type: "select", options: ["Hindi", "Sanskrit + Hindi", "English + Hindi", "Gujarati", "Marathi"], required: true },
      { key: "panditCount", labelEn: "Number of Pandits", labelHi: "पंडितों की संख्या", type: "number", required: true },
      { key: "samagriIncluded", labelEn: "Include Puja Samagri?", labelHi: "पूजा सामग्री शामिल करें?", type: "boolean", required: true },
    ],
  },
  {
    nameEn: "Food & Catering",
    nameHi: "खान-पान एवं कैटरिंग",
    slug: "food-catering",
    descriptionEn: "Halwai, per-plate catering, chaat & golgappa counters, sweets and serving staff.",
    descriptionHi: "हलवाई, प्रति प्लेट कैटरिंग, चाट-गोलगप्पा काउंटर, मिठाइयां और वेटर।",
    icon: "UtensilsCrossed",
    requiredVendorType: "Catering Business",
    sortOrder: 4,
    bookingFieldsSchema: [
      { key: "dietaryPreference", labelEn: "Menu Preference", labelHi: "भोजन का प्रकार", type: "select", options: ["Pure Veg", "Jain Veg", "Veg + Non-Veg"], required: true },
      { key: "mealType", labelEn: "Meal Type", labelHi: "भोजन समय", type: "select", options: ["Breakfast / Snacks", "Lunch", "Dinner", "Full Day"], required: true },
      { key: "servingStaffNeeded", labelEn: "Include Serving Staff & Crockery?", labelHi: "सर्विंग स्टाफ और क्रॉकरी शामिल?", type: "boolean", required: true },
    ],
  },
  {
    nameEn: "Birthday & Anniversary",
    nameHi: "जन्मदिन एवं सालगिरह",
    slug: "birthday-anniversary",
    descriptionEn: "Birthday cakes, balloon themes, magician, game organizer & surprise setups.",
    descriptionHi: "बर्थडे केक, बलून थीम, जादूगर, गेम ऑर्गनाइज़र और सरप्राइज डेकोरेशन।",
    icon: "Cake",
    requiredVendorType: "Decoration Company",
    sortOrder: 5,
    bookingFieldsSchema: [
      { key: "occasion", labelEn: "Occasion", labelHi: "अवसर", type: "select", options: ["Kids Birthday", "Adult Birthday", "Anniversary", "Baby Shower"], required: true },
      { key: "cakeWeightKg", labelEn: "Cake Weight (kg, if needed)", labelHi: "केक का वजन (किग्रा)", type: "number", required: false },
    ],
  },
  {
    nameEn: "Photography & Entertainment",
    nameHi: "फोटोग्राफी एवं मनोरंजन",
    slug: "photography-entertainment",
    descriptionEn: "Photographers, videographers, drone, 360 booth, DJ, sound system & anchor.",
    descriptionHi: "फोटोग्राफर, वीडियोग्राफर, ड्रोन, डीजे, साउंड सिस्टम और एंकर।",
    icon: "Camera",
    requiredVendorType: "Photography Studio",
    sortOrder: 6,
    bookingFieldsSchema: [
      { key: "coverageHours", labelEn: "Coverage Duration (Hours)", labelHi: "कवरेज समय (घंटे)", type: "number", required: true },
      { key: "droneRequired", labelEn: "Drone Coverage Needed?", labelHi: "क्या ड्रोन आवश्यक है?", type: "boolean", required: false },
    ],
  },
  {
    nameEn: "Makeup & Styling",
    nameHi: "मेकअप एवं स्टाइलिंग",
    slug: "makeup-styling",
    descriptionEn: "Bridal makeup, party makeup, mehendi artist, hairstylist & jewellery rental.",
    descriptionHi: "ब्राइडल मेकअप, पार्टी मेकअप, मेहंदी आर्टिस्ट, हेयरस्टाइल और ज्वेलरी रेंटल।",
    icon: "HeartHandshake",
    requiredVendorType: "Individual Service Provider",
    sortOrder: 7,
    bookingFieldsSchema: [
      { key: "peopleCount", labelEn: "Number of People", labelHi: "लोगों की संख्या", type: "number", required: true },
      { key: "homeService", labelEn: "At-Home Service Required?", labelHi: "घर पर सेवा चाहिए?", type: "boolean", required: true },
    ],
  },
  {
    nameEn: "Invitation & Gifts",
    nameHi: "निमंत्रण पत्र एवं उपहार",
    slug: "invitation-gifts",
    descriptionEn: "Wedding cards, digital WhatsApp invites, return gifts, hampers & banners.",
    descriptionHi: "शादी कार्ड, डिजिटल व्हाट्सएप निमंत्रण, रिटर्न गिफ्ट और बैनर।",
    icon: "Gift",
    requiredVendorType: "Other",
    sortOrder: 8,
    bookingFieldsSchema: [
      { key: "quantity", labelEn: "Quantity / Units", labelHi: "मात्रा / संख्या", type: "number", required: true },
    ],
  },
  {
    nameEn: "Venues & Accommodation",
    nameHi: "मैरिज गार्डन एवं हॉल",
    slug: "venues-accommodation",
    descriptionEn: "Marriage gardens, banquet halls, community halls, dharamshalas & guest rooms.",
    descriptionHi: "मैरिज गार्डन, बैंक्वेट हॉल, कम्युनिटी हॉल, धर्मशाला और गेस्ट रूम।",
    icon: "Building2",
    requiredVendorType: "Marriage Garden",
    sortOrder: 9,
    bookingFieldsSchema: [
      { key: "indoorOutdoor", labelEn: "Space Preference", labelHi: "स्थान का प्रकार", type: "select", options: ["Outdoor Garden", "Indoor AC Hall", "Both Indoor + Outdoor", "Community Hall / Dharamshala"], required: true },
      { key: "roomsRequired", labelEn: "Guest Rooms Needed", labelHi: "गेस्ट रूम की संख्या", type: "number", required: false },
      { key: "outsideCateringAllowed", labelEn: "Need Outside Catering Allowed?", labelHi: "बाहरी कैटरिंग की अनुमति चाहिए?", type: "boolean", required: false },
    ],
  },
  {
    nameEn: "Additional Event Support",
    nameHi: "अतिरिक्त इवेंट सहायता",
    slug: "additional-support",
    descriptionEn: "Valet parking, security, bouncers, cleaning staff, helpers & guest management.",
    descriptionHi: "वैलेट पार्किंग, सिक्योरिटी, सफाई कर्मचारी और इवेंट हेल्पर्स।",
    icon: "ShieldCheck",
    requiredVendorType: "Event Management Company",
    sortOrder: 10,
    bookingFieldsSchema: [
      { key: "staffCount", labelEn: "Number of Staff", labelHi: "स्टाफ की संख्या", type: "number", required: true },
    ],
  },
];

export const seedMarketplace = async () => {
  console.log("🌱 Seeding Desi Event Planner Marketplace...");

  // 1. Categories
  const categoryMap = {};
  for (const cat of MAIN_CATEGORIES) {
    const doc = await ServiceCategory.findOneAndUpdate(
      { slug: cat.slug },
      cat,
      { upsert: true, new: true }
    );
    categoryMap[cat.slug] = doc;
  }

  // 2. Role users (for dev/testing if not existing)
  const passwordHash = await bcrypt.hash("DesiEvent@123", 10);
  const roleAccounts = [
    { name: "Super Admin", email: "superadmin@desievents.in", phone: "9000000001", role: "SuperAdmin", city: "Indore" },
    { name: "Event Manager Priya", email: "manager@desievents.in", phone: "9000000002", role: "EventManager", city: "Indore" },
    { name: "Ops Lead Rahul", email: "ops@desievents.in", phone: "9000000003", role: "Operations", city: "Indore" },
    { name: "Finance Lead Neha", email: "finance@desievents.in", phone: "9000000004", role: "Finance", city: "Indore" },
  ];

  for (const acc of roleAccounts) {
    await User.findOneAndUpdate(
      { email: acc.email },
      {
        ...acc,
        password: passwordHash,
        photo: `https://placehold.co/200x200?text=${encodeURIComponent(acc.name.charAt(0))}`,
      },
      { upsert: true, new: true }
    );
  }

  // 3. Sample Vendors + Services across Tier 2/3 cities
  const sampleVendors = [
    {
      email: "sharmapandit@desievents.in",
      ownerName: "Acharya Ramesh Sharma",
      businessName: "Shri Ganesh Vedic Puja Kendra",
      slug: "shri-ganesh-vedic-puja-indore",
      vendorType: "Pandit",
      catSlug: "religious-pandit",
      city: "Indore",
      locality: "Vijay Nagar",
      pincode: "452010",
      experienceYears: 14,
      description: "Experienced Vedic Pandit for Griha Pravesh, Satyanarayan Katha, Vivah & Havan with transparent dakshina.",
      startingPricePaise: 210000, // ₹2,100
      ratingAvg: 4.9,
      reviewCount: 42,
      isFeatured: true,
      services: [
        {
          title: "Griha Pravesh & Vastu Shanti Puja",
          titleHi: "गृह प्रवेश एवं वास्तु शांति पूजा",
          pricingModel: "fixed",
          basePricePaise: 310000, // ₹3,100
          inclusions: ["2.5 hours Vedic Puja", "Muhurat consultation", "Puja Vidhi guidance"],
          exclusions: ["Havan samagri (optional ₹800)"],
          attributes: { languages: ["Hindi", "Sanskrit"], durationHours: 2.5, samagriOption: true },
        },
        {
          title: "Satyanarayan Katha & Prasad Vidhi",
          titleHi: "सत्यनारायण कथा एवं प्रसाद विधि",
          pricingModel: "fixed",
          basePricePaise: 210000, // ₹2,100
          inclusions: ["1.5 hours Katha", "Aarti & Sankalp"],
          exclusions: ["Fruits & Panchamrit"],
          attributes: { languages: ["Hindi", "Sanskrit"], durationHours: 1.5 },
        },
      ],
    },
    {
      email: "annapurnacaterers@desievents.in",
      ownerName: "Mahesh Gupta",
      businessName: "Annapurna Family Caterers & Halwai",
      slug: "annapurna-caterers-indore",
      vendorType: "Catering Business",
      catSlug: "food-catering",
      city: "Indore",
      locality: "Palasia",
      pincode: "452001",
      experienceYears: 18,
      description: "Pure Veg & Jain Halwai catering for home functions, birthdays and weddings. Honest per-plate pricing.",
      startingPricePaise: 25000, // ₹250/plate
      ratingAvg: 4.7,
      reviewCount: 68,
      isFeatured: true,
      services: [
        {
          title: "Shubh Pure Veg Thali Catering (Per Plate)",
          titleHi: "शुभ शुद्ध शाकाहारी थाली कैटरिंग (प्रति प्लेट)",
          pricingModel: "per_plate",
          basePricePaise: 28000, // ₹280/plate
          minBookingPaise: 1400000, // ₹14,000
          inclusions: ["2 Starters", "2 Sabzi, Dal Fry, Jeera Rice, Puri/Roti", "1 Sweet (Gulab Jamun)", "Raita & Salad"],
          exclusions: ["Live Chaat Counter (₹80/plate extra)"],
          attributes: { pureVeg: true, minGuests: 50, servingStaffIncluded: true },
        },
      ],
    },
    {
      email: "utsavtent@desievents.in",
      ownerName: "Vikram Singh",
      businessName: "Utsav Tent House & Balloon Decor",
      slug: "utsav-tent-house-jaipur",
      vendorType: "Tent House",
      catSlug: "tent-decoration",
      city: "Jaipur",
      locality: "Vaishali Nagar",
      pincode: "302021",
      experienceYears: 11,
      description: "Affordable home & lawn tent setups, marigold flower decor, birthday themes and LED lighting.",
      startingPricePaise: 350000, // ₹3,500
      ratingAvg: 4.6,
      reviewCount: 35,
      isFeatured: true,
      services: [
        {
          title: "Home Birthday & Anniversary Balloon Backdrop",
          titleHi: "होम बर्थडे और सालगिरह बलून सजावट",
          pricingModel: "fixed",
          basePricePaise: 350000, // ₹3,500
          inclusions: ["200 Metallic Balloons", "Happy Birthday Neon/Foil Banner", "Fairy Lights & Backdrop Ring"],
          exclusions: ["Cake table rental (₹500)"],
          attributes: { setupTimeMinutes: 90, indoorSuitable: true },
        },
        {
          title: "Haldi & Mehendi Marigold Tent Setup",
          titleHi: "हल्दी और मेहंदी गेंदा फूल सजावट",
          pricingModel: "fixed",
          basePricePaise: 1200000, // ₹12,000
          inclusions: ["Yellow-Orange Drapes", "Fresh Marigold Strings", "Gadda & Bolster Seating for 40"],
          exclusions: ["Sound system"],
          attributes: { guestCapacity: 60 },
        },
      ],
    },
    {
      email: "shagunvatika@desievents.in",
      ownerName: "Rajeshwar Patel",
      businessName: "Shagun Vatika Marriage Garden",
      slug: "shagun-vatika-indore",
      vendorType: "Marriage Garden",
      catSlug: "venues-accommodation",
      city: "Indore",
      locality: "AB Road",
      pincode: "452008",
      experienceYears: 15,
      description: "Spacious family-friendly marriage garden with AC banquet hall, parking for 80 cars and flexible catering.",
      startingPricePaise: 4500000, // ₹45,000
      ratingAvg: 4.8,
      reviewCount: 51,
      isFeatured: true,
      services: [
        {
          title: "Full Day Garden + AC Hall Booking (Up to 400 Guests)",
          titleHi: "फुल डे मैरिज गार्डन + एसी हॉल बुकिंग",
          pricingModel: "per_day",
          basePricePaise: 4500000, // ₹45,000
          inclusions: ["Lawn for 400 guests", "AC Banquet Hall", "4 Guest Rooms", "Parking for 80 vehicles"],
          exclusions: ["Decoration & Catering (Outside catering allowed)"],
          attributes: { capacity: 400, acAvailable: true, outsideCateringAllowed: true, parkingCapacity: 80 },
        },
      ],
    },
    {
      email: "klickstudio@desievents.in",
      ownerName: "Aman Verma",
      businessName: "Klick Memories Photography & DJ",
      slug: "klick-memories-lucknow",
      vendorType: "Photography Studio",
      catSlug: "photography-entertainment",
      city: "Lucknow",
      locality: "Gomti Nagar",
      pincode: "226010",
      experienceYears: 8,
      description: "Candid & traditional photography, 4K video and family DJ sound packages at middle-class friendly rates.",
      startingPricePaise: 600000, // ₹6,000
      ratingAvg: 4.7,
      reviewCount: 29,
      isFeatured: false,
      services: [
        {
          title: "Small Function Photography (4 Hours)",
          titleHi: "छोटे समारोह की फोटोग्राफी (4 घंटे)",
          pricingModel: "fixed",
          basePricePaise: 600000, // ₹6,000
          inclusions: ["1 Candid + Traditional Photographer", "150 Edited Soft Copies", "Online Gallery"],
          exclusions: ["Printed Album (₹3,000 optional)"],
          attributes: { hours: 4, deliveryDays: 5 },
        },
      ],
    },
  ];

  const createdServiceIds = {};

  for (const v of sampleVendors) {
    const ownerUser = await User.findOneAndUpdate(
      { email: v.email },
      {
        name: v.ownerName,
        email: v.email,
        phone: "9876543210",
        role: "Vendor",
        city: v.city,
        password: passwordHash,
        photo: `https://placehold.co/200x200?text=${encodeURIComponent(v.businessName.charAt(0))}`,
      },
      { upsert: true, new: true }
    );

    const catDoc = categoryMap[v.catSlug];
    const vendorDoc = await Vendor.findOneAndUpdate(
      { slug: v.slug },
      {
        ownerId: ownerUser._id,
        ownerName: v.ownerName,
        businessName: v.businessName,
        slug: v.slug,
        vendorType: v.vendorType,
        categories: catDoc ? [catDoc._id] : [],
        mobile: "9876543210",
        email: v.email,
        city: v.city,
        locality: v.locality,
        pincode: v.pincode,
        serviceAreas: [v.city, v.locality],
        experienceYears: v.experienceYears,
        description: v.description,
        startingPricePaise: v.startingPricePaise,
        ratingAvg: v.ratingAvg,
        reviewCount: v.reviewCount,
        isFeatured: v.isFeatured,
        verificationStatus: "Approved",
        verifiedAt: new Date(),
        coverImage: `https://placehold.co/800x500?text=${encodeURIComponent(v.businessName)}`,
        portfolioImages: [
          `https://placehold.co/600x400?text=${encodeURIComponent(v.businessName + " 1")}`,
          `https://placehold.co/600x400?text=${encodeURIComponent(v.businessName + " 2")}`,
        ],
      },
      { upsert: true, new: true }
    );

    ownerUser.vendorId = vendorDoc._id;
    await ownerUser.save();

    for (const s of v.services) {
      const sDoc = await VendorService.findOneAndUpdate(
        { vendorId: vendorDoc._id, title: s.title },
        {
          ...s,
          vendorId: vendorDoc._id,
          categoryId: catDoc._id,
          city: v.city,
          serviceLocations: [v.city, v.locality],
          media: {
            images: [`https://placehold.co/600x400?text=${encodeURIComponent(s.title.slice(0, 22))}`],
            videos: [],
          },
          isActive: true,
        },
        { upsert: true, new: true }
      );
      createdServiceIds[s.title] = sDoc._id;
    }
  }

  // 4. Platform-curated affordable packages
  const packages = [
    {
      type: "platform",
      eventType: "Birthdays",
      name: "Birthday Under ₹5,000",
      nameHi: "₹5,000 से कम में जन्मदिन पैकेज",
      description: "Complete home birthday setup with balloon backdrop, lights, 1kg theme cake and return gift pouches for 20 kids.",
      basePricePaise: 480000, // ₹4,800
      guestCapacity: 25,
      isFeatured: true,
      includedServices: [
        { categoryName: "Tent & Decoration", title: "Balloon Backdrop & Fairy Lights", pricePaise: 250000, removable: false },
        { categoryName: "Birthday & Anniversary", title: "1 Kg Custom Theme Cake", pricePaise: 120000, removable: true },
        { categoryName: "Invitation & Gifts", title: "20 Kids Return Gift Pouches", pricePaise: 110000, removable: true },
      ],
      excludedServices: ["Photographer", "Magician"],
      customizableOptions: [
        { label: "Add 2-Hour Photographer", labelHi: "2 घंटे फोटोग्राफर जोड़ें", pricePaise: 250000 },
        { label: "Add Magician Show (45 mins)", labelHi: "जादूगर शो जोड़ें", pricePaise: 200000 },
      ],
    },
    {
      type: "platform",
      eventType: "Anniversaries",
      name: "Anniversary Under ₹10,000",
      nameHi: "₹10,000 से कम में सालगिरह पैकेज",
      description: "Romantic home/terrace flower & candle setup, couple cake, 2-hour photography and dinner for 15 family members.",
      basePricePaise: 950000, // ₹9,500
      guestCapacity: 15,
      isFeatured: true,
      includedServices: [
        { categoryName: "Tent & Decoration", title: "Flower & Candlelight Backdrop", pricePaise: 350000, removable: false },
        { categoryName: "Photography & Entertainment", title: "2-Hour Couple & Family Shoot", pricePaise: 300000, removable: true },
        { categoryName: "Food & Catering", title: "Family Dinner Box (15 Plates)", pricePaise: 300000, removable: true },
      ],
      excludedServices: ["Live Singer"],
      customizableOptions: [
        { label: "Add Acoustic Guitarist", labelHi: "लाइव गिटारिस्ट जोड़ें", pricePaise: 350000 },
      ],
    },
    {
      type: "platform",
      eventType: "Griha Pravesh",
      name: "Griha Pravesh Complete Package",
      nameHi: "संपूर्ण गृह प्रवेश पैकेज",
      description: "Vedic Pandit ji with Samagri, marigold entrance toran decoration and Satvik Prasad/Bhojan for 30 guests.",
      basePricePaise: 1150000, // ₹11,500
      guestCapacity: 30,
      isFeatured: true,
      includedServices: [
        { categoryName: "Religious Services & Pandit", title: "Pandit Ji + Full Puja Samagri", pricePaise: 390000, removable: false },
        { categoryName: "Tent & Decoration", title: "Marigold Gate & Pooja Ghar Decor", pricePaise: 260000, removable: true },
        { categoryName: "Food & Catering", title: "Satvik Bhojan (30 Plates)", pricePaise: 500000, removable: true },
      ],
      excludedServices: ["Tent Chairs"],
      customizableOptions: [
        { label: "Add 30 Chairs & Carpet", labelHi: "30 कुर्सियां और कालीन जोड़ें", pricePaise: 150000 },
      ],
    },
    {
      type: "platform",
      eventType: "Weddings",
      name: "Wedding Basic Family Package",
      nameHi: "किफायती पारिवारिक विवाह पैकेज",
      description: "Designed for middle-class families (150 guests): Lawn/Hall venue, pure veg catering, mandap decor and photography.",
      basePricePaise: 14500000, // ₹1,45,000
      guestCapacity: 150,
      isFeatured: true,
      includedServices: [
        { categoryName: "Venues & Accommodation", title: "Community Lawn / Banquet Hall", pricePaise: 4500000, removable: false },
        { categoryName: "Food & Catering", title: "Pure Veg Catering (150 Plates)", pricePaise: 4500000, removable: false },
        { categoryName: "Tent & Decoration", title: "Mandap, Stage & Lighting Decor", pricePaise: 3500000, removable: true },
        { categoryName: "Photography & Entertainment", title: "Full Day Photo + Video", pricePaise: 2000000, removable: true },
      ],
      excludedServices: ["Ghodi / Baggi", "Bridal Makeup"],
      customizableOptions: [
        { label: "Add Ghodi + Band Baaja", labelHi: "घोड़ी + बैंड बाजा जोड़ें", pricePaise: 1500000 },
        { label: "Add DJ & Sound", labelHi: "डीजे और साउंड जोड़ें", pricePaise: 800000 },
      ],
    },
  ];

  for (const pkg of packages) {
    await Package.findOneAndUpdate(
      { name: pkg.name, type: "platform" },
      {
        ...pkg,
        images: [`https://placehold.co/800x500?text=${encodeURIComponent(pkg.name)}`],
      },
      { upsert: true, new: true }
    );
  }

  // 5. Sample Coupon
  await Coupon.findOneAndUpdate(
    { code: "SHUBH500" },
    {
      code: "SHUBH500",
      description: "Flat ₹500 off on bookings above ₹5,000",
      discountType: "flat",
      discountValue: 50000, // ₹500 in paise
      minOrderPaise: 500000,
      validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    { upsert: true, new: true }
  );

  console.log("✅ Marketplace seeded successfully!");
};

// Allow running directly via CLI
if (process.argv[1]?.includes("marketplaceSeeder.js")) {
  connectDB()
    .then(() => seedMarketplace())
    .then(() => mongoose.connection.close())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seeder failed:", err);
      process.exit(1);
    });
}
