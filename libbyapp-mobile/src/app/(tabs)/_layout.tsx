import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { MiniReader } from "../../components/UI";
import { colors } from "../../theme";

export default function TabLayout() {
  return (
    <Tabs
      tabBar={({ state, descriptors, navigateToTab, insets }) => (
        <View style={{ backgroundColor: colors.panel }}>
          <MiniReader />
          <View style={{
            height: 54 + insets.bottom,
            paddingBottom: insets.bottom,
            flexDirection: "row",
            alignItems: "center",
            borderTopWidth: 1,
            borderTopColor: colors.line,
          }}>
            {state.routes.map((route, index) => {
              const focused = state.index === index;
              const options = descriptors[route.key].options;
              const labels: Record<string, string> = {
                index: "Home",
                search: "Search",
                discover: "Discover",
                library: "Library",
              };
              const icons: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
                index: ["home", "home-outline"],
                search: ["search", "search-outline"],
                discover: ["compass", "compass-outline"],
                library: ["library", "library-outline"],
              };
              const [active, inactive] = icons[route.name] ?? ["ellipse", "ellipse-outline"];
              const color = focused ? colors.accent : colors.subtle;
              return (
                <Pressable
                  key={route.key}
                  onPress={() => navigateToTab(route.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: focused }}
                  accessibilityLabel={options.tabBarAccessibilityLabel ?? labels[route.name]}
                  style={{ flex: 1, height: "100%", alignItems: "center", justifyContent: "center", gap: 3 }}
                >
                  <Ionicons name={focused ? active : inactive} size={20} color={color} />
                  <Text style={{ color, fontSize: 10, fontWeight: "600" }}>{labels[route.name] ?? route.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="search" options={{ title: "Search" }} />
      <Tabs.Screen name="discover" options={{ title: "Discover" }} />
      <Tabs.Screen name="library" options={{ title: "Library" }} />
    </Tabs>
  );
}
