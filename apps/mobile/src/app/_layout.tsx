import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { DemoProvider } from "../demo/state";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <DemoProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </DemoProvider>
    </GestureHandlerRootView>
  );
}
