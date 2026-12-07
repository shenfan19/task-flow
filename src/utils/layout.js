import dagre from '@dagrejs/dagre';

// Only used as a fallback for a node dagre is asked to place before Vue Flow
// has measured its real rendered size (see TaskGraphView.vue's runAutoLayout,
// which passes each node's actual dimensions when available).
const DEFAULT_NODE_WIDTH = 180;
const DEFAULT_NODE_HEIGHT = 40;

const COMPONENT_GAP = 80;

const sizeOf = (node) => ({
  width: node.width || DEFAULT_NODE_WIDTH,
  height: node.height || DEFAULT_NODE_HEIGHT
});

// Splits the nodes into groups that are linked to each other, in the order
// the first node of each group appears in `nodes`, so the order does not
// depend on anything but the input.
function connectedComponents(nodes, edges) {
  const parent = new Map(nodes.map((node) => [node.id, node.id]));
  const find = (id) => {
    while (parent.get(id) !== id) {
      parent.set(id, parent.get(parent.get(id)));
      id = parent.get(id);
    }
    return id;
  };
  for (const edge of edges) {
    if (!parent.has(edge.source) || !parent.has(edge.target)) continue;
    parent.set(find(edge.source), find(edge.target));
  }
  const groups = new Map();
  for (const node of nodes) {
    const root = find(node.id);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(node);
  }
  return [...groups.values()];
}

// Runs a hierarchical (dagre) layout over the given nodes/edges, one linked
// group at a time, and returns a Map of node id -> {x, y} center. Every group
// is laid out on its own, then the groups are set side by side across the
// flow direction in input order, all starting at 0 along it. A change to one
// group therefore cannot move the nodes of another, and unrelated tasks
// cannot pull a chain out of line. Each node may carry its own {width,
// height}; using the real rendered size rather than one fixed size for every
// node is what makes a TB/BT column actually come out centered instead of
// visually skewed to one side, since task text length varies a lot from node
// to node.
function runDagre(nodes, edges, direction) {
  const vertical = direction === 'TB' || direction === 'BT';
  const centers = new Map();
  let cursor = 0;

  for (const group of connectedComponents(nodes, edges)) {
    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: direction, nodesep: 40, ranksep: 60 });
    const ids = new Set(group.map((node) => node.id));
    group.forEach((node) => g.setNode(node.id, sizeOf(node)));
    edges.forEach((edge) => {
      if (edge.source !== edge.target && ids.has(edge.source) && ids.has(edge.target)) {
        g.setEdge(edge.source, edge.target);
      }
    });
    dagre.layout(g);

    let minCross = Infinity;
    let maxCross = -Infinity;
    for (const node of group) {
      const { x, y } = g.node(node.id);
      const { width, height } = sizeOf(node);
      const cross = vertical ? x : y;
      const half = (vertical ? width : height) / 2;
      minCross = Math.min(minCross, cross - half);
      maxCross = Math.max(maxCross, cross + half);
    }
    for (const node of group) {
      const { x, y } = g.node(node.id);
      centers.set(node.id, vertical ? { x: x - minCross + cursor, y } : { x, y: y - minCross + cursor });
    }
    cursor += maxCross - minCross + COMPONENT_GAP;
  }
  return centers;
}

// Minimum clearance kept between two nodes that share a level on the time
// axis, and between one level and the next.
const CROSS_GAP = 20;
const LEVEL_GAP = 60;

// Assigns every node a level along the flow direction. On the date axis,
// dates decide the order only, not the distance: all tasks sharing a date
// share one level, and a later date always sits on a later level than an
// earlier one. Dependencies then push the rest along, so a dependent task
// lands at least one level past the task it depends on. A dependency that
// contradicts the dates, or would loop back through them, is skipped here
// (it is still drawn, in red, by the view). Without the date axis every
// task is undated and only the links count.
//
// `align` decides where a chain shorter than the longest one sits, between
// groups that are not linked and for the loose ends of a branch inside one:
// - 'start': every task as early as its links allow, so every chain starts
//   on the first level.
// - 'end': every task as late as its links allow, so every chain ends on the
//   last level.
// - 'center': links as short as they can be, a branch next to the task it
//   joins, and a group as a whole in the middle of the levels.
// - 'stretch': as center inside a group, then the group spread out evenly
//   so it starts on the first level and ends on the last.
// A group holding a dated task is tied to the dates, and the whole date
// chain is one group.
export const CHAIN_ALIGNS = ['start', 'end', 'center', 'stretch'];

