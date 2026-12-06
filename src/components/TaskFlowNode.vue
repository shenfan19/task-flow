<template>
  <div
    class="task-flow-node"
    :class="{ 'task-flow-node--done': data.task.completed }"
    :style="nodeStyle"
  >
    <!-- One source + one target handle per side, stacked exactly on top of
         each other, so an edge can be anchored to whichever side the layout
         direction calls for regardless of whether this node is that edge's
         source or target.
         Only the source dot is visible. Which pair an edge uses follows the
         layout direction alone (see HANDLES_BY_DIRECTION in TaskGraphView.vue). -->
    <Handle type="target" :position="Position.Top" id="top-target" class="ft-node-handle ft-node-handle--hidden" />
    <Handle type="source" :position="Position.Top" id="top-source" class="ft-node-handle" />

    <Handle type="target" :position="Position.Right" id="right-target" class="ft-node-handle ft-node-handle--hidden" />
    <Handle type="source" :position="Position.Right" id="right-source" class="ft-node-handle" />

    <Handle type="target" :position="Position.Bottom" id="bottom-target" class="ft-node-handle ft-node-handle--hidden" />
    <Handle type="source" :position="Position.Bottom" id="bottom-source" class="ft-node-handle" />

    <Handle type="target" :position="Position.Left" id="left-target" class="ft-node-handle ft-node-handle--hidden" />
    <Handle type="source" :position="Position.Left" id="left-source" class="ft-node-handle" />

    <!-- Link counts: upstream and downstream, on the two sides the arrows
         enter and leave by for the layout direction, drawn just outside the node. -->
    <span
      v-if="taskStore.appearance.showLinkCounts"
      class="ft-link-count ft-link-count--up"
      :class="`ft-link-count--${sides.up}`"
      :title="tp(counts.up, '{n} upstream link', '{n} upstream links')"
    >{{ t('depend {n}', { n: counts.up }) }}</span>
    <span
      v-if="taskStore.appearance.showLinkCounts"
      class="ft-link-count ft-link-count--down"
      :class="`ft-link-count--${sides.down}`"
      :title="tp(counts.down, '{n} downstream link', '{n} downstream links')"
    >{{ t('next {n}', { n: counts.down }) }}</span>

    <!-- Only one of these ever exists at a time: when rich text is off, the
         MarkdownRenderer call below never runs at all, not just hidden. -->
    <div v-if="taskStore.appearance.richText" ref="richTextEl" class="task-flow-node__label"></div>
    <div v-else class="task-flow-node__label">{{ data.task.name }}</div>
    <!-- The task's id, from Show id in Style, ahead of its tag chips. -->
    <div v-if="showIdChip || showTagChips" class="task-flow-node__tags">
      <span v-if="showIdChip" class="ft-id" :title="t('Task id')">id: {{ data.task.pluginId }}</span>
      <template v-if="showTagChips">
      <span
        v-for="tag in data.task.tags"
        :key="tag"
        class="ft-tag"
        :style="{ '--ft-tag-hue': taskStore.tagHues.get(tag) ?? 0 }"
      >{{ tag.replace(/^#/, '') }}</span>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue';
import { Handle, Position } from '@vue-flow/core';
import { Component, MarkdownRenderer } from 'obsidian';
import { useTaskStore } from '../store';
import { getApp } from '../pluginContext';
import { t, tp } from '../i18n';

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
});

const taskStore = useTaskStore();

// The Tasks plugin's six priorities ('0' Highest .. '5' Lowest, '3' None),
// each but None with its own font size and background from the Style
// panel. None, and any value not listed, uses the panel's Size and
// Background.
const PRIORITY_TIER = { '0': 'highest', '1': 'high', '2': 'medium', '4': 'low', '5': 'lowest' };

// Appearance keys of each tier; see TIERS in AppearancePanel.vue.
const TIER_KEYS = {
  highest: { size: 'highestFontSize', bg: 'highestBg' },
  high: { size: 'highFontSize', bg: 'highBg' },
  medium: { size: 'mediumFontSize', bg: 'mediumBg' },
  none: { size: 'fontSize', bg: 'nodeBg' },
  low: { size: 'lowFontSize', bg: 'lowBg' },
  lowest: { size: 'lowestFontSize', bg: 'lowestBg' }
};

const showIdChip = computed(() => taskStore.appearance.showId && Boolean(props.data.task.pluginId));
const showTagChips = computed(() => taskStore.appearance.showTags && props.data.task.tags.length > 0);

// Links of this task, filtered out or not, see linkCounts in the store.
const counts = computed(() => taskStore.linkCounts.get(props.data.task.id) ?? { up: 0, down: 0 });

// The side of the node the upstream and the downstream count sit on: where
// arrows come in and where they go out for the layout direction.
const SIDES_BY_DIRECTION = {
  TB: { up: 'top', down: 'bottom' },
  BT: { up: 'bottom', down: 'top' },
  LR: { up: 'left', down: 'right' },
  RL: { up: 'right', down: 'left' }
};
const sides = computed(() => SIDES_BY_DIRECTION[taskStore.viewSettings.layoutDirection] ?? SIDES_BY_DIRECTION.TB);

const nodeStyle = computed(() => {
  const a = taskStore.appearance;
  const keys = TIER_KEYS[PRIORITY_TIER[props.data.task.priority] ?? 'none'];
  return {
    background: a[keys.bg],
    border: `1px solid ${a.nodeBorder}`,
    color: a.nodeText,
    fontSize: `${a[keys.size]}px`
  };
});

// Lifecycle handle MarkdownRenderer.render needs to attach/detach anything
// the rendered markdown creates (e.g. live embeds); one per node.
const mdComponent = new Component();
mdComponent.load();
onBeforeUnmount(() => mdComponent.unload());

const richTextEl = ref(null);

// Renders only when the text, its note or the setting actually changes. The
// graph hands every node a fresh data object whenever anything on it
// changes, a highlight for instance; re-rendering on that replaced the
// node's inner elements between the two clicks of a double click, so the
// browser never reported the double click, and it redrew every node on
// every click besides.
// Each value is its own watch source, so Vue compares them one by one; a
// single getter returning an array would count as changed on every
// evaluation, since the array is new each time.
watch(
  [
    () => taskStore.appearance.richText,
    richTextEl,
    () => props.data.task.name,
    () => props.data.task.path
  ],
  ([richText, el, name, path]) => {
    const app = getApp();
    if (!richText || !el || !app) return;
    el.empty();
    MarkdownRenderer.render(app, name, el, path, mdComponent);
  },
  { flush: 'post', immediate: true }
);
</script>

<style scoped>
.task-flow-node {
  max-width: 200px;
  padding: 6px 10px;
  border-radius: 6px;
  line-height: 1.3;
  white-space: normal;
  word-break: break-word;
}

.task-flow-node--done {
  text-decoration: line-through;
  opacity: 0.6;
}

.ft-node-handle--hidden {
  opacity: 0;
  pointer-events: none;
}

/* On a touch screen the handle dots are too small to hit with a finger, and
   a touch that misses them drags the node instead. An invisible ring around
   each dot makes the area that starts a connection finger sized. */
@media (pointer: coarse) {
  .ft-node-handle:not(.ft-node-handle--hidden)::after {
    content: '';
    position: absolute;
    inset: -14px;
    border-radius: 50%;
  }
}

/* A count sits outside the node, on the side the arrows enter or leave by,
   moved off the middle so the arrow and its head stay in view. On the top and
   bottom sides it goes to the right of the arrow line. On the left and right
   sides it is turned to run downward along the node's edge, at its top end,
   so it takes little width and stays clear of the arrows that meet in the
   middle. */
.ft-link-count {
  position: absolute;
  font-size: 10px;
  line-height: 12px;
  white-space: nowrap;
  color: var(--text-muted, #666);
  pointer-events: none;
}

.ft-link-count--top { bottom: calc(100% + 2px); left: calc(50% + 10px); }
.ft-link-count--bottom { top: calc(100% + 2px); left: calc(50% + 10px); }
.ft-link-count--left { right: calc(100% + 2px); top: 0; writing-mode: vertical-rl; }
.ft-link-count--right { left: calc(100% + 2px); top: 0; writing-mode: vertical-rl; }

.task-flow-node__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin-top: 4px;
}

/* Tag chip colors come from one hue per tag (assigned in utils/tagColor.js); light
   and dark themes only differ in lightness, so a tag keeps its color family
   when Obsidian's theme changes. Also used by the filter panel. */
:global(.ft-tag) {
  display: inline-block;
  padding: 0 6px;
  border-radius: 8px;
  font-size: 0.8em;
  line-height: 1.5;
  white-space: nowrap;
  text-decoration: none;
  background: hsl(var(--ft-tag-hue) 75% 91%);
  color: hsl(var(--ft-tag-hue) 55% 30%);
  border: 1px solid hsl(var(--ft-tag-hue) 55% 80%);
}

/* The id chip: plain and muted, in the monospace font, so it reads as a key
   rather than a tag. */
.ft-id {
  display: inline-block;
  padding: 0 5px;
  border: 1px solid var(--background-modifier-border, #d0d4da);
  border-radius: 4px;
  font-family: var(--font-monospace, monospace);
  font-size: 0.75em;
  line-height: 1.5;
  white-space: nowrap;
  color: var(--text-muted, #666);
}

:global(.theme-dark .ft-tag) {
  background: hsl(var(--ft-tag-hue) 35% 24%);
  color: hsl(var(--ft-tag-hue) 70% 82%);
  border-color: hsl(var(--ft-tag-hue) 35% 36%);
}

/* MarkdownRenderer wraps plain text in a <p>, and Obsidian's own global CSS
   puts default vertical margin on <p> — that's the extra height rich-text
   mode had that the plain-text branch never did. */
.task-flow-node__label :deep(p) {
  margin: 0;
}
</style>
