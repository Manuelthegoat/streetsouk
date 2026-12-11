import { DarkTheme, ThemeProvider } from "expo-router/react-navigation";
import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { Anton_400Regular } from "@expo-google-fonts/anton";
import {
  ArchivoNarrow_400Regular,
  ArchivoNarrow_700Bold,
} from "@expo-google-fonts/archivo-narrow";
import { JetBrainsMono_700Bold } from "@expo-google-fonts/jetbrains-mono";
import { StatusBar } from "expo-status-bar";
import { Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import "react-native-reanimated";
import { AuthProvider } from "@/context/auth-context";
import { StreetSoukStore } from "@/context/street-souk-store";
import { CartProvider } from "@/context/cart-context";
import OnboardingGate from "@/components/onboarding-gate";
import { ProfileProvider } from "@/context/profile-context";
import { TicketOwnershipProvider } from "@/context/ticket-ownership-context";
import LiveFeedLocalNotifications from "@/components/live-feed-local-notifications";
import * as Notifications from "expo-notifications";
import { router, type Href } from "expo-router";
import { useEffect } from "react";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function useNotificationNavigation() {
  useEffect(() => {
    const openNotification = (response: Notifications.NotificationResponse) => {
      const url = response.notification.request.content.data?.url;
      if (typeof url === "string" && url.startsWith("/") && !url.startsWith("//")) {
        router.push(url as Href);
        Notifications.clearLastNotificationResponse();
      }
    };

    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) openNotification(response);
    });
    const subscription = Notifications.addNotificationResponseReceivedListener(openNotification);
    return () => subscription.remove();
  }, []);
}

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  useNotificationNavigation();
  const [fontsLoaded] = useFonts({
    Anton: Anton_400Regular,
    "Archivo Narrow": ArchivoNarrow_400Regular,
    "Archivo Narrow Bold": ArchivoNarrow_700Bold,
    "JetBrains Mono": JetBrainsMono_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <ThemeProvider value={DarkTheme}>
      <AuthProvider>
        <TicketOwnershipProvider>
          <ProfileProvider>
            <CartProvider>
              <StreetSoukStore>
              <LiveFeedLocalNotifications />
              <OnboardingGate />
              <SafeAreaView
                edges={Platform.OS === "android" ? ["top"] : []}
                style={{ flex: 1, backgroundColor: "#050505" }}
              >
              <Stack
                screenOptions={{
                  statusBarHidden: false,
                }}
              >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="map" options={{ headerShown: false }} />
                <Stack.Screen
                  name="schedule"
                  options={{ headerShown: false }}
                />
                <Stack.Screen name="vendors" options={{ headerShown: false }} />
                <Stack.Screen name="feed" options={{ headerShown: false }} />
                <Stack.Screen
                  name="modal"
                  options={{ presentation: "modal", title: "Modal" }}
                />
                <Stack.Screen
                  name="sign-in"
                  options={{ headerShown: false, presentation: "modal" }}
                />
                <Stack.Screen
                  name="settings"
                  options={{ headerShown: false }}
                />
                <Stack.Screen name="alerts" options={{ headerShown: false }} />
                <Stack.Screen name="my-souk" options={{ headerShown: false }} />
                <Stack.Screen name="my-tickets" options={{ headerShown: false }} />
                <Stack.Screen
                  name="feed/[id]"
                  options={{ headerShown: false }}
                />
                <Stack.Screen name="scan" options={{ headerShown: false }} />
                <Stack.Screen
                  name="vendor/[slug]"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="passport"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="passport-scan"
                  options={{ headerShown: false }}
                />
                <Stack.Screen name="tickets" options={{ headerShown: false }} />
                <Stack.Screen
                  name="sessions"
                  options={{ headerShown: false }}
                />
                <Stack.Screen name="ss-tv" options={{ headerShown: false }} />
                <Stack.Screen name="cart" options={{ headerShown: false }} />
                <Stack.Screen
                  name="events/[id]"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="news/[id]"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="product/[id]"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="event-vendor/[slug]"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="onboarding"
                  options={{ headerShown: false, gestureEnabled: false }}
                />
                <Stack.Screen
                  name="edit-profile"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="privacy-policy"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="delete-account"
                  options={{ headerShown: false }}
                />
                <Stack.Screen name="zappie-debug" options={{ headerShown: false }} />
                <Stack.Screen name="brand/[key]" options={{ headerShown: false }} />
              </Stack>
              </SafeAreaView>
              </StreetSoukStore>
            </CartProvider>
          </ProfileProvider>
        </TicketOwnershipProvider>
      </AuthProvider>
      <StatusBar hidden={false} />
    </ThemeProvider>
  );
}
