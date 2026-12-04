import { Capacitor } from "@capacitor/core";
import { ref } from "vue";
import type { AdConfig } from "../domain/ads.js";

/**
 * Thin wrapper around the AdMob plugin. Ads are strictly best effort: every
 * call is a no-op on the web and swallows failures (no network, ad blocker,
 * no fill, plugin missing), so ads can never block pairing, input or rendering.
 */

type AdMobModule = typeof import("@capacitor-community/admob");

/** Ads only exist in the native app. */
export function adsSupported(): boolean {
  return Capacitor.isNativePlatform();
}

/** Recent ad events, newest last. Shown in Settings by test builds only. */
export const adLog = ref<string[]>([]);

export function logAd(entry: string): void {
  adLog.value = [...adLog.value, entry].slice(-14);
}

/** Runs one plugin call; resolves to `fallback` on the web or on any failure. */
async function attempt<T>(label: string, fallback: T, call: (admob: AdMobModule) => Promise<T>): Promise<T> {
  if (!adsSupported()) return fallback;
  try {
    const result = await call(await import("@capacitor-community/admob"));
    logAd(`${label}: ok`);
    return result;
  } catch (error) {
    console.debug(`[ads] ${label} failed`, error);
    logAd(`${label}: FAILED ${error instanceof Error ? error.message : String(error)}`);
    return fallback;
  }
}

export interface ConsentState {
  /** A consent form must be shown before ads may be requested. */
  formRequired: boolean;
  canRequestAds: boolean;
}

/** Refreshes the user's consent state (Google UMP). Null when it is unknown. */
export function requestConsent(): Promise<ConsentState | null> {
  return attempt("requestConsentInfo", null, async ({ AdMob, AdmobConsentStatus }) => {
    const info = await AdMob.requestConsentInfo();
    return {
      formRequired: info.isConsentFormAvailable === true && info.status === AdmobConsentStatus.REQUIRED,
      canRequestAds: info.canRequestAds,
    };
  });
}

/** Shows the consent form; resolves to whether ads may be requested afterwards. */
export function showConsentForm(): Promise<boolean> {
  return attempt("showConsentForm", false, async ({ AdMob }) => (await AdMob.showConsentForm()).canRequestAds);
}

/** Starts the Google Mobile Ads SDK. Call only once consent allows ads. */
export function initializeAds(): Promise<boolean> {
  return attempt("initialize", false, async ({ AdMob }) => {
    await AdMob.initialize();
    return true;
  });
}

/** Reports the displayed banner height (0 when hidden, removed or failed). */
export function onBannerHeight(listener: (height: number) => void): Promise<boolean> {
  return attempt("addListener", false, async ({ AdMob, BannerAdPluginEvents }) => {
    await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size) => listener(size.height));
    return true;
  });
}

/** Logs banner load results so a missing banner can be explained on screen. */
export function logBannerEvents(): Promise<boolean> {
  return attempt("logBannerEvents", false, async ({ AdMob, BannerAdPluginEvents }) => {
    await AdMob.addListener(BannerAdPluginEvents.Loaded, () => logAd("banner loaded"));
    await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, (error) =>
      logAd(`banner FAILED to load: ${error.code} ${error.message}`),
    );
    await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size) =>
      logAd(`banner size ${size.width}x${size.height}`),
    );
    return true;
  });
}

/** Creates the adaptive banner anchored to the bottom of the screen. */
export function showBanner(config: AdConfig): Promise<boolean> {
  return attempt("showBanner", false, async ({ AdMob, BannerAdPosition, BannerAdSize }) => {
    await AdMob.showBanner({
      adId: config.bannerId,
      isTesting: config.testing,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
    });
    return true;
  });
}

/** Hides the banner without destroying it. */
export function hideBanner(): Promise<boolean> {
  return attempt("hideBanner", false, async ({ AdMob }) => {
    await AdMob.hideBanner();
    return true;
  });
}

/** Shows a banner hidden by {@link hideBanner} again. */
export function resumeBanner(): Promise<boolean> {
  return attempt("resumeBanner", false, async ({ AdMob }) => {
    await AdMob.resumeBanner();
    return true;
  });
}

/** Destroys the banner. */
export function removeBanner(): Promise<boolean> {
  return attempt("removeBanner", false, async ({ AdMob }) => {
    await AdMob.removeBanner();
    return true;
  });
}

/** Reopens Google's privacy options form so the user can change their choice. */
export function openPrivacyOptions(): Promise<boolean> {
  return attempt("showPrivacyOptionsForm", false, async ({ AdMob }) => {
    await AdMob.showPrivacyOptionsForm();
    return true;
  });
}
