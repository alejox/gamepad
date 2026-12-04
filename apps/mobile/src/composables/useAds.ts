import { type Ref, onBeforeUnmount, watch } from "vue";
import * as ads from "../adapters/ads.js";
import { type AdPlacement, bannerInset, resolveAdConfig } from "../domain/ads.js";

/** Bottom space the Connect and Settings views keep clear for the banner. */
const INSET_VARIABLE = "--ad-banner-height";

function setInset(height: number): void {
  document.documentElement.style.setProperty(INSET_VARIABLE, `${bannerInset(height)}px`);
}

/**
 * Keeps the banner in step with the current screen. Called once from App.vue.
 *
 * The first time a banner is allowed: refresh consent, show the consent form
 * if one is required, initialise the SDK, then show the banner. A failed
 * start (for example no network) is retried the next time a banner screen
 * opens. Nothing here is awaited by the app, so ads never delay pairing.
 */
export function useAds(placement: Ref<AdPlacement>): void {
  if (!ads.adsSupported()) return;

  const config = resolveAdConfig(import.meta.env);
  let disposed = false;
  let listening = false;
  let ready = false;
  /** A native banner exists (shown or hidden). */
  let created = false;
  let visible = false;
  /** Serialises plugin calls so quick screen changes cannot interleave. */
  let queue: Promise<void> = Promise.resolve();

  const wanted = (): boolean => !disposed && placement.value === "banner";

  async function start(): Promise<boolean> {
    if (!listening) {
      if (config.testing) await ads.logBannerEvents();
      // Ignore late size events of a banner that should no longer be visible.
      listening = await ads.onBannerHeight((height) => setInset(wanted() ? height : 0));
    }
    let consent = await ads.requestConsent();
    if (!consent) return false;
    if (consent.formRequired) {
      // Never interrupt the pad with a form; ask on the next banner screen.
      if (!wanted()) return false;
      consent = { formRequired: false, canRequestAds: await ads.showConsentForm() };
    }
    return consent.canRequestAds && (await ads.initializeAds());
  }

  async function show(): Promise<void> {
    if (!ready) ready = await start();
    // The screen may have changed while consent or the SDK were pending.
    if (!ready || !wanted() || visible) return;
    visible = (created && (await ads.resumeBanner())) || (await ads.showBanner(config));
    created ||= visible;
    // The pad may have opened while the banner was being created.
    if (visible && !wanted()) await hide();
  }

  async function hide(): Promise<void> {
    setInset(0);
    if (!visible) return;
    visible = false;
    // A banner that cannot be hidden must not stay over the controls.
    if (!(await ads.hideBanner())) {
      await ads.removeBanner();
      created = false;
    }
  }

  function sync(): void {
    queue = queue.then(() => (wanted() ? show() : hide())).catch(() => {});
  }

  watch(
    placement,
    (next) => {
      // Free the space right away; the native hide follows in the queue.
      if (next === "none") setInset(0);
      sync();
    },
    { immediate: true },
  );

  onBeforeUnmount(() => {
    disposed = true;
    sync();
  });
}

export const adsSupported = ads.adsSupported;
/** Test builds show recent ad events in Settings. */
export const adLog = ads.adLog;
export const adsTesting = resolveAdConfig(import.meta.env).testing;
export const openPrivacyOptions = ads.openPrivacyOptions;
