<script setup lang="ts">
import { ref, watch } from "vue";
import { LAYOUT_LIMITS } from "../domain/layout.js";

const props = defineProps<{
  /** Name of the selected control, or null when nothing is selected. */
  name: string | null;
  scale: number;
  hidden: boolean;
  canHide: boolean;
  placement: "top" | "bottom";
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

function confirmReset(): void {
  confirming.value = false;
  emit("resetSkin");
}
</script>

<template>
  <div class="layout-toolbar" :class="placement" role="toolbar" aria-label="Layout editor">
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