function assignLevels(nodes, edges, align = 'start') {
  const groupOf = new Map();
  const dayOfGroup = new Map();
  for (const node of nodes) {
    const group = node.day === null || node.day === undefined ? `n:${node.id}` : `d:${node.day}`;
    groupOf.set(node.id, group);
    if (group.startsWith('d:')) dayOfGroup.set(group, node.day);
  }
  const groups = [...new Set(groupOf.values())];
  const next = new Map(groups.map((g) => [g, new Set()]));

  const reaches = (from, to) => {
    const seen = new Set([from]);
    const stack = [from];
    while (stack.length) {
      const g = stack.pop();
      if (g === to) return true;
      for (const n of next.get(g)) {
        if (!seen.has(n)) {
          seen.add(n);
          stack.push(n);
        }
      }
    }
    return false;
  };

  const datedGroups = [...dayOfGroup.keys()].sort((a, b) => dayOfGroup.get(a) - dayOfGroup.get(b));
  for (let i = 1; i < datedGroups.length; i++) next.get(datedGroups[i - 1]).add(datedGroups[i]);

  // Which of the links in `next` stand for a dependency; the others only
  // keep the dates in order.
  const depends = new Set();
  for (const edge of edges) {
    const a = groupOf.get(edge.source);
    const b = groupOf.get(edge.target);
    if (!a || !b || a === b) continue;
    if (next.get(a).has(b)) {
      depends.add(`${a}\u0000${b}`);
      continue;
    }
    if (reaches(b, a)) continue;
    next.get(a).add(b);
    depends.add(`${a}\u0000${b}`);
  }

  // Longest path from the sources, so every constraint above holds.
  const indegree = new Map(groups.map((g) => [g, 0]));
  for (const g of groups) for (const n of next.get(g)) indegree.set(n, indegree.get(n) + 1);
  const levelOfGroup = new Map(groups.map((g) => [g, 0]));
  const queue = groups.filter((g) => indegree.get(g) === 0);
  const order = [];
  while (queue.length) {
    const g = queue.shift();
    order.push(g);
    for (const n of next.get(g)) {
      levelOfGroup.set(n, Math.max(levelOfGroup.get(n), levelOfGroup.get(g) + 1));
      indegree.set(n, indegree.get(n) - 1);
      if (indegree.get(n) === 0) queue.push(n);
    }
  }
  alignLevels(groups, next, depends, order, levelOfGroup, align);

  return { levelOf: (id) => levelOfGroup.get(groupOf.get(id)), dayOfGroup, levelOfGroup };
}

// Moves the levels from assignLevels, which start every chain as early as
// it can, to the chosen alignment. `order` is the groups in topological
// order, `next` their successors and `depends` the links among them that
// stand for a dependency; `levelOfGroup` is changed in place.
function alignLevels(groups, next, depends, order, levelOfGroup, align) {
  if (align === 'start' || !groups.length) return;
  const last = Math.max(...levelOfGroup.values());

  if (align === 'end') {
    // As late as the links allow: the longest path down to a sink decides.
    for (const g of [...order].reverse()) {
      const after = [...next.get(g)].map((n) => levelOfGroup.get(n) - 1);
      levelOfGroup.set(g, after.length ? Math.min(...after) : last);
    }
    return;
  }

  // Center and stretch, one linked group at a time.
  const parent = new Map(groups.map((g) => [g, g]));
  const find = (g) => {
    while (parent.get(g) !== g) {
      parent.set(g, parent.get(parent.get(g)));
      g = parent.get(g);
    }
    return g;
  };
  for (const g of groups) for (const n of next.get(g)) parent.set(find(g), find(n));
  const members = new Map();
  for (const g of groups) {
    const root = find(g);
    if (!members.has(root)) members.set(root, []);
    members.get(root).push(g);
  }
  const lists = [...members.values()];

  // First the links as short as they can be in total, by the network simplex
  // ranking dagre uses: a branch before a join moves down to it as a whole,
  // a chain of two or a task with two parents included, while every task
  // stays past the ones it depends on and the dates keep their order. Only
  // dependencies count toward the length; the links that keep the dates in
  // order are constraints with no weight.
  for (const list of lists) {
    if (list.length > 1) for (const [g, rank] of shortestRanks(list, next, depends)) levelOfGroup.set(g, rank);
  }

  // Then each linked group as a whole: centered in the levels, or spread
  // over all of them.
  const spans = lists.map((list) => {
    const levels = list.map((g) => levelOfGroup.get(g));
    return { list, lo: Math.min(...levels), span: Math.max(...levels) - Math.min(...levels) };
  });
  const height = Math.max(last, ...spans.map((s) => s.span));
  for (const { list, lo, span } of spans) {
    if (align === 'stretch' && span > 0) {
      for (const g of list) levelOfGroup.set(g, Math.round(((levelOfGroup.get(g) - lo) * height) / span));
    } else {
      const shift = Math.floor((height - span) / 2) - lo;
      for (const g of list) levelOfGroup.set(g, levelOfGroup.get(g) + shift);
    }
  }
}

