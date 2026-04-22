import { Alert, Linking, NativeModules, PermissionsAndroid, Platform } from "react-native";

// AMADEUS native system-overlay bridge.
//
// In an Expo Go / web preview the system-level overlay over OTHER apps is not
// available — Android requires the SYSTEM_ALERT_WINDOW special permission and
// a foreground service registered by a custom dev client / EAS build.
//
// This module exposes a uniform API that:
//   - prompts the user to grant the special "Display over other apps" permission
//     via Settings (only this works on Android)
//   - delegates show/hide to a native module if one is linked into the build
//   - falls back gracefully (no-op + clear feedback) when running inside Expo Go
//
// To enable the real overlay:
//   1. eas build --profile development --platform android
//   2. Link a floating-bubble native module (e.g. react-native-floating-bubble
//      or a custom `AmadeusOverlayModule` that exports show/hide/requestPermission).
//   3. The permission entry is already declared in app.json under
//      android.permissions: SYSTEM_ALERT_WINDOW.

interface NativeOverlay {
  show: () => Promise<void>;
  hide: () => Promise<void>;
  requestPermission: () => Promise<boolean>;
  hasPermission: () => Promise<boolean>;
}

const native: NativeOverlay | undefined = (NativeModules as Record<string, NativeOverlay>)
  .AmadeusOverlay;

export const isNativeOverlaySupported = Platform.OS === "android" && !!native;

export async function ensureOverlayPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  if (native?.hasPermission) {
    const ok = await native.hasPermission();
    if (ok) return true;
    return native.requestPermission ? native.requestPermission() : false;
  }
  // No native module: send the user to the system settings page to grant it.
  try {
    await PermissionsAndroid.request(
      "android.permission.POST_NOTIFICATIONS" as never
    );
  } catch {
    // ignore
  }
  Alert.alert(
    "System overlay requires a dev build",
    "AMADEUS needs the 'Display over other apps' permission to float over your home screen. This requires a custom Android build (EAS). Tap Open Settings to grant the permission once you've installed it, or use the in-app overlay for now.",
    [
      { text: "Later", style: "cancel" },
      {
        text: "Open Settings",
        onPress: () => Linking.openSettings(),
      },
    ]
  );
  return false;
}

export async function showSystemOverlay(): Promise<boolean> {
  if (!isNativeOverlaySupported || !native) return false;
  const ok = await ensureOverlayPermission();
  if (!ok) return false;
  await native.show();
  return true;
}

export async function hideSystemOverlay(): Promise<void> {
  if (!isNativeOverlaySupported || !native) return;
  await native.hide();
}
