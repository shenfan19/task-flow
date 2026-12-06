# Filters, profiles and style

![Showing only the dev tag in Filters, saving the setup as a new profile, and switching between profiles](../images/filters-profiles.gif)

## Filters

In the **Filters** card, choose which tasks the graph shows. The settings are kept between sessions.

- Show tasks: a task shows when it fits any ticked box.
  - With a relation: tasks with a dependency link either way. Ticked by default.
  - With an id: tasks that have an id field.
  - With a priority: tasks with any priority from Highest to Lowest.
  - Dated within N days: tasks with a scheduled, start or due date from today to N days ahead, 7 by default. An unfinished task whose date has passed counts too. Tasks in daily notes count by the date in the file name once the Tasks setting **Use filename as Scheduled date for undated tasks** is on.
  - All other tasks: the tasks that fit none of the ticked boxes, so with it ticked every task shows. With more than 100 tasks, the first time you tick it each day asks for a confirmation, because drawing every task can be slow.
- Keywords: separated by commas and matched in the task text and tags, in any case, such as `archived on`. They are also matched in the id and the dates, but not in `[dependsOn:: ]` or the priority, which has its own filter.
- Tags, priority and folders: tick the ones you want, then choose **Include** to show only those tasks or **Exclude** to hide them.
- Folders: the **Directory Path** section is folded; click its title to open it. While folded, the title shows Include or Exclude and how many folders are ticked.
- Status: near the end of the panel, above **Show tasks**.

With **Include** and keywords, a task is shown if its text or tags contain any of them.

## Profiles

A profile keeps the Filters, View and Style together. Pick one in the **Profile** row to switch all three at once.

- Save: stores the current settings in the selected profile.
- New…: saves them as a new profile.
- Star: a `*` after the name means the settings changed since the last save.
- Default: always there and cannot be deleted.

Switching to a profile with another layout direction, link type, date axis or lane setting lays the graph out again. Node positions, the pan and zoom, highlights and focus belong to the view, not to a profile, so all profiles share them.

## Style

In the **Style** card, you can set:

- Colors: the border, highlight and text colors.
- Nodes: the font size and background of every node, and a font size and background of their own for the tasks of each priority from Highest to Lowest. A new install starts with sizes 24, 20, 16, 12 and 8 from Highest to Lowest, red backgrounds for the high priorities, yellow for Medium and green for the low ones, and 12 on white for a task with no priority. A style you have already saved keeps its own values.
- Links: drag **Line width** and **Arrow size** to size them.
- Text: render task text as Markdown, and show tags as chips with automatic colors.
- Id: turn on **Show id** to show a task's id field as a small chip under its text, before the tags. It is off by default.
- Task format: choose Tasks emoji or Dataview for the fields this plugin adds to a task line, which are the id and dependencies when you link tasks, the new task when you drag onto empty canvas, a changed id and a priority on a line that has none. A field already on a line keeps its own style. The setting describes your notes, so every profile shares it. Until you choose, it follows the format the Tasks plugin is set to.
- Link counts: turn on **Show link counts**. Each node then shows `depend N`, the number of tasks it depends on, where its arrows come in, and `next N`, the number of tasks that depend on it, where they go out. Every link is counted, whether or not the filters show the task at its other end. It is off by default.

Back to the [manual](index.md).