// Ranks for one linked group of level groups that make the dependency links
// as short as possible in total, each link at least one rank long. dagre is
// run on the groups alone, all of one size, so a node's place along the flow
// gives its rank back exactly. Returns a Map of group -> rank from 0.
const RANK_PROBE = 10;
function shortestRanks(list, next, depends) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'TB', ranker: 'network-simplex', nodesep: RANK_PROBE, ranksep: RANK_PROBE });
  const inList = new Set(list);
  for (const id of list) g.setNode(id, { width: RANK_PROBE, height: RANK_PROBE });
  for (const a of list) {
    for (const b of next.get(a)) {
      if (!inList.has(b)) continue;
      g.setEdge(a, b, { minlen: 1, weight: depends.has(`${a}\u0000${b}`) ? 1 : 0 });
    }
  }
  dagre.layout(g);
  const raw = new Map(list.map((id) => [id, Math.round((g.node(id).y - RANK_PROBE / 2) / (2 * RANK_PROBE))]));
  const low = Math.min(...raw.values());
  return new Map([...raw].map(([id, r]) => [id, r - low]));
}

// Moves the nodes of each level apart just far enough that none touches
// another, as little as possible and symmetrically: a crowd is spread out
// around where it was, instead of everything being pushed the same way, which
// stacked up from level to level into a slant. Within a level the order given
// by dagre is kept; the new centers minimise the total squared move under the
// spacing rule (pool adjacent violators on the gaps removed).
function rowsByLevel(items) {
  const byLevel = new Map();
  for (const item of items) {
    if (!byLevel.has(item.level)) byLevel.set(item.level, []);
    byLevel.get(item.level).push(item);
  }
  return byLevel;
}

function spreadLevels(items) {
  for (const row of rowsByLevel(items).values()) spreadRow(row);
}

function spreadRow(row) {
  row.sort((a, b) => a.cross - b.cross);
  // offset[i]: distance from row[0]'s center to row[i]'s once packed.
  const offset = [0];
  for (let i = 1; i < row.length; i++) {
    offset[i] = offset[i - 1] + (row[i - 1].crossSize + row[i].crossSize) / 2 + CROSS_GAP;
  }
  // y[i] = cross[i] - offset[i] has to be non-decreasing; pool blocks that are not.
  const blocks = [];
  row.forEach((item, i) => {
    blocks.push({ sum: item.cross - offset[i], count: 1 });
    while (blocks.length > 1) {
      const last = blocks[blocks.length - 1];
      const prev = blocks[blocks.length - 2];
      if (prev.sum / prev.count <= last.sum / last.count) break;
      blocks.splice(blocks.length - 2, 2, { sum: prev.sum + last.sum, count: prev.count + last.count });
    }
  });
  let i = 0;
  for (const block of blocks) {
    for (let k = 0; k < block.count; k++, i++) row[i].cross = block.sum / block.count + offset[i];
  }
}

// How the linked tasks are set across the flow once their levels are fixed.
// dagre places them for its own ranks, which differ from the levels as soon
// as the dates or Align move a task, and a task left at dagre's place then
// reaches far sideways for its links. The other ways place them for the real
// levels:
// - 'mean': each task drawn to the average place of the tasks
//   it links to, level by level, downwards, upwards and both, a few times
//   over. This makes the sideways part of the links short overall
//   (barycenter method).
// - 'median': the same toward the middle one of the tasks it links to, so a
//   task with one link in and one out stays in line with them and a single
//   far link does not pull it aside (median method).
// - 'columns': the longest chain first, then the longest of what is left,
//   each set in one straight column where the median method put it; columns
//   whose levels overlap are kept apart and the others may share a place.
// - 'dagre', the default: dagre's own places, from its balanced alignment of the nodes in
//   line with their neighbors (Brandes and Köpf), only pushed apart where
//   they touch. They fit best when the levels are dagre's own ranks: no
//   date axis and Align at Start.
// Whatever the way, the linked groups are then set side by side again, see
// packGroups.
export const CROSS_PLACES = ['dagre', 'mean', 'median', 'columns'];
const CROSS_PASSES = 6;

