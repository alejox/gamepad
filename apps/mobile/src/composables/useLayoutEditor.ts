import { type Ref, computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  type ControlId,
  canHide,
  isControlId,
  resetControlLayout,
  resetSkinLayout,
  resolveLayout,
  setControlLayout,
} from "../domain/layout.js";
import { type Rect, dragOffset, fitOffset, pickControl, scaleRect, stepScale } from "../domain/layoutEditor.js";
import { useSettingsStore } from "../stores/settings.js";

interface Drag {
  pointerId: number;
  id: ControlId;
  origin: { x: number; y: number };
  start: { dx: number; dy: number };
  center: { x: number; y: number };
}

/**
 * Layout editing over the live pad: `root` holds the `[data-control]`
 * elements. The editor only measures them and writes overrides to settings;
 * the pad re-renders from those, so what is edited is what is played.
 */
export function useLayoutEditor(root: Ref<HTMLElement | null>) {
  const store = useSettingsStore();
  const selected = ref<ControlId | null>(null);
  const rects = ref<Partial<Record<ControlId, Rect>>>({});
  const viewport = ref({ width: 0, height: 0 });
  let drag: Drag | null = null;

  const skin = computed(() => store.settings.skin);
  const layout = computed(() => resolveLayout(skin.value, store.settings.layouts));
  const selectedLayout = computed(() => (selected.value ? layout.value[selected.value] : null));
  const selectedRect = computed(() => (selected.value ? (rects.value[selected.value] ?? null) : null));
  const selectedCanHide = computed(() => selected.value !== null && canHide(selected.value));

  function measure(): void {
    viewport.value = { width: window.innerWidth, height: window.innerHeight };
    const next: Partial<Record<ControlId, Rect>> = {};
    for (const element of root.value?.querySelectorAll<HTMLElement>("[data-control]") ?? []) {
      const id = element.dataset.control;
      const box = element.getBoundingClientRect();
      // Controls a skin does not draw (display: none) have no box and cannot be edited.
      if (!isControlId(id) || box.width === 0 || box.height === 0) continue;
      next[id] = { left: box.left, top: box.top, width: box.width, height: box.height };
    }
    rects.value = next;
  }

  function patch(id: ControlId, change: Parameters<typeof setControlLayout>[3]): void {
    store.settings.layouts = setControlLayout(store.settings.layouts, skin.value, id, change);
  }

  function onDown(event: PointerEvent): void {
    if (drag) return;
    event.preventDefault();
    measure();
    const targets = Object.entries(rects.value).map(([id, rect]) => ({ id: id as ControlId, rect }));
    const point = { x: event.clientX, y: event.clientY };
    // Ghosts of hidden controls must not steal a tap from a visible control they overlap.
    const visible = targets.filter((target) => !layout.value[target.id].hidden);
    const id = pickControl(visible, point) ?? pickControl(targets, point);
    selected.value = id;
    const rect = id ? rects.value[id] : undefined;
    if (!id || !rect) return;
    try {
      (event.currentTarget as Element).setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointers cannot be captured; the drag still works inside the overlay.
    }
    const { dx, dy } = layout.value[id];
    drag = {
      pointerId: event.pointerId,
      id,
      origin: { x: event.clientX, y: event.clientY },
      start: { dx, dy },
      center: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    };
  }

  function onMove(event: PointerEvent): void {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const travel = { x: event.clientX - drag.origin.x, y: event.clientY - drag.origin.y };
    patch(drag.id, dragOffset(drag.start, travel, drag.center, viewport.value));
  }

  function onUp(event: PointerEvent): void {
    if (drag && event.pointerId === drag.pointerId) drag = null;
  }

  function resize(direction: 1 | -1): void {
    const id = selected.value;
    const current = selectedLayout.value;
    if (!id || !current) return;
    const scale = stepScale(current.scale, direction);
    measure();
    const rect = rects.value[id];
    // A control grown next to an edge would end up partly off screen: pull it back in.
    const offset = rect && scale > current.scale ? fitOffset(current, scaleRect(rect, scale / current.scale), viewport.value) : {};
    patch(id, { scale, ...offset });
  }

  function toggleHidden(): void {
    if (selected.value && selectedLayout.value && selectedCanHide.value) {
      patch(selected.value, { hidden: !selectedLayout.value.hidden });
    }
  }

  function resetControl(): void {
    if (selected.value) store.settings.layouts = resetControlLayout(store.settings.layouts, skin.value, selected.value);
  }

  function resetSkin(): void {
    store.settings.layouts = resetSkinLayout(store.settings.layouts, skin.value);
  }

  // Re-measure once the pad has re-rendered with the new overrides.
  watch(layout, () => void nextTick(measure));

  onMounted(() => {
    void nextTick(measure);
    window.addEventListener("resize", measure);
  });
  onBeforeUnmount(() => window.removeEventListener("resize", measure));

  return {
    selected,
    selectedLayout,
    selectedRect,
    selectedCanHide,
    viewport,
    onDown,
    onMove,
    onUp,
    resize,
    toggleHidden,
    resetControl,
    resetSkin,
  };
}
