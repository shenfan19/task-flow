# Tasks Flowchart

[![Obsidian plugin](https://img.shields.io/badge/Obsidian-plugin-7C3AED?logo=obsidian&logoColor=white)](https://community.obsidian.md/plugins/task-flow)
[![Downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fcommunity.obsidian.md%2Fapi%2Fv1%2Fplugins%2Ftask-flow&query=%24.downloads&label=downloads&logo=obsidian&logoColor=white&color=7C3AED)](https://community.obsidian.md/plugins/task-flow)
[![Latest release](https://img.shields.io/github/v/release/shenfan19/task-flow?sort=semver)](https://github.com/shenfan19/task-flow/releases/latest)
[![Minimum Obsidian version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fshenfan19%2Ftask-flow%2Fmain%2Fmanifest.json&query=%24.minAppVersion&label=min%20Obsidian&color=blue)](https://github.com/shenfan19/task-flow/blob/main/manifest.json)
[![License](https://img.shields.io/github/license/shenfan19/task-flow)](https://github.com/shenfan19/task-flow/blob/main/LICENSE)

**Tasks Flowchart** is a plugin for [Obsidian](https://obsidian.md) that draws your [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) as a flowchart. Follow the flow of work along dependency chains, spot the tasks holding others up, and link or create tasks by dragging. Every link is saved as a field on the task line in your note.

**Install:** search **Tasks Flowchart** under **Settings → Community plugins → Browse**, or [add it to Obsidian from the community page](https://community.obsidian.md/plugins/task-flow).

[中文说明](https://github.com/shenfan19/task-flow/blob/main/README_zh.md)

**Drag onto another task to link them. Drag onto empty canvas to create a task, downstream if you start from the bottom and upstream if you start from the top.**

![Linking two tasks by dragging, creating a task that depends on one by dragging down onto empty canvas, creating a task that one depends on by dragging up, then clicking Layout](images/link-and-create.gif)

**Layout puts every task in order, and the date axis stretches the flow along real dates.**

![Dragging three tasks out of place, clicking Layout to put them back, then turning on the date axis to place each task by its date along a ruler](images/layout-date-axis.gif)

**Group tasks by tag, note or priority into lanes.**

![Grouping tasks by tag, switching the lane order to soft pull, grouping by priority, then turning lanes off](images/lanes.gif)

## Why Tasks Flowchart

- **Your plan lives in your notes.** Every node is a task line in your notes and every arrow is a field on that line. There is no database and no hidden file format, so the plan works in any editor, with git and sync, with Dataview and the Tasks plugin's own queries, and it is all still there if you uninstall Tasks Flowchart.
- **See which tasks hold others up.** Upstream tasks come before the tasks that wait on them, and a task with nothing left above it is one you can start now.

Three lines like these become three connected nodes:

```markdown
- [ ] Write copy  [id:: copy]
- [ ] Design mockups  [id:: design]
- [ ] Build pages  [dependsOn:: design,copy]
```

## Getting started

1. Install and enable the [Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) plugin. Tasks Flowchart reads ids and dependencies in either of its formats, the emoji format `🆔` and `⛔` or the Dataview format `[id:: ]` and `[dependsOn:: ]`, and writes the one you pick under **Task format** in **Style**.
2. Install Tasks Flowchart from **Settings → Community plugins → Browse**, or from its [community page](https://community.obsidian.md/plugins/task-flow). To install manually, copy `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/shenfan19/task-flow/releases/latest) into `<your-vault>/.obsidian/plugins/task-flow/`.
3. Click **Open tasks flowchart** in the left ribbon, or run **Tasks Flowchart: Open flowchart**. Click **Layout** at the top left.
4. New to linking tasks? Click **Create sample note** on the empty canvas, or run **Tasks Flowchart: Create sample note**, for a small linked plan to try things on.

The controls are in one panel at the top left of the view. Drag its top bar to move it, and click **–** at the left of the bar to fold it into a ⚙ icon; the position is remembered. The first row is the **Layout**, **Overview** and **Reset** buttons, and a folded panel keeps **Layout** and **Overview** next to the ⚙ icon. **Overview** zooms and centers the whole graph without moving any node. Below them is the **Profile** row. The other settings live in the folded cards under it, **View**, **Filters** and **Style**; click a card's title to open it.

## What you can do

Each item links to its page in the [manual](docs/index.md).

- **Link and create**: drag between tasks to link them, onto empty canvas to add a linked task. See [Links and new tasks](docs/links.md).
- **Edit in place**: double-click a task to change its name, dates, priority and tags without leaving the graph. See [Editing tasks](docs/editing.md).
- **Highlight and focus**: mark the tasks that matter, or fade everything but one task's whole chain. See [Highlight and focus](docs/highlight_focus.md).
- **Arrange**: one click of Layout orders the graph, Align sets where a shorter chain sits beside a longer one, Across sets how tasks spread sideways, the date axis places tasks by date, and Separate links keeps overlapping links apart. See [Arranging the graph](docs/arranging.md) and [How Layout arranges nodes](docs/layout_stability.md).
- **Lanes**: group tasks by tag, note or priority. See [Lanes](docs/lanes.md).
- **Filters, profiles and style**: hide what you do not need, save a setup as a profile, and size and color the nodes. See [Filters, profiles and style](docs/filters_profiles_style.md).

## Language

The interface follows Obsidian's language by default, and **Language** at the bottom of the **View** card fixes it instead: English, Simplified Chinese (简体中文), Traditional Chinese (繁體中文), Japanese (日本語), Korean (한국어), German (Deutsch), French (Français), Spanish (Español) and Russian (Русский). None of the translations has been proofread yet, so corrections are welcome as issues or pull requests. Anything without a translation shows in English. To add a language, copy `src/i18n/zh-CN.ts`, translate the values and register it in `src/i18n/index.ts` and in the **Language** list; the manual stays in English.

## Walkthrough video

[![Tasks Flowchart, an under four minute walkthrough on YouTube](https://img.youtube.com/vi/ZlXBRI4P3Xw/maxresdefault.jpg)](https://www.youtube.com/watch?v=ZlXBRI4P3Xw)

[Watch the walkthrough, under four minutes, on YouTube](https://www.youtube.com/watch?v=ZlXBRI4P3Xw)

## Troubleshooting

A task missing from the graph usually has no dependency link, and **Show tasks** in Filters shows only tasks with a relation by default; tick other boxes there to show more. Otherwise check the keyword, status, tag, priority and folder filters, and check that the Tasks plugin indexes the line, which requires the Tasks global filter tag if you set one.

Tasks Flowchart reads ids, dependencies and dates in both formats anywhere on the line, so links survive text that archiving plugins append after them. The Tasks plugin only reads fields at the end of a line, and only in the format it is set to, so its own queries see no id, dependencies or dates on such a task, or on a line that mixes the two formats.

## Feedback

Found a bug or have an idea? Please [open an issue on GitHub](https://github.com/shenfan19/task-flow/issues). For a bug, include your Obsidian and Tasks versions and a few task lines that show the problem.

## Data

Dependencies live only in your notes. Node positions, the pan and zoom of the canvas, filters, profiles, view settings, highlights and focus are saved in `.obsidian/plugins/task-flow/data.json`. Deleting that file resets the layout and settings without touching any task.

## Your notes

Tasks Flowchart edits your notes directly. Linking two tasks adds an id field to one task line and a dependency field to the other, `🆔` and `⛔` or `[id:: ]` and `[dependsOn:: ]` depending on **Task format**, unlinking removes that entry from the dependency list, and dropping a connection on empty canvas inserts a new `- [ ] untitled` line below the task it started from. It changes only the task lines involved and leaves the rest of the note as it is. There is no undo inside the flowchart: Obsidian's own undo works while the note is open in an editor, and the core File recovery plugin keeps snapshots you can go back to. Keep your vault backed up or under version control, such as git or Obsidian Sync version history, before using it on notes that matter.

The plugin is provided as is, without warranty of any kind, as set out in the [MIT license](https://github.com/shenfan19/task-flow/blob/main/LICENSE).

## Development

The project requires Node.js 22 or later. `npm install` and `npm run build` write `main.js`, `manifest.json` and `styles.css` to `dist/`. Releases are built and published by GitHub Actions from a version tag, and the steps are described at the top of `.github/workflows/release.yml`.

## Acknowledgments

This project was developed with AI coding assistance for code generation, automated testing, and documentation.

## License

MIT, see [LICENSE](https://github.com/shenfan19/task-flow/blob/main/LICENSE).