function placeAcross(items, edges, place) {
  if (!items.length) return;
  if (place === 'dagre') spreadLevels(items);
  else pullAcross(items, edges, place);
  packGroups(items, edges);
}

// Sets the linked groups side by side across the flow again, in the order
// their first task comes, each as close to those already set as its own
// levels allow: on every level it shares with them it keeps the group gap,
// and where it shares none it lines up with the start of the drawing. The
// ways above draw a group's tasks together, and without this a small group
// stays where dagre put it, beside the group's old, wider extent, far from
// the rest.
function packGroups(items, edges) {
  const groups = connectedComponents(items, edges.filter((e) => e.source !== e.target));
  const edgeOf = new Map();
  let start = Infinity;
  for (const group of groups) {
    const extent = new Map();
    for (const item of group) {
      const [lo, hi] = extent.get(item.level) ?? [Infinity, -Infinity];
      extent.set(item.level, [Math.min(lo, item.cross - item.crossSize / 2), Math.max(hi, item.cross + item.crossSize / 2)]);
    }
    const low = Math.min(...[...extent.values()].map(([lo]) => lo));
    let shift = Number.isFinite(start) ? start - low : 0;
    for (const [level, [lo]] of extent) {
      if (edgeOf.has(level)) shift = Math.max(shift, edgeOf.get(level) + COMPONENT_GAP - lo);
    }
    for (const item of group) item.cross += shift;
    for (const [level, [, hi]] of extent) edgeOf.set(level, Math.max(edgeOf.get(level) ?? -Infinity, hi + shift));
    if (!Number.isFinite(start)) start = low + shift;
  }
}

function pullAcross(items, edges, place) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const up = new Map(items.map((item) => [item.id, []]));
  const down = new Map(items.map((item) => [item.id, []]));
  for (const edge of edges) {
    const a = byId.get(edge.source);
    const b = byId.get(edge.target);
    if (!a || !b || a === b || a.level === b.level) continue;
    const [hi, lo] = a.level < b.level ? [a, b] : [b, a];
    down.get(hi.id).push(lo);
    up.get(lo.id).push(hi);
  }
  const middle = (values) => {
    const sorted = [...values].sort((x, y) => x - y);
    const m = sorted.length >> 1;
    return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
  };
  const pull = place === 'mean' ? (values) => values.reduce((sum, v) => sum + v, 0) / values.length : middle;
  const rows = [...rowsByLevel(items).entries()].sort((a, b) => a[0] - b[0]).map(([, row]) => row);
  const sweep = (row, neighborsOf) => {
    for (const item of row) {
      const near = neighborsOf(item);
      if (near.length) item.cross = pull(near.map((n) => n.cross));
    }
    spreadRow(row);
  };
  spreadLevels(items);
  for (let pass = 0; pass < CROSS_PASSES; pass++) {
    for (const row of rows) sweep(row, (item) => up.get(item.id));
    for (const row of [...rows].reverse()) sweep(row, (item) => down.get(item.id));
  }
  for (const row of rows) sweep(row, (item) => [...up.get(item.id), ...down.get(item.id)]);
  if (place === 'columns') placeColumns(items, down);
}

// Splits the linked tasks into chains, longest first, each step going to a
// later level, and lines every chain up in one column at the median of where
// its tasks are. Where two columns would touch on a level, that level is
// spread with the least movement, as everywhere else.
function placeColumns(items, down) {
  const free = new Set(items.map((item) => item.id));
  const chains = [];
  while (free.size) {
    const length = new Map();
    const best = new Map();
    const lengthOf = (item) => {
      if (length.has(item.id)) return length.get(item.id);
      let len = 1;
      let pick = null;
      for (const n of down.get(item.id)) {
        if (!free.has(n.id)) continue;
        const l = 1 + lengthOf(n);
        if (l > len || (l === len && pick && n.cross < pick.cross)) {
          len = l;
          pick = n;
        }
      }
      length.set(item.id, len);
      best.set(item.id, pick);
      return len;
    };
    let start = null;
    for (const item of items) {
      if (!free.has(item.id)) continue;
      if (!start || lengthOf(item) > lengthOf(start)) start = item;
    }
    const chain = [];
    for (let item = start; item; item = best.get(item.id)) {
      chain.push(item);
      free.delete(item.id);
    }
    chains.push({ chain });
  }
  // Each chain is lined up on its median, then the levels are spread again
  // with the least movement; a few rounds settle chains that collide.
  for (let round = 0; round < CROSS_PASSES; round++) {
    for (const c of chains) {
      const crosses = c.chain.map((item) => item.cross).sort((x, y) => x - y);
      const at = crosses[crosses.length >> 1];
      for (const item of c.chain) item.cross = at;
    }
    spreadLevels(items);
  }
}

