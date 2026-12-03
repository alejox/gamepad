import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";
import { type Persistence, memoryPersistence, setPersistence } from "../src/adapters/persistence.js";
import { setControlLayout } from "../src/domain/layout.js";
import { useSettingsStore } from "../src/stores/settings.js";

const KEY = "gamepad.settings";

describe("settings store layouts", () => {
  let storage: Persistence;

  beforeEach(() => {
    setActivePinia(createPinia());
    storage = memoryPersistence({ [KEY]: JSON.stringify({ skin: "retro8", haptics: false }) });
    setPersistence(storage);
  });

  it("persists a layout edit and restores it on the next load", async () => {
    const store = useSettingsStore();
    await store.load();
    expect(store.settings.layouts).toEqual({});

    store.settings.layouts = setControlLayout(store.settings.layouts, "retro8", "a", { dx: 0.1, hidden: true });
    await nextTick();

    setActivePinia(createPinia());
    const reloaded = useSettingsStore();
    await reloaded.load();
    expect(reloaded.settings).toMatchObject({ skin: "retro8", haptics: false, layouts: { retro8: { a: { dx: 0.1, hidden: true } } } });
  });
});
