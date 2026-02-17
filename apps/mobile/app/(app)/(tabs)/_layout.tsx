import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs } from "expo-router";
import { useTheme } from "@react-navigation/native";
import { useStatus } from "../../../src/hooks/apiHooks";
import { useAuthStore } from "../../../src/stores/authStore";

export default function AppTabsLayout() {
  const { colors } = useTheme();
  const session = useAuthStore((state) => state.session);
  const { data } = useStatus(session?.accessToken ?? null);

  const isSubmitted = (data?.verification.status ?? "NOT_STARTED") !== "NOT_STARTED";

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.border,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => <FontAwesome name="home" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="onboarding"
        options={{
          title: "Onboarding",
          href: isSubmitted ? null : undefined,
          tabBarIcon: ({ color }) => <FontAwesome name="list-alt" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Settings",
          tabBarIcon: ({ color }) => <FontAwesome name="cog" size={20} color={color} />,
        }}
      />
    </Tabs>
  );
}