// A task with no link on a time-axis layout keeps the level of its date but
// is set beside the linked tasks rather than among them, so it never splits
// a chain. The loose tasks of one level form a block of rows and columns, as
// close to square as their sizes allow, on the far side of the linked tasks,
// instead of one long row; the block reaches along the flow direction around
// its level, and the level is made deep enough to hold it, so no block runs
// into another date. Sets each loose item's cross and mainOffset, its
// distance along the flow from the level's line, and returns the depth each
// level needs, by level.
function placeLooseBesideLevels(items, nodes) {
  const tied = items.filter((item) => !item.loose);
  const itemById = new Map(items.map((item) => [item.id, item]));
  const loose = looseOrder(nodes.filter((node) => itemById.get(node.id).loose)).map((node) => itemById.get(node.id));
  const depth = new Map();
  if (!loose.length) return depth;
  const high = tied.length ? Math.max(...tied.map((i) => i.cross + i.crossSize / 2)) : -CROSS_GAP;
  const byLevel = new Map();
  for (const item of loose) {
    if (!byLevel.has(item.level)) byLevel.set(item.level, []);
    byLevel.get(item.level).push(item);
  }
  for (const [level, block] of byLevel) {
    const grid = packGrid(block, CROSS_GAP, LEVEL_GAP / 2);
    block.forEach((item, i) => {
      const { main, cross } = grid.slot(i);
      item.cross = high + CROSS_GAP + cross;
      item.mainOffset = main - grid.mainExtent / 2;
    });
    depth.set(level, grid.mainExtent);
  }
  return depth;
}

// Lays `items`, each with {mainSize, crossSize}, out in a block of cells all
// the size of the largest item plus the gaps, filled a row at a time. With no
// `cols` given, the block takes about as many columns as make it square.
// `slot(i)` gives the center of item i from the block's near corner, `cross`
// along a row and `main` across the rows.
function packGrid(items, crossGap, mainGap, cols) {
  const cellCross = Math.max(...items.map((i) => i.crossSize)) + crossGap;
  const cellMain = Math.max(...items.map((i) => i.mainSize)) + mainGap;
  const count = cols ?? Math.ceil(Math.sqrt((items.length * cellMain) / cellCross));
  const n = Math.max(1, Math.min(items.length, count));
  const rows = Math.ceil(items.length / n);
  return {
    crossExtent: n * cellCross - crossGap,
    mainExtent: rows * cellMain - mainGap,
    slot: (i) => ({
      cross: (i % n) * cellCross + (cellCross - crossGap) / 2,
      main: Math.floor(i / n) * cellMain + (cellMain - mainGap) / 2
    })
  };
}

// Layout by levels, with or without the date axis. Along the flow direction
// nodes sit on the levels from assignLevels, each level only as far from
// the previous one as its nodes need, so the date axis stretches and
// shrinks with the tasks rather than running at a fixed number of pixels
// per day. `options.dated` false treats every task as undated,
// `options.align` is passed on to assignLevels and `options.across` to
// placeAcross. Across it, dagre's ordering
// is kept so its crossing reduction still applies, and nodes on the same
// level are pushed sideways until they clear. Returns the positions plus
// {direction, anchors}: one {main, day} per dated level, which is what the
// ruler interpolates its dates between. With no dated node at all, anchors
// is empty.
export function layoutWithLevels(nodes, edges, direction = 'TB', { dated = true, align = 'start', across = 'dagre' } = {}) {
  if (!dated) nodes = nodes.map((node) => ({ ...node, day: null }));
  const centers = runDagre(nodes, edges, direction);
  const linked = new Set();
  for (const edge of edges) {
    if (edge.source === edge.target) continue;
    linked.add(edge.source);
    linked.add(edge.target);
  }
  const vertical = direction === 'TB' || direction === 'BT';
  const sign = direction === 'BT' || direction === 'RL' ? -1 : 1;
  const { levelOf, dayOfGroup, levelOfGroup } = assignLevels(nodes, edges, align);

  const items = nodes.map((node) => {
    const { width, height } = sizeOf(node);
    const center = centers.get(node.id);
    return {
      id: node.id,
      width,
      height,
      level: levelOf(node.id),
      cross: vertical ? center.x : center.y,
      loose: !linked.has(node.id),
      mainSize: vertical ? height : width,
      crossSize: vertical ? width : height
    };
  });

  placeAcross(items.filter((item) => !item.loose), edges, across);
  const looseDepth = placeLooseBesideLevels(items, nodes);

  const levelCount = Math.max(0, ...items.map((i) => i.level)) + 1;
  const levelSize = Array(levelCount).fill(0);
  for (const item of items) levelSize[item.level] = Math.max(levelSize[item.level], item.mainSize);
  for (const [level, size] of looseDepth) levelSize[level] = Math.max(levelSize[level], size);
  const levelMain = [0];
  for (let l = 1; l < levelCount; l++) {
    levelMain[l] = levelMain[l - 1] + (levelSize[l - 1] + levelSize[l]) / 2 + LEVEL_GAP;
  }

  const positions = items.map((item) => {
    const main = sign * (levelMain[item.level] + (item.mainOffset ?? 0));
    const cx = vertical ? item.cross : main;
    const cy = vertical ? main : item.cross;
    return { id: item.id, x: Math.round(cx - item.width / 2), y: Math.round(cy - item.height / 2) };
  });

  const anchors = [...dayOfGroup.entries()]
    .map(([group, day]) => ({ main: sign * levelMain[levelOfGroup.get(group)], day }))
    .sort((a, b) => a.day - b.day);
  return { positions, info: { direction, anchors } };
}

