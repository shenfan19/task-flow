<template>
  <!-- The first row of the open panel: Layout, which arranges the nodes and
       fits them in the view, large and in the accent tint; Overview, which
       only fits them, for after nodes were moved by hand; and Reset, which
       clears highlights and focus. Frameless, inside the dock's single
       frame. -->
  <div class="ft-action-buttons">
    <button class="ft-layout mod-cta" :title="t('Arrange all nodes in the chosen direction, then fit the graph in the view')" @click="$emit('layout')">{{ t('Layout') }}</button>
    <button class="ft-overview" :title="t('Fit the graph in the view without moving any node')" @click="$emit('overview')">{{ t('Overview') }}</button>
    <button class="ft-reset" :title="t('Clear every highlight and the focus')" @click="$emit('reset')">{{ t('Reset') }}</button>
  </div>
</template>

<script setup>
import { t } from '../i18n';

defineEmits(['layout', 'overview', 'reset']);
</script>

<style scoped>
.ft-action-buttons {
  display: flex;
  gap: 4px;
  width: 100%;
  box-sizing: border-box;
}

/* No frame on the buttons: a light tint at rest, stronger under the pointer.
   Layout takes most of the row and keeps the normal text color. */
.ft-action-buttons button {
  border: none;
  box-shadow: none;
  color: var(--text-normal, #222);
  background: color-mix(in srgb, var(--text-normal, #222) 9%, transparent);
}

.ft-action-buttons button:hover {
  background: color-mix(in srgb, var(--text-normal, #222) 16%, transparent);
}

.ft-layout {
  flex: 3 1 0;
  font-weight: 600;
}

.ft-layout.mod-cta {
  background: color-mix(in srgb, var(--interactive-accent, #5b6ee1) 22%, transparent);
}

.ft-layout.mod-cta:hover {
  background: color-mix(in srgb, var(--interactive-accent, #5b6ee1) 32%, transparent);
}

.ft-overview {
  flex: 2 1 0;
}

.ft-reset {
  flex: 1 1 0;
  font-size: var(--font-ui-smaller, 12px);
  color: var(--text-muted, #666);
}
</style>
