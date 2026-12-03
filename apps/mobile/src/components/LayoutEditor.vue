<!--
  Edit mode for the pad. A full-screen hit layer sits above the controls, so
  the gamepad input composables never see a pointer while the layout is edited.
-->
<script setup lang="ts">
import { computed, toRef } from "vue";
import { useLayoutEditor } from "../composables/useLayoutEditor.js";
import { CONTROL_LABELS } from "../domain/layout.js";
import { toolbarPlacement } from "../domain/layoutEditor.js";
import LayoutToolbar from "./LayoutToolbar.vue";

const props = defineProps<{ root: HTMLElement | null }>();
const emit = defineEmits<{ done: [] }>();

const editor = useLayoutEditor(toRef(props, "root"));
const { selected, selectedLayout, selectedRect, selectedCanHide, viewport } = editor;

const name = computed(() => (selected.value ? CONTROL_LABELS[selected.value] : null));
const placement = computed(() => toolbarPlacement(selectedRect.value, viewport.value));
const outline = computed(() => {
  const rect = selectedRect.value;
  if (!rect) return null;
  return { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` };
});
</script>

<template>
  <div
    class="layout-editor"
    @pointerdown="editor.onDown"
    @pointermove="editor.onMove"
    @pointerup="editor.onUp"
    @pointercancel="editor.onUp"
  >
    <div v-if="outline" class="selection" :class="{ ghost: selectedLayout?.hidden }" :style="outline">
      <span class="selection-name">{{ name }}</span>
    </div>
    <LayoutToolbar
      :name="name"
      :scale="selectedLayout?.scale ?? 1"
      :hidden="selectedLayout?.hidden ?? false"
      :can-hide="selectedCanHide"
      :placement="placement"
      :avoid="selectedRect"
      @pointerdown.stop
      @resize="editor.resize"
      @toggle-hidden="editor.toggleHidden"
      @reset-control="editor.resetControl"
      @reset-skin="editor.resetSkin"
      @done="emit('done')"
    />
  </div>
</template>

<style scoped>
.layout-editor {
  position: fixed;
  inset: 0;
  z-index: 20;
  touch-action: none;
  cursor: grab;
  /* A faint grid tint tells edit mode apart from play. */
  background: repeating-linear-gradient(0deg, rgb(63 184 255 / 7%) 0 1px, transparent 1px 10vmin),
    repeating-linear-gradient(90deg, rgb(63 184 255 / 7%) 0 1px, transparent 1px 10vmin);
}
.selection {
  position: absolute;
  border: 2px solid #3fb8ff;
  border-radius: 6px;
  box-shadow: 0 0 0 1px rgb(0 0 0 / 60%), 0 0 10px rgb(63 184 255 / 60%);
  pointer-events: none;
}
.selection.ghost {
  border-style: dashed;
}
.selection-name {
  position: absolute;
  left: -2px;
  bottom: 100%;
  padding: 2px 6px;
  border-radius: 4px 4px 0 0;
  background: #3fb8ff;
  color: #04121f;
  font: 700 11px/1.2 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  white-space: nowrap;
}
</style>
