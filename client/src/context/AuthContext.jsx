import React, { createContext, useContext, useEffect, useState } from "react";
import api from "../config/Api";
import { toast } from "react-hot-toast";

const AuthContext = createContext();

export const getDashboardPathForRole = (role) => {
  switch (role) {
    case "Admin":
    case "SuperAdmin":
      return "/adminpanel";
    case "Vendor":
    case "VendorManager":
    case "VendorStaff":
      return "/vendor-dashboard";
    case "IndividualWorker":
      return "/worker-dashboard";
    case "EventManager":
      return "/manager-dashboard";
    case "Operations":
    case "FieldCoordinator":
    case "Support":
      return "/operations-dashboard";
    case "Finance":
      return "/finance-dashboard";
    default:
      return "/dashboard";
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLogin, setIsLogin] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const syncRoleFlags = (userData) => {
    setUser(userData);
    setIsLogin(Boolean(userData));
    setIsAdmin(["Admin", "SuperAdmin"].includes(userData?.role));
  };

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      const res = await api.get("/user/profile");
      syncRoleFlags(res.data.data);
    } catch {
      localStorage.removeItem("token");
      syncRoleFlags(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const login = (userData, token) => {
    if (token) localStorage.setItem("token", token);
    syncRoleFlags(userData);
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore
    }
    localStorage.removeItem("token");
    syncRoleFlags(null);
    toast.success("Logged out");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLogin,
        isAdmin,
        loading,
        login,
        logout,
        fetchProfile,
        dashboardPath: getDashboardPathForRole(user?.role),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
