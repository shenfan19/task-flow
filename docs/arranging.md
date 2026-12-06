# Arranging the graph

![Dragging three tasks out of place, clicking Layout to put them back, then turning on the date axis](../images/layout-date-axis.gif)

## Drag and Layout

Drag nodes freely and their positions are remembered. **Layout** arranges everything in the chosen direction, with curved, straight or stepped arrows, and then fits the whole graph on screen. Layout runs only when you ask for it, so it never fights a node you just moved. Changing the direction, lanes or date axis in **View** re-arranges too, but keeps the zoom.

**Overview** zooms and centers the whole graph and moves no node, for when nodes were dragged by hand and only the view needs fitting. The two buttons are the first row of the panel, before **Reset**. When the panel is folded, **Layout** and **Overview** stay beside the ⚙ icon. The commands **Tasks Flowchart: Layout, arrange and fit the graph in the view** and **Tasks Flowchart: Overview, fit the graph in the view** (a fit without re-arranging) can be given hotkeys in **Settings → Hotkeys**.

The direction, the arrow type and the other arranging options are in the **View** card. The steps Layout takes, and which links it can and cannot keep straight, are in [How Layout arranges nodes](layout_stability.md).

## Tasks with no link

A task with no link on the graph, such as one shown by a **Show tasks** box in Filters, is set outside the linked tasks instead of in among them, on a side that depends on what it carries. A date comes first, then a priority: a task with both counts as dated. A task that shows up with no saved position is set the same way at once, so it does not land on top of the graph.

- Date: a task with a scheduled, start or due date goes beside the graph. The tasks of one date form a block of rows and columns, close to square, so a busy day takes an area of its own instead of one long row. The blocks follow one another in date order along the flow direction and never overlap.
- Priority: a task with a priority and no date goes upstream, before the start of the flow, the highest priority nearest the graph.
- Other: a task with neither, such as one with only an id, goes downstream, after the end of the flow.
- Upstream and downstream blocks: each spreads across the width of the graph before it starts a new row. Of all the ways to break it into rows, Layout takes the one that leaves the whole drawing with the shortest long side, then the smallest area, so the graph fits the view at the largest zoom. Below a wide graph six tasks make one row; beside a narrow one they make a block a little wider than the graph.
- Date axis: a dated task with no link stays at its date, in its date's block beside the linked tasks. The block may reach a little before and after the date's line, and the axis makes room for it so that it does not run into the next date.
- Lanes: with lanes on, every task goes to its lane, linked or not.

## Align

**Align** in **View**, below **Link**, sets where a chain shorter than the longest sits along the flow. Take a chain of four tasks and a separate chain of two, top to bottom:

| Align | The chain of two | Suits |
|---|---|---|
| Start, the default | levels 1 and 2, beside the start of the long chain | seeing what can begin now |
| End | levels 3 and 4, beside its end | seeing what finishes last, planning back from a deadline |
| Center | levels 2 and 3, in the middle | a balanced picture |
| Stretch | first task on level 1, last on level 4, the tasks between spread evenly | every chain running from the same top to the same bottom |

The same choice applies to the loose ends of a branch inside one group. A short tree that joins a long chain in the middle sits at the join whatever the choice, since the link fixes it there, but its own branches before and after the join move:

- Start: the branch leading into the join begins on the first level, with a long link down to the join.
- End: the branch leading out of the join ends on the last level.
- Center and Stretch: links as short as they can be, so both branches stay next to the join.

On the date axis a dated task keeps the level of its date, and Align moves only the undated tasks and the groups with no date. Changing Align arranges the graph again and keeps the zoom.

## Across

**Across**, below **Align**, sets how the linked tasks are placed sideways once their levels are fixed. The dates and **Align** decide the levels, so a task can end up on a level the layout engine did not plan it for. The other three choices place the tasks for the real levels.

| Across | How | Suits |
|---|---|---|
| Brandes–Köpf, the default | the layout engine's own places, each task lined up with its neighbors for the engine's levels, pushed apart only where they touch | no date axis and **Align** at Start, where the engine's levels are the real ones; with dates a task can reach far sideways |
| Short links | each task drawn to the average place of the tasks it links to, level by level, downwards, upwards and both, a few times over | the shortest sideways links overall and the fewest crossings |
| Median | the same toward the middle one of the tasks it links to | short links that stay in line: one far link does not pull a task aside |
| Chain columns | the longest chain first, then the longest of the rest, each lined up in one column, levels spread where columns would touch | chains you read top to bottom as straight lines, at the cost of more slanted branch links |

Whatever the choice, the groups of linked tasks are then set side by side again, each as close to the others as its own levels allow, so a short chain on its own sits next to the main graph instead of far off to one side.

Changing Across arranges the graph again and keeps the zoom.

## Zoom out

The canvas zooms out to 2% so that a large graph fits on screen. Below 30% the task text and tags are hidden and only each node's size and color remain.

## Date axis

On by default, and turned off in **View**. Each task is placed by one date, which is the done date of a finished task, otherwise its due date, then its scheduled date, then its start date.

- Same date: tasks sharing a date line up on one level.
- Undated tasks: they fall between their neighbors.
- Ruler: it marks each task's date and stretches with the tasks in between, so a crowded week takes more room than an empty month.
- Today: a red line marks today.
- Backward link: a red arrow marks a task dated before one it depends on.
- Dragging: dated nodes can only be dragged sideways, because their place along the flow is their date.

A changed date moves the node at the next **Layout**.

## Separate links

Off by default, and turned on in **View**. When a task sits on or close to the straight line of a longer link, as b does between a and c with the links a to b, b to c and a to c, the three links lie on top of each other and the direction of the flow is hard to read. With this on, **Layout** moves such a task sideways, to about a third of its width from the long link, away from other nodes.

Only tasks that have a link of their own along that line are moved. A link that merely passes behind a task, or runs diagonally well clear of the others, is left as it is. Dragging a task back puts the links on top of each other again until the next **Layout**.

Back to the [manual](index.md).
