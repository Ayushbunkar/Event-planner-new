import { Tabs } from "expo-router";
import { Home, Search, CalendarHeart, ClipboardList, User } from "lucide-react-native";
import { COLORS } from "../../../shared/designTokens";

export default function CustomerTabLayout() {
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
          title: "UtsavSetu",
          tabBarLabel: "Home",
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: "Search & Workers",
          tabBarLabel: "Explore",
          tabBarIcon: ({ color, size }) => <Search size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="events"
        options={{
          title: "My Events",
          tabBarLabel: "My Events",
          tabBarIcon: ({ color, size }) => <CalendarHeart size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "My Bookings",
          tabBarLabel: "Bookings",
          tabBarIcon: ({ color, size }) => <ClipboardList size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Account",
          tabBarLabel: "Profile",
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="vendor/[id]" options={{ href: null, title: "Vendor Details" }} />
      <Tabs.Screen name="event/[id]" options={{ href: null, title: "Event Workspace" }} />
    </Tabs>
  );
}
