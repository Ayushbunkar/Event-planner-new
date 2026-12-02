import React, { createContext, useContext, useState } from "react";

const translations = {
  en: {
    brandName: "UtsavSetu",
    brandTag: "Desi Event Marketplace",
    navHome: "Home",
    navExplore: "Explore Events",
    navServices: "Services",
    navWorkers: "Find Workers",
    navVendors: "Vendors",
    navPackages: "Packages",
    navVenues: "Venues",
    navAIPlanner: "AI Planner",
    navBecomeVendor: "Become a Vendor",
    navLogin: "Login / Signup",
    navDashboard: "Dashboard",
    heroHeading: "Har Khushi, Har Budget Mein.",
    heroSub:
      "From birthdays and anniversaries to weddings and traditional ceremonies, find everything you need to celebrate.",
    searchPlaceholder: "What are you planning? (e.g., Pandit, Birthday, Garden, Catering)",
    cityPlaceholder: "City (e.g., Indore, Jaipur, Lucknow)",
    searchBtn: "Search",
    explorePackages: "Budget-Friendly Packages",
    verifiedVendors: "Verified Local Vendors",
    eventCategories: "Event & Service Categories",
    howItWorks: "How UtsavSetu Works",
    startingFrom: "Starting from",
    verifiedBadge: "Verified",
    bookNow: "Request Quote / Book",
    loginRequired: "Please login to continue",
    advancePay: "Advance Payment",
    remainingPay: "Remaining Balance",
    status: {
      EnquirySubmitted: "Enquiry Submitted",
      QuotationPending: "Quotation Pending",
      QuotationSent: "Quotation Sent",
      AwaitingCustomerApproval: "Awaiting Approval",
      AwaitingPayment: "Awaiting Payment",
      Confirmed: "Confirmed",
      InProgress: "In Progress",
      Completed: "Completed",
      Cancelled: "Cancelled",
      RefundRequested: "Refund Requested",
      Refunded: "Refunded",
      Disputed: "Disputed",
    },
  },
  hi: {
    brandName: "उत्सवसेतु",
    brandTag: "देसी इवेंट मार्केटप्लेस",
    navHome: "होम",
    navExplore: "इवेंट्स देखें",
    navServices: "सेवाएं",
    navWorkers: "वर्कर खोजें",
    navVendors: "विक्रेता",
    navPackages: "पैकेज",
    navVenues: "मैरिज गार्डन",
    navAIPlanner: "AI प्लानर",
    navBecomeVendor: "विक्रेता बनें",
    navLogin: "लॉगिन / साइनअप",
    navDashboard: "डैशबोर्ड",
    heroHeading: "हर खुशी, हर बजट में।",
    heroSub:
      "जन्मदिन और सालगिरह से लेकर शादी, गृह प्रवेश और पारंपरिक पूजा तक, अपने हर समारोह की पूरी तैयारी एक ही जगह पाएं।",
    searchPlaceholder: "आप क्या प्लान कर रहे हैं? (जैसे: पंडित जी, जन्मदिन, गार्डन, कैटरिंग)",
    cityPlaceholder: "शहर (जैसे: इंदौर, जयपुर, लखनऊ)",
    searchBtn: "खोजें",
    explorePackages: "किफायती बजट पैकेज",
    verifiedVendors: "सत्यापित स्थानीय विक्रेता",
    eventCategories: "इवेंट और सेवा श्रेणियां",
    howItWorks: "उत्सवसेतु कैसे काम करता है",
    startingFrom: "शुरुआती कीमत",
    verifiedBadge: "सत्यापित",
    bookNow: "कोटेशन / बुकिंग करें",
    loginRequired: "आगे बढ़ने के लिए लॉगिन करें",
    advancePay: "अग्रिम भुगतान",
    remainingPay: "शेष राशि",
    status: {
      EnquirySubmitted: "पूछताछ जमा",
      QuotationPending: "कोटेशन लंबित",
      QuotationSent: "कोटेशन प्राप्त",
      AwaitingCustomerApproval: "स्वीकृति प्रतीक्षित",
      AwaitingPayment: "भुगतान प्रतीक्षित",
      Confirmed: "कन्फर्म",
      InProgress: "प्रगति पर",
      Completed: "पूर्ण",
      Cancelled: "रद्द",
      RefundRequested: "रिफंड अनुरोधित",
      Refunded: "रिफंड पूर्ण",
      Disputed: "विवादित",
    },
  },
};

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem("lang") || "en");

  const toggleLanguage = (nextLang) => {
    const target = nextLang || (lang === "en" ? "hi" : "en");
    setLang(target);
    localStorage.setItem("lang", target);
  };

  const t = translations[lang] || translations.en;

  return (
    <LanguageContext.Provider value={{ lang, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
