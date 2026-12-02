import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuthStore } from "@/services/authStore";
import { getRoleGroup } from "../../shared/constants";
import { COLORS } from "../../shared/designTokens";

export default function IndexRedirect() {
  const { user, isLoading, isAuthenticated } = useAuthStore();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.brand} />
      </View>
    );
  }

  if (!isAuthenticated || !user) {
    return <Redirect href="/(customer)/home" />;
  }

  const group = getRoleGroup(user.role);
  if (group === "worker") return <Redirect href="/(worker)/home" />;
  if (group === "vendor") return <Redirect href="/(vendor)/dashboard" />;
  if (group === "admin") return <Redirect href="/(admin)/overview" />;
  return <Redirect href="/(customer)/home" />;
}
