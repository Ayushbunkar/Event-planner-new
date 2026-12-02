import { Tabs } from "expo-router";
import { LayoutDashboard, ClipboardList, Briefcase, User } from "lucide-react-native";
import { COLORS } from "../../../shared/designTokens";

export default function VendorTabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.brand,
        tabBarInactiveTintColor: COLORS.inkSubtle,
        headerStyle: { backgroundColor: COLORS.surface },
        headerTitleStyle: { fontWeight: "700", color: COLORS.ink },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Vendor Dashboard",
          tabBarLabel: "Dashboard",
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "Enquiries & Bookings",
          tabBarLabel: "Bookings",
          tabBarIcon: ({ color, size }) => <ClipboardList size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: "My Services",
          tabBarLabel: "Services",
          tabBarIcon: ({ color, size }) => <Briefcase size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Business Profile",
          tabBarLabel: "Profile",
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
