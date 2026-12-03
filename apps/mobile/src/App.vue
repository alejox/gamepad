<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watchEffect } from "vue";
import { useAds } from "./composables/useAds.js";
import { adPlacement, currentScreen } from "./domain/ads.js";
import { useConnectionStore } from "./stores/connection.js";
import { useSettingsStore } from "./stores/settings.js";
import ConnectView from "./views/ConnectView.vue";
import GamepadView from "./views/GamepadView.vue";
import SettingsView from "./views/SettingsView.vue";

const connection = useConnectionStore();
const settingsStore = useSettingsStore();
const showSettings = ref(false);
/** Layout editing shows the pad even without a connection. */
const editingLayout = ref(false);
const showPad = computed(() => connection.status === "paired" || connection.reconnecting);

// Banner ads only on the Connect and Settings screens, never next to the controls.
useAds(
  computed(() =>
    adPlacement(
      currentScreen({
        showSettings: showSettings.value,
        editingLayout: editingLayout.value,
        paired: connection.status === "paired",
        reconnecting: connection.reconnecting,
      }),
    ),
  ),
);

watchEffect(() => {
  document.documentElement.dataset.skin = settingsStore.settings.skin;
});

// Release safety: never leave keys held when the app loses focus.
function releaseInput(): void {
  connection.releaseAll();
}
function onVisibility(): void {
  if (document.visibilityState === "hidden") releaseInput();
}

function openSettings(): void {
  // The pad unmounts while settings are open; release first.
  releaseInput();
  showSettings.value = true;
}

function editLayout(): void {
  releaseInput();
  showSettings.value = false;
  editingLayout.value = true;
}

/** The editor is opened from Settings, so it returns there. */
function finishLayout(): void {
  editingLayout.value = false;
  showSettings.value = true;
}

onMounted(() => {
  window.addEventListener("blur", releaseInput);
  window.addEventListener("pagehide", releaseInput);
  document.addEventListener("visibilitychange", onVisibility);
});
onBeforeUnmount(() => {
  window.removeEventListener("blur", releaseInput);
  window.removeEventListener("pagehide", releaseInput);
  document.removeEventListener("visibilitychange", onVisibility);
});
</script>

<template>
  <main class="app" @contextmenu.prevent>
    <SettingsView v-if="showSettings" @close="showSettings = false" @edit-layout="editLayout" />
    <GamepadView
      v-else-if="showPad || editingLayout"
      :glyphs="settingsStore.settings.skin === 'geo'"
      :editing="editingLayout"
      @settings="openSettings"
      @edit-done="finishLayout"
    />
    <ConnectView v-else @settings="openSettings" />
  </main>
</template>
