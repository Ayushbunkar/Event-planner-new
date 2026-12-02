import { create } from "zustand";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { api, getStoredToken, setStoredToken } from "./api";
import type { UserProfile } from "../../shared/types";

interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  pushToken: string | null;
  restoreSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: { name: string; email: string; phone: string; password: string }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  registerPushNotifications: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  pushToken: null,

  restoreSession: async () => {
    try {
      const token = await getStoredToken();
      if (!token) {
        set({ user: null, isAuthenticated: false, isLoading: false });
        return;
      }
      const res = await api.get("/user/profile");
      set({ user: res.data.data, isAuthenticated: true, isLoading: false });
      get().registerPushNotifications();
    } catch {
      await setStoredToken(null);
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  login: async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    const userData: UserProfile = res.data.data;
    const token: string = res.data.token;
    await setStoredToken(token);
    set({ user: userData, isAuthenticated: true, isLoading: false });
    get().registerPushNotifications();
    return userData;
  },

  register: async (payload) => {
    const res = await api.post("/auth/register", payload);
    const userData: UserProfile = res.data.user;
    const token: string = res.data.token;
    await setStoredToken(token);
    set({ user: userData, isAuthenticated: true, isLoading: false });
    get().registerPushNotifications();
    return userData;
  },

  logout: async () => {
    const pushToken = get().pushToken;
    try {
      if (pushToken) {
        await api.delete("/api/platform/notifications/push-token", { data: { token: pushToken } });
      }
      await api.post("/auth/logout");
    } catch {
      // ignore network error on logout
    }
    await setStoredToken(null);
    set({ user: null, isAuthenticated: false, pushToken: null });
  },

  registerPushNotifications: async () => {
    if (Platform.OS === "web" || !Device.isDevice) return;
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== "granted") return;

      const tokenData = await Notifications.getExpoPushTokenAsync();
      const expoToken = tokenData.data;
      if (expoToken) {
        set({ pushToken: expoToken });
        await api.post("/api/platform/notifications/push-token", { token: expoToken });
      }
    } catch {
      // Ignore in Expo Go without projectId
    }
  },
}));
