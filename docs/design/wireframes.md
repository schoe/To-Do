# Approved wireframes

The mobile look comes from `mobile-reference.png.png`. The tablet and desktop layouts below were proposed
and approved before the UI was built (SPEC 7.5), then updated when the Completed tile was added. They show
layout, not exact spacing or colors; tokens are in SPEC 7.7 and `frontend/src/styles.css`.

## Mobile (< 640px)

```
┌──────────────────────────────┐
│ Hello, Jack ✎      [Lists ›] │
│ You have work today          │
│ ┌────────────┐┌────────────┐ │
│ │◷ Today   6 ││◷ Sched.  5 │ │
│ └────────────┘└────────────┘ │
│ ┌────────────┐┌────────────┐ │
│ │⟳ All    14 ││◔ Overdue 3 │ │
│ └────────────┘└────────────┘ │
│ ┌──────────────────────────┐ │
│ │✓ Completed             9 │ │  ← spans the full width
│ └──────────────────────────┘ │
│ Today's Task                 │
│ ┌──────────────────────────┐ │
│ │ ○ 📅 Today ⏱ 4:50 PM   ⋯ │ │
│ │   Project retrospective  │ │
│ └──────────────────────────┘ │
│                         (+)  │  ← floating button opens a bottom sheet
└──────────────────────────────┘
/lists on mobile: back arrow + "All Task List", stacked overlapping list cards (as in the design)
```

## Tablet (640–1024px)

```
┌────────────────────────────────────────────────────┐
│ Hello, Jack ✎                            [Lists ›] │
│ You have work today                                │
│ ┌──────────┐┌──────────┐┌──────────┐┌──────────┐   │
│ │◷ Today  6││◷ Sched. 5││⟳ All   14││◔ Overdue3│   │
│ └──────────┘└──────────┘└──────────┘└──────────┘   │
│ ┌────────────────────────────────────────────────┐ │
│ │✓ Completed                                   9 │ │  ← spans the full width
│ └────────────────────────────────────────────────┘ │
│ Today's Task                                       │
│ ┌────────────────────────────────────────────────┐ │
│ │ ○  📅 Today ⏱ 4:50 PM                       ⋯ │ │
│ │    Project retrospective                       │ │
│ └────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────┐ │
│ │ ○  📅 Today ⏱ 6:00 PM                       ⋯ │ │
│ │    Shop for groceries                          │ │
│ │    ☐ Pick up bag  ☐ Rice  ☐ Meat               │ │
│ │    + Add Sub-Task                              │ │
│ └────────────────────────────────────────────────┘ │
│                                              (+)   │  ← floating button opens a modal
└────────────────────────────────────────────────────┘
/lists on tablet: back arrow + "All Task List", list cards in a 2-column grid, "+ New list" card last
```

## Desktop (> 1024px)

The sidebar is always visible, so there is no back arrow and no "Lists ›" button.
On wide screens the sidebar and main area are one centered block, at most sidebar + ~800px wide
(see `desktop-reference.png`).

```
┌──────────────────────┬─────────────────────────────────────────────────┐
│ Hello, Jack ✎        │   Today's Task                    [+ Add task]  │
│ You have work today  │   ┌─────────────────────────────────────────┐   │
│ ┌────────┐┌────────┐ │   │ ○  📅 Today ⏱ 4:50 PM                ⋯ │   │
│ │Today  6││Sched. 5│ │   │    Project retrospective                │   │
│ └────────┘└────────┘ │   └─────────────────────────────────────────┘   │
│ ┌────────┐┌────────┐ │   ┌─────────────────────────────────────────┐   │
│ │All   14││Overdue3│ │   │ ○  📅 Yesterday ⏱ 10:30 PM (red)     ⋯ │   │
│ └────────┘└────────┘ │   │    Read book                            │   │
│ ┌──────────────────┐ │   └─────────────────────────────────────────┘   │
│ │Completed       9 │ │        (main area: max ~800px, centered)        │
│ └──────────────────┘ │                                                 │
│ MY LISTS             │                                                 │
│ ● Grocery     7/15   │                                                 │
│ ● Educational 2/6    │                                                 │
│ ● Work        12/14  │                                                 │
│ + New list           │                                                 │
│ All lists ›          │                                                 │
└──────────────────────┴─────────────────────────────────────────────────┘
/lists       → same sidebar; main area is a 3-column grid of list cards
/lists/:id   → same sidebar; main area shows the list name, color and its tasks (open first, then completed)
Add/Edit     → centered modal (~520px) on desktop; bottom sheet on mobile
```

## Decisions made with these layouts

1. **Getting to Lists on phone and tablet:** a "Lists ›" button in the header, where the design's two
   top-right icons were (those icons are out of scope).
2. **Tile click:** filters the task list and changes its heading ("Today's Task", "Scheduled", "All Tasks",
   "Overdue", "Completed"). The selected tile gets an outline.
3. **Sidebar list rows** show completed/total counts, like "7/15". The open list is highlighted.
4. **Completed tile:** under All and Overdue, spanning the whole tile grid, at every width.
5. **Greeting name:** asked once in a popup ("Not now" leaves "Hello there"). Only the first name is shown.
   The greeting and its pencil (✎) are one button that reopens the popup; a long name is cut off with "…".
