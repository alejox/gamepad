/** The four screens the app can be on. */
export type Screen = "connect" | "settings" | "gamepad" | "editor";

export type AdPlacement = "banner" | "none";

/** The app-shell flags that decide which screen is visible. */
export interface ScreenState {
  showSettings: boolean;
  editingLayout: boolean;
  paired: boolean;
  reconnecting: boolean;
}

/** Mirrors the view switch in App.vue: settings cover everything, then the pad. */
export function currentScreen(state: ScreenState): Screen {
  if (state.showSettings) return "settings";
  if (state.editingLayout) return "editor";
  // A reconnecting pad stays on screen, so it counts as the gamepad.
  if (state.paired || state.reconnecting) return "gamepad";
  return "connect";
}

/**
 * Where an ad may appear. Never next to the controls: accidental taps on an
 * ad while playing or dragging controls break AdMob policy.
 */
export function adPlacement(screen: Screen): AdPlacement {
  return screen === "connect" || screen === "settings" ? "banner" : "none";
}

/**
 * Google's published Android demo adaptive banner. It only ever serves test ads.
 * https://developers.google.com/admob/android/test-ads#demo_ad_units
 * (The matching sample app id lives in android/app/build.gradle.)
 */
export const TEST_BANNER_ID = "ca-app-pub-3940256099942544/9214589741";

/** The build-time variables that configure ads (see .env.example). */
export interface AdEnv {
  VITE_ADMOB_BANNER_ID?: string;
  VITE_ADMOB_TEST_ADS?: string;
  DEV?: boolean;
}

export interface AdConfig {
  bannerId: string;
  /** Request test ads; real ads must never be shown while developing. */
  testing: boolean;
}

export function resolveAdConfig(env: AdEnv): AdConfig {
  const bannerId = env.VITE_ADMOB_BANNER_ID?.trim() || TEST_BANNER_ID;
  const testing = bannerId === TEST_BANNER_ID || env.DEV === true || env.VITE_ADMOB_TEST_ADS?.trim() === "true";
  return { bannerId, testing };
}

/** Pixels to keep clear at the bottom for a banner of the reported height. */
export function bannerInset(height: number | undefined): number {
  return typeof height === "number" && Number.isFinite(height) && height > 0 ? Math.ceil(height) : 0;
}
