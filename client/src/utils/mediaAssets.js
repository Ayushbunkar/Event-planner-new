import heroCover from "../assets/cover.jpg";
import dashboardBg from "../assets/dashboardbg.jpg";
import defaultProfile from "../assets/profile.jpg";

export const PROJECT_ASSETS = {
  heroCover,
  dashboardBg,
  defaultProfile,
};

export const CATEGORY_IMAGES = {
  "wedding-traditional": "/images/baraat-ghodi.webp",
  "tent-decoration": "/images/tent-decoration.webp",
  "religious-pandit": "/images/religious-pandit.webp",
  "food-catering": "/images/food-catering.webp",
  "birthday-anniversary": "/images/birthday-party.webp",
  "photography-entertainment": "/images/photography-dj.webp",
  "makeup-styling": "/images/makeup-mehendi.webp",
  "invitation-gifts": "/images/invitation-gifts.webp",
  "venues-accommodation": "/images/marriage-garden.webp",
  "additional-support": "/images/event-support.webp",
  "bai-maid-cleaning": "/images/bai-maid-cleaning.webp",
  "cooking-kitchen-staff": "/images/cooking-kitchen-staff.webp",
  "waiters-serving-staff": "/images/waiters-serving-staff.webp",
  "event-helpers-labour": "/images/event-helpers-labour.webp",
  "transport-security-support": "/images/transport-security-support.webp",
  "post-event-cleaning": "/images/post-event-cleaning.webp",
};

export const VENDOR_TYPE_IMAGES = {
  Pandit: "/images/religious-pandit.webp",
  "Catering Business": "/images/food-catering.webp",
  "Tent House": "/images/tent-decoration.webp",
  "Marriage Garden": "/images/marriage-garden.webp",
  "Photography Studio": "/images/photography-dj.webp",
  "Decoration Company": "/images/wedding-mandap.webp",
  "DJ and Entertainment Company": "/images/event-support.webp",
  "Event Management Company": "/images/wedding-mandap.webp",
  "Individual Service Provider": "/images/makeup-mehendi.webp",
  Other: "/images/griha-pravesh.webp",
};

export const PACKAGE_EVENT_IMAGES = {
  Birthdays: "/images/birthday-party.webp",
  Anniversaries: "/images/anniversary-setup.webp",
  "Griha Pravesh": "/images/griha-pravesh.webp",
  Weddings: "/images/wedding-mandap.webp",
  "Haldi & Mehendi": "/images/haldi-ceremony.webp",
};

export const getCategoryImage = (slug, dbImage) => {
  if (dbImage && !dbImage.includes("placehold.co")) return dbImage;
  return CATEGORY_IMAGES[slug] || "/images/wedding-mandap.webp";
};

export const getVendorImage = (vendor) => {
  if (vendor?.coverImage && !vendor.coverImage.includes("placehold.co")) {
    return vendor.coverImage;
  }
  return VENDOR_TYPE_IMAGES[vendor?.vendorType] || "/images/wedding-mandap.webp";
};

export const getPackageImage = (pkg) => {
  const first = pkg?.images?.[0];
  if (first && !first.includes("placehold.co")) return first;
  return PACKAGE_EVENT_IMAGES[pkg?.eventType] || "/images/wedding-mandap.webp";
};

export const getWorkerImage = (worker) => {
  if (worker?.photo && !worker.photo.includes("placehold.co") && !worker.photo.endsWith(".jpg")) {
    return worker.photo;
  }
  return CATEGORY_IMAGES[worker?.categorySlug] || "/images/event-support.webp";
};