// A long link and the shorter ones next to it can look like one: with a -> b,
// b -> c and a -> c, a node b on or near the straight line from a to c puts
// a -> b and b -> c along a -> c, and it can no longer be told which way the
// flow goes. A link that only passes behind a node, or runs diagonally well
// clear of the others, is left alone.
const MIN_SEPARATION_RATIO = 0.35;
const MIN_SEPARATION = 40;
const SIDE_GAP = 24;
const SIDE_TRIES = 6;
const SEPARATE_PASSES = 3;

// Moves the nodes in the middle of such a link aside, together, to the
// nearest free spot, so that each is at least about a third of its width from
// the long link. `positions` are {id, x, y} top-left corners, `nodes` carry
// the sizes and `edges` the source and target ids. Returns new positions;
// nothing else is moved.
export function separateOverlappingLinks(positions, nodes, edges, direction = 'TB') {
  const vertical = direction === 'TB' || direction === 'BT';
  const size = new Map(nodes.map((node) => [node.id, sizeOf(node)]));
  const pos = new Map(positions.map((p) => [p.id, { x: p.x, y: p.y }]));
  const linked = new Set();
  for (const edge of edges) {
    linked.add(`${edge.source}\u0000${edge.target}`);
    linked.add(`${edge.target}\u0000${edge.source}`);
  }

  const crossOf = (id) => (vertical ? pos.get(id).x + size.get(id).width / 2 : pos.get(id).y + size.get(id).height / 2);
  const mainOf = (id) => (vertical ? pos.get(id).y + size.get(id).height / 2 : pos.get(id).x + size.get(id).width / 2);
  const crossSize = (id) => (vertical ? size.get(id).width : size.get(id).height);
  const separationOf = (id) => Math.max(MIN_SEPARATION, crossSize(id) * MIN_SEPARATION_RATIO);
  const overlaps = (id, shift, others) => {
    const a = pos.get(id);
    const sa = size.get(id);
    const ax = a.x + (vertical ? shift : 0);
    const ay = a.y + (vertical ? 0 : shift);
    return others.some((other) => {
      const b = pos.get(other);
      const sb = size.get(other);
      return ax < b.x + sb.width + SIDE_GAP / 2 && ax + sa.width + SIDE_GAP / 2 > b.x
        && ay < b.y + sb.height + SIDE_GAP / 2 && ay + sa.height + SIDE_GAP / 2 > b.y;
    });
  };

  const known = (edge) => pos.has(edge.source) && pos.has(edge.target);
  const longFirst = [...edges].filter(known).sort(
    (a, b) => Math.abs(mainOf(b.target) - mainOf(b.source)) - Math.abs(mainOf(a.target) - mainOf(a.source))
  );

  for (let pass = 0; pass < SEPARATE_PASSES; pass++) {
    let moved = false;
    for (const { source, target } of longFirst) {
      const lo = Math.min(mainOf(source), mainOf(target));
      const hi = Math.max(mainOf(source), mainOf(target));
      if (hi - lo < 1) continue;
      // Signed distance across the flow from the straight line source -> target.
      const offsetOf = (id) => {
        const along = (mainOf(id) - mainOf(source)) / (mainOf(target) - mainOf(source));
        return crossOf(id) - (crossOf(source) + (crossOf(target) - crossOf(source)) * along);
      };
      const near = [...pos.keys()].filter(
        (id) => id !== source && id !== target && mainOf(id) > lo && mainOf(id) < hi && Math.abs(offsetOf(id)) < separationOf(id)
      );
      if (!near.length) continue;

      // A node near the line only needs to move when a link of its own runs
      // along it, to the two ends or to another node close to it.
      const close = new Set([source, target, ...near]);
      const involved = near.filter((id) => [...close].some((other) => other !== id && linked.has(`${id}\u0000${other}`)));
      if (!involved.length) continue;

      // The shift that puts every one of them on side `sign` at its own
      // minimum distance or more.
      const shiftFor = (sign) => sign * Math.max(...involved.map((id) => separationOf(id) - sign * offsetOf(id)));
      const mean = involved.reduce((sum, id) => sum + offsetOf(id), 0) / involved.length;
      const first = mean < -2 ? -1 : 1;
      const widest = Math.max(...involved.map(crossSize));
      const others = [...pos.keys()].filter((id) => !involved.includes(id));
      let shift = shiftFor(first);
      search: for (let k = 0; k < SIDE_TRIES; k++) {
        for (const sign of [first, -first]) {
          const candidate = shiftFor(sign) + sign * k * (widest + SIDE_GAP);
          if (!involved.some((id) => overlaps(id, candidate, others))) {
            shift = candidate;
            break search;
          }
        }
      }
      for (const id of involved) {
        const p = pos.get(id);
        if (vertical) p.x += Math.round(shift);
        else p.y += Math.round(shift);
      }
      moved = true;
    }
    if (!moved) break;
  }

  return positions.map((p) => ({ ...p, x: pos.get(p.id).x, y: pos.get(p.id).y }));
}

