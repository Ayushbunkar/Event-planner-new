import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import MobileBottomNav from "./components/MobileBottomNav";

import Home from "./components/Home";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";

const About = lazy(() => import("./components/About"));
const Stories = lazy(() => import("./components/Stories"));
const Services = lazy(() => import("./components/Services"));
const Gallery = lazy(() => import("./components/Gallery"));
const Contact = lazy(() => import("./components/Contact"));
const Booknow = lazy(() => import("./components/Booknow"));
const Register = lazy(() => import("./components/Register"));
const UserDashboard = lazy(() => import("./components/UserDashboard"));
const UserDashboardEdit = lazy(() => import("./components/UserDashboardEdit"));

const Marketplace = lazy(() => import("./pages/Marketplace"));
const FindWorkers = lazy(() => import("./pages/FindWorkers"));
const EventInvite = lazy(() => import("./pages/EventInvite"));
const RFQMarketplace = lazy(() => import("./pages/RFQMarketplace"));
const VendorDetail = lazy(() => import("./pages/VendorDetail"));
const AIPlanner = lazy(() => import("./pages/AIPlanner"));
const BecomeVendor = lazy(() => import("./pages/BecomeVendor"));
const CustomerDashboard = lazy(() => import("./pages/CustomerDashboard"));
const VendorDashboard = lazy(() => import("./pages/VendorDashboard"));
const WorkerDashboard = lazy(() => import("./pages/WorkerDashboard"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const ManagerDashboard = lazy(() => import("./pages/ManagerDashboard"));
const OperationsDashboard = lazy(() => import("./pages/OperationsDashboard"));
const FinanceDashboard = lazy(() => import("./pages/FinanceDashboard"));

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin" />
  </div>
);

const App = () => {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-center" reverseOrder={false} />
          <Navbar />

          <main className="w-full min-h-screen pb-16 md:pb-0">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public Marketplace & Preserved Routes */}
                <Route path="/" element={<Home />} />
                <Route path="/explore" element={<Marketplace defaultTab="vendors" />} />
                <Route path="/workers" element={<FindWorkers />} />
                <Route path="/invite/:eventId" element={<EventInvite />} />
                <Route path="/rfq" element={<RFQMarketplace />} />
                <Route path="/vendors" element={<Marketplace defaultTab="vendors" />} />
                <Route path="/vendors/:idOrSlug" element={<VendorDetail />} />
                <Route path="/packages" element={<Marketplace defaultTab="packages" />} />
                <Route path="/venues" element={<Marketplace defaultTab="vendors" />} />
                <Route path="/ai-planner" element={<AIPlanner />} />
                <Route path="/become-vendor" element={<BecomeVendor />} />

                {/* Existing Routes Preserved */}
                <Route path="/about" element={<About />} />
                <Route path="/stories" element={<Stories />} />
                <Route path="/services" element={<Services />} />
                <Route path="/gallery" element={<Gallery />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/booknow" element={<Booknow />} />
                <Route path="/register" element={<Register />} />
                <Route path="/userDashboard" element={<UserDashboard />} />
                <Route path="/userDashboardEdit" element={<UserDashboardEdit />} />

                {/* Interconnected Role Dashboards */}
                <Route path="/dashboard" element={<CustomerDashboard />} />
                <Route path="/vendor-dashboard" element={<VendorDashboard />} />
                <Route path="/worker-dashboard" element={<WorkerDashboard />} />
                <Route path="/adminpanel" element={<AdminPanel />} />
                <Route path="/manager-dashboard" element={<ManagerDashboard />} />
                <Route path="/operations-dashboard" element={<OperationsDashboard />} />
                <Route path="/finance-dashboard" element={<FinanceDashboard />} />

                <Route
                  path="*"
                  element={
                    <div className="p-10 text-center text-red-600 font-semibold text-lg">
                      404 - Page Not Found
                    </div>
                  }
                />
              </Routes>
            </Suspense>
          </main>
          <MobileBottomNav />
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
};

export default App;
