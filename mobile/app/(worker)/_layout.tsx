import { Tabs } from "expo-router";
import { Home, Briefcase, IndianRupee, User } from "lucide-react-native";
import { COLORS } from "../../../shared/designTokens";

export default function WorkerTabLayout() {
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
        name="home"
        options={{
          title: "Worker Home",
          tabBarLabel: "Home",
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: "My Jobs",
          tabBarLabel: "Jobs",
          tabBarIcon: ({ color, size }) => <Briefcase size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: "My Earnings",
          tabBarLabel: "Earnings",
          tabBarIcon: ({ color, size }) => <IndianRupee size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarLabel: "Profile",
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