// Clearance between the graph and the first ring of loose tasks, and between
// two loose tasks.
const SCATTER_MARGIN = 60;
const SCATTER_GAP = 24;

// The order loose tasks of one date-axis level are set in, nearest first: the
// earliest scheduled, start or due day, then the higher priority, then the
// name. A day already past comes first, a task with no such day last.
// `nodes` carry {planDays, priority, name}.
export function looseOrder(nodes) {
  const firstDay = (node) => (node.planDays?.length ? Math.min(...node.planDays) : Infinity);
  return [...nodes].sort((a, b) =>
    firstDay(a) - firstDay(b)
    || Number(a.priority ?? 3) - Number(b.priority ?? 3)
    || String(a.name ?? '').localeCompare(String(b.name ?? ''))
  );
}

const NONE_PRIORITY = '3';
const hasPriority = (node) => node.priority !== null && node.priority !== undefined && String(node.priority) !== NONE_PRIORITY;
const dayOf = (node) => {
  if (node.day !== null && node.day !== undefined) return node.day;
  return node.planDays?.length ? Math.min(...node.planDays) : null;
};
const byPriorityThenName = (a, b) =>
  Number(a.priority ?? NONE_PRIORITY) - Number(b.priority ?? NONE_PRIORITY)
  || String(a.name ?? '').localeCompare(String(b.name ?? ''));

