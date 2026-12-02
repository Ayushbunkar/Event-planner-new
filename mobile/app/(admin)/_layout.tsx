import { Tabs } from "expo-router";
import { LayoutDashboard, ShieldCheck, Activity, User } from "lucide-react-native";
import { COLORS } from "../../../shared/designTokens";

export default function AdminTabLayout() {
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
        name="overview"
        options={{
          title: "Platform Overview",
          tabBarLabel: "Overview",
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="approvals"
        options={{
          title: "Approvals",
          tabBarLabel: "Approvals",
          tabBarIcon: ({ color, size }) => <ShieldCheck size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="operations"
        options={{
          title: "Live Operations",
          tabBarLabel: "Ops",
          tabBarIcon: ({ color, size }) => <Activity size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Admin Account",
          tabBarLabel: "Profile",
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
