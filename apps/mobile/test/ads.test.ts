import { describe, expect, it } from "vitest";
import * as adapter from "../src/adapters/ads.js";
import {
  type ScreenState,
  TEST_BANNER_ID,
  adPlacement,
  bannerInset,
  currentScreen,
  resolveAdConfig,
} from "../src/domain/ads.js";

const idle: ScreenState = { showSettings: false, editingLayout: false, paired: false, reconnecting: false };

describe("currentScreen", () => {
  it("is the connect screen when nothing else is active", () => {
    expect(currentScreen(idle)).toBe("connect");
  });

  it("is the gamepad while paired or reconnecting", () => {
    expect(currentScreen({ ...idle, paired: true })).toBe("gamepad");
    expect(currentScreen({ ...idle, reconnecting: true })).toBe("gamepad");
  });

  it("is the editor while the layout is being edited, paired or not", () => {
    expect(currentScreen({ ...idle, editingLayout: true })).toBe("editor");
    expect(currentScreen({ ...idle, editingLayout: true, paired: true })).toBe("editor");
  });

  it("is settings whenever settings are open, as they cover every other screen", () => {
    expect(currentScreen({ ...idle, showSettings: true })).toBe("settings");
    expect(currentScreen({ ...idle, showSettings: true, paired: true })).toBe("settings");
    expect(currentScreen({ ...idle, showSettings: true, reconnecting: true })).toBe("settings");
  });
});

describe("adPlacement", () => {
  it("shows a banner on the connect and settings screens", () => {
    expect(adPlacement("connect")).toBe("banner");
    expect(adPlacement("settings")).toBe("banner");
  });

  it("never shows an ad where the controls are touched", () => {
    expect(adPlacement("gamepad")).toBe("none");
    expect(adPlacement("editor")).toBe("none");
  });

  it("shows no ad for a paired pad and brings the banner back in its settings", () => {
    expect(adPlacement(currentScreen({ ...idle, paired: true }))).toBe("none");
    expect(adPlacement(currentScreen({ ...idle, reconnecting: true }))).toBe("none");
    expect(adPlacement(currentScreen({ ...idle, paired: true, showSettings: true }))).toBe("banner");
  });
});

describe("resolveAdConfig", () => {
  it("falls back to Google's test banner and test ads when no id is configured", () => {
    expect(resolveAdConfig({})).toEqual({ bannerId: TEST_BANNER_ID, testing: true });
    expect(resolveAdConfig({ VITE_ADMOB_BANNER_ID: "  " })).toEqual({ bannerId: TEST_BANNER_ID, testing: true });
  });

  it("uses the configured banner with real ads in a production build", () => {
    expect(resolveAdConfig({ VITE_ADMOB_BANNER_ID: " ca-app-pub-1/2 ", DEV: false })).toEqual({
      bannerId: "ca-app-pub-1/2",
      testing: false,
    });
  });

  it("always requests test ads in development or when forced", () => {
    expect(resolveAdConfig({ VITE_ADMOB_BANNER_ID: "ca-app-pub-1/2", DEV: true }).testing).toBe(true);
    expect(resolveAdConfig({ VITE_ADMOB_BANNER_ID: "ca-app-pub-1/2", VITE_ADMOB_TEST_ADS: "true" }).testing).toBe(true);
    expect(resolveAdConfig({ VITE_ADMOB_BANNER_ID: "ca-app-pub-1/2", VITE_ADMOB_TEST_ADS: "false" }).testing).toBe(false);
  });

  it("treats Google's test banner id as test ads even when set explicitly", () => {
    expect(resolveAdConfig({ VITE_ADMOB_BANNER_ID: TEST_BANNER_ID }).testing).toBe(true);
  });
});

describe("bannerInset", () => {
  it("reserves the reported banner height in whole pixels", () => {
    expect(bannerInset(50)).toBe(50);
    expect(bannerInset(49.2)).toBe(50);
  });

  it("reserves nothing for a hidden banner or a bogus size", () => {
    expect(bannerInset(0)).toBe(0);
    expect(bannerInset(-8)).toBe(0);
    expect(bannerInset(Number.NaN)).toBe(0);
    expect(bannerInset(undefined)).toBe(0);
  });
});

describe("ads adapter off-device", () => {
  it("does nothing and never rejects outside the native app", async () => {
    expect(adapter.adsSupported()).toBe(false);
    expect(await adapter.requestConsent()).toBeNull();
    expect(await adapter.showConsentForm()).toBe(false);
    expect(await adapter.initializeAds()).toBe(false);
    expect(await adapter.onBannerHeight(() => {})).toBe(false);
    expect(await adapter.showBanner({ bannerId: TEST_BANNER_ID, testing: true })).toBe(false);
    expect(await adapter.hideBanner()).toBe(false);
    expect(await adapter.resumeBanner()).toBe(false);
    expect(await adapter.removeBanner()).toBe(false);
    expect(await adapter.openPrivacyOptions()).toBe(false);
  });
});