// Sets tasks that belong to no linked group around the graph, each kind on
// its own side so it reads with the flow:
// - a task with a date goes beside the graph, with the other tasks of the
//   same date in a block of rows and columns, close to square, and the
//   blocks one after another in date order along the flow direction, so a
//   busy day takes an area of its own rather than one long row;
// - a task with a priority and no date goes upstream, before the start of
//   the flow, in one block, the highest priority nearest the graph;
// - any other, such as a task with only an id, goes downstream, after the
//   end of the flow.
// `placed` are the {id, x, y, width, height} of the nodes already laid out
// (top-left corners), `loose` the {id, width, height, day, planDays,
// priority, name} of the nodes to set. Returns {id, x, y} top-left corners
// for the loose nodes.
export function scatterAround(placed, loose, direction = 'TB') {
  if (!loose.length) return [];
  const vertical = direction === 'TB' || direction === 'BT';
  const sign = direction === 'BT' || direction === 'RL' ? -1 : 1;
  const toAxes = (node) => {
    const { width, height } = sizeOf(node);
    return { ...node, width, height, mainSize: vertical ? height : width, crossSize: vertical ? width : height };
  };
  const boxes = placed.map((p) => {
    const b = toAxes(p);
    const cx = p.x + b.width / 2;
    const cy = p.y + b.height / 2;
    return { ...b, main: sign * (vertical ? cy : cx), cross: vertical ? cx : cy };
  });
  const mainLo = boxes.length ? Math.min(...boxes.map((b) => b.main - b.mainSize / 2)) : 0;
  const mainHi = boxes.length ? Math.max(...boxes.map((b) => b.main + b.mainSize / 2)) : 0;
  const crossLo = boxes.length ? Math.min(...boxes.map((b) => b.cross - b.crossSize / 2)) : 0;
  const crossHi = boxes.length ? Math.max(...boxes.map((b) => b.cross + b.crossSize / 2)) : 0;

  const dated = new Map();
  const prioritized = [];
  const rest = [];
  for (const node of loose.map(toAxes)) {
    const day = dayOf(node);
    if (day !== null) {
      if (!dated.has(day)) dated.set(day, []);
      dated.get(day).push(node);
    } else if (hasPriority(node)) prioritized.push(node);
    else rest.push(node);
  }

  const out = [];
  const put = (node, main, cross) => {
    const cx = vertical ? cross : sign * main;
    const cy = vertical ? sign * main : cross;
    out.push({ id: node.id, x: Math.round(cx - node.width / 2), y: Math.round(cy - node.height / 2) });
  };

  // Beside: one block per date, the earliest at the start of the flow.
  let cursor = mainLo;
  let datedCrossHi = crossHi;
  for (const day of [...dated.keys()].sort((a, b) => a - b)) {
    const block = dated.get(day).sort(byPriorityThenName);
    const grid = packGrid(block, SCATTER_GAP, SCATTER_GAP);
    block.forEach((node, i) => {
      const { main, cross } = grid.slot(i);
      put(node, cursor + main, crossHi + SCATTER_MARGIN + cross);
    });
    datedCrossHi = Math.max(datedCrossHi, crossHi + SCATTER_MARGIN + grid.crossExtent);
    cursor += grid.mainExtent + SCATTER_MARGIN;
  }
  const datedMainHi = dated.size ? cursor - SCATTER_MARGIN : mainHi;

  // Upstream and downstream: rows run away from the graph, the first row
  // nearest it. The block spreads across the width the drawing already has
  // before it adds rows, and of all the ways to break it into rows it takes
  // the one that leaves the whole drawing with the shortest long side, then
  // the smallest area, so that it fits the view at the largest zoom. A
  // narrow graph therefore gets a block a little wider than itself rather
  // than a tall column.
  const bounds = { mainLo, mainHi: Math.max(mainHi, datedMainHi), crossLo, crossHi: datedCrossHi };
  const placeEnd = (items, upstream) => {
    if (!items.length) return;
    items.sort(byPriorityThenName);
    // Downstream, the dated blocks may reach past the end of the flow; the
    // block then keeps to the graph's own width and grows away from them.
    const blocked = !upstream && datedMainHi > mainHi;
    const spanHi = blocked ? crossHi : bounds.crossHi;
    const spanMid = (crossLo + spanHi) / 2;
    const edge = upstream ? bounds.mainLo - SCATTER_MARGIN : mainHi + SCATTER_MARGIN;
    let best = null;
    for (let cols = 1; cols <= items.length; cols++) {
      const grid = packGrid(items, SCATTER_GAP, SCATTER_GAP, cols);
      const start = blocked ? Math.min(spanMid - grid.crossExtent / 2, crossHi - grid.crossExtent) : spanMid - grid.crossExtent / 2;
      const width = Math.max(bounds.crossHi, start + grid.crossExtent) - Math.min(bounds.crossLo, start);
      const far = upstream ? [edge - grid.mainExtent, bounds.mainHi] : [bounds.mainLo, Math.max(bounds.mainHi, edge + grid.mainExtent)];
      const height = far[1] - far[0];
      const score = [Math.max(width, height), width * height];
      if (!best || score[0] < best.score[0] - 0.5 || (Math.abs(score[0] - best.score[0]) <= 0.5 && score[1] < best.score[1])) {
        best = { grid, start, score };
      }
    }
    const { grid, start } = best;
    items.forEach((node, i) => {
      const { main, cross } = grid.slot(i);
      put(node, upstream ? edge - main : edge + main, start + cross);
    });
    if (upstream) bounds.mainLo = edge - grid.mainExtent;
    else bounds.mainHi = Math.max(bounds.mainHi, edge + grid.mainExtent);
    bounds.crossLo = Math.min(bounds.crossLo, start);
    bounds.crossHi = Math.max(bounds.crossHi, start + grid.crossExtent);
  };
  placeEnd(prioritized, true);
  placeEnd(rest, false);

  return out;
}
