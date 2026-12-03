<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { LAYOUT_LIMITS } from "../domain/layout.js";
import { type Point, type Rect, clampBox, rectsOverlap } from "../domain/layoutEditor.js";

const props = defineProps<{
  /** Name of the selected control, or null when nothing is selected. */
  name: string | null;
  scale: number;
  hidden: boolean;
  canHide: boolean;
  /** Side the toolbar docks to until the user drags it somewhere else. */
  placement: "top" | "bottom";
  /** The selected control's box; the toolbar never stays on top of it. */
  avoid: Rect | null;
}>();

const emit = defineEmits<{
  resize: [direction: 1 | -1];
  toggleHidden: [];
  resetControl: [];
  resetSkin: [];
  done: [];
}>();

/** "Reset all" asks once before it throws the skin's overrides away. */
const confirming = ref(false);
watch(
  () => props.name,
  () => (confirming.value = false),
);

/**
 * Docked by default; dragging the handle parks the toolbar anywhere on screen,
 * so it can be moved off whatever it covers (status, gear, power...).
 */
const bar = ref<HTMLElement | null>(null);
const parked = ref<Point | null>(null);
let grab: { pointerId: number; origin: Point; start: Point } | null = null;

const viewport = () => ({ width: window.innerWidth, height: window.innerHeight });
const parkedStyle = computed(() =>
  parked.value ? { left: `${parked.value.x}px`, top: `${parked.value.y}px`, bottom: "auto", translate: "none" } : undefined,
);

function onGrab(event: PointerEvent): void {
  if (grab || !bar.value) return;
  const box = bar.value.getBoundingClientRect();
  grab = { pointerId: event.pointerId, origin: { x: event.clientX, y: event.clientY }, start: { x: box.left, y: box.top } };
  try {
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
  } catch {
    // Synthetic pointers cannot be captured.
  }
}

function onGrabMove(event: PointerEvent): void {
  if (!grab || event.pointerId !== grab.pointerId || !bar.value) return;
  const origin = { x: grab.start.x + event.clientX - grab.origin.x, y: grab.start.y + event.clientY - grab.origin.y };
  parked.value = clampBox(origin, bar.value.getBoundingClientRect(), viewport());
}

function onGrabEnd(event: PointerEvent): void {
  if (grab && event.pointerId === grab.pointerId) grab = null;
}

// A parked toolbar goes back to its dock rather than cover the selection, and
// stays on screen when its width changes with the selection.
watch(
  () => props.avoid,
  (avoid) => {
    if (!parked.value || !bar.value || grab) return;
    const box = bar.value.getBoundingClientRect();
    parked.value = avoid && rectsOverlap(box, avoid) ? null : clampBox(parked.value, box, viewport());
  },
  { flush: "post" },
);

function confirmReset(): void {
  confirming.value = false;
  emit("resetSkin");
}
</script>

<template>
  <div ref="bar" class="layout-toolbar" :class="placement" :style="parkedStyle" role="toolbar" aria-label="Layout editor">
    <span
      class="grip"
      title="Drag to move the toolbar"
      aria-hidden="true"
      @pointerdown.prevent="onGrab"
      @pointermove="onGrabMove"
      @pointerup="onGrabEnd"
      @pointercancel="onGrabEnd"
    />
    <template v-if="confirming">
      <span class="name">Reset this skin's layout?</span>
      <button type="button" class="danger" @click="confirmReset">Reset</button>
      <button type="button" @click="confirming = false">Cancel</button>
    </template>
    <template v-else>
      <span class="name">{{ name ?? "Tap a control" }}</span>
      <template v-if="name">
        <button type="button" aria-label="Smaller" :disabled="scale <= LAYOUT_LIMITS.scale.min" @click="emit('resize', -1)">−</button>
        <span class="scale">{{ Math.round(scale * 100) }}%</span>
        <button type="button" aria-label="Larger" :disabled="scale >= LAYOUT_LIMITS.scale.max" @click="emit('resize', 1)">+</button>
        <button type="button" :disabled="!canHide" @click="emit('toggleHidden')">{{ hidden ? "Show" : "Hide" }}</button>
        <button type="button" @click="emit('resetControl')">Reset</button>
      </template>
      <button type="button" @click="confirming = true">Reset all</button>
      <button type="button" class="primary" @click="emit('done')">Done</button>
    </template>
  </div>
</template>

<style scoped>
.layout-toolbar {
  position: absolute;
  left: 50%;
  translate: -50% 0;
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: calc(100% - 16px);
  padding: 6px 8px;
  border-radius: 12px;
  background: rgb(16 19 27 / 94%);
  border: 1px solid #2f3648;
  box-shadow: 0 4px 14px rgb(0 0 0 / 50%);
  color: #e8ecf4;
  font: 600 13px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  white-space: nowrap;
  touch-action: none;
}
.top {
  top: max(8px, env(safe-area-inset-top));
}
.bottom {
  bottom: max(8px, env(safe-area-inset-bottom));
}
/* Drag handle: two columns of dots. */
.grip {
  align-self: stretch;
  width: 22px;
  min-height: 34px;
  border-radius: 6px;
  background: radial-gradient(circle, #9aa3b8 0 1.5px, transparent 2px) center / 8px 8px;
  cursor: grab;
  touch-action: none;
}
.name {
  padding: 0 6px;
  color: #9aa3b8;
}
.scale {
  min-width: 38px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
button {
  min-width: 34px;
  height: 34px;
  padding: 0 10px;
  font: inherit;
  color: inherit;
  background: #1c2130;
  border: 1px solid #2f3648;
  border-radius: 8px;
}
button:disabled {
  opacity: 0.4;
}
.primary {
  background: #3fb8ff;
  color: #04121f;
  border: 0;
}
.danger {
  background: #c8323c;
  border-color: #c8323c;
}
</style>
