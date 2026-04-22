import { Feather } from "@expo/vector-icons";
import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

export default function NotFoundScreen() {
  const colors = useColors();
  return (
    <>
      <Stack.Screen options={{ title: "Lost worldline" }} />
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 20, backgroundColor: colors.background, gap: 10 }}>
        <Feather name="alert-triangle" size={28} color={colors.primary} />
        <Text style={{ color: colors.foreground, fontFamily: "Inter_700Bold", fontSize: 18 }}>
          That route doesn't exist in this worldline.
        </Text>
        <Text style={{ color: colors.mutedForeground, textAlign: "center" }}>
          Routing failure handled gracefully. No 404 panic. Get back to the lab.
        </Text>
        <Link href="/" style={{ marginTop: 12 }}>
          <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>← Return home</Text>
        </Link>
      </View>
    </>
  );
}
