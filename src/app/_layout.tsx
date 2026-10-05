import "../../global.css";
import React from "react";
import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GluestackUIProvider } from "../components/ui/gluestack-ui-provider";
import { SongbookProvider } from "../state";
export default function Layout() {
  return (
    <SafeAreaProvider>
      <GluestackUIProvider mode="dark">
        <SongbookProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: "#111216" },
            }}
          />
        </SongbookProvider>
      </GluestackUIProvider>
    </SafeAreaProvider>
  );
}
