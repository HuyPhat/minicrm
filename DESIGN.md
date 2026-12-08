---
name: minicrm
description: An index card on a desk, for a small sales team keeping its contacts.
colors:
  ballpoint: "#1f4fbf"
  margin-red: "#b3302a"
  desk: "#e7ecef"
  card: "#ffffff"
  ink: "#182430"
  feint-rule: "#bfd3e6"
  muted-ink: "color-mix(in srgb, #182430 72%, #ffffff)"
  field-line: "color-mix(in srgb, #1f4fbf 60%, #bfd3e6)"
  selected-row: "color-mix(in srgb, #1f4fbf 12%, #ffffff)"
  ballpoint-dark: "#8ab0ff"
  margin-red-dark: "#ff8a80"
  desk-dark: "#10171d"
  card-dark: "#1a242e"
  ink-dark: "#e6edf3"
  feint-rule-dark: "#31475c"
  muted-ink-dark: "color-mix(in srgb, #e6edf3 72%, #1a242e)"
  field-line-dark: "color-mix(in srgb, #8ab0ff 60%, #31475c)"
  selected-row-dark: "color-mix(in srgb, #8ab0ff 12%, #1a242e)"
typography:
  display:
    fontFamily: "Charter, 'Iowan Old Style', 'Sitka Text', Cambria, serif"
    fontSize: "2.074rem"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "Charter, 'Iowan Old Style', 'Sitka Text', Cambria, serif"
    fontSize: "1.2rem"
    fontWeight: 700
    lineHeight: 1.3
  record-name:
    fontFamily: "Charter, 'Iowan Old Style', 'Sitka Text', Cambria, serif"
    fontSize: "1.05rem"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: "'Avenir Next', Avenir, 'Segoe UI', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Avenir Next', Avenir, 'Segoe UI', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.5
rounded:
  sm: "4px"
spacing:
  xs: "0.25rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.25rem"
  xl: "1.5rem"
  2xl: "2rem"
  3xl: "2.5rem"
components:
  button-primary:
    backgroundColor: "{colors.ballpoint}"
    textColor: "{colors.card}"
    rounded: "{rounded.sm}"
    padding: "0.5rem 1.25rem"
    height: "2.75rem"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ballpoint}"
    rounded: "{rounded.sm}"
    padding: "0.5rem 1.25rem"
    height: "2.75rem"
  button-row:
    backgroundColor: "transparent"
    textColor: "{colors.ballpoint}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.25rem 0.75rem"
    height: "2.75rem"
  input:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: "0.25rem 0"
    height: "2.75rem"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "{spacing.lg}"
    width: "19rem"
  alert:
    backgroundColor: "{colors.card}"
    textColor: "{colors.margin-red}"
    rounded: "{rounded.sm}"
    padding: "0.75rem 1rem"
  table-row-selected:
    backgroundColor: "{colors.selected-row}"
    textColor: "{colors.ink}"
    padding: "{spacing.sm}"
---

# Design System: minicrm

## Overview

**Creative North Star: "The Index Card"**

One card is in your hand and the rest of the file lies quietly on the desk. The form is that card: a white surface with a red header rule and ruled lines to write on. The contact list sits beside it, plain and scannable, and only marks the row whose card is pulled out.

The mood is quiet, plain and tactile, like paper and pen. Nothing competes with the data. Gradients, shadows and dashboard decoration are rejected.

**Key Characteristics:**
- Serif for headings and people's names, sans for everything you operate.
- Flat surfaces separated by colour and 1px lines.
- One solid blue action per card.
- Light and dark follow the system setting.

## Colors

A stationery palette: ballpoint blue and margin red on cool paper.

### Primary
- **Ballpoint** (`ballpoint`): everything you can act on: the solid action, outlined buttons, focus rings, input lines (as `field-line`) and the selected row (as `selected-row`).

### Secondary
- **Margin Red** (`margin-red`): the card's header rule and errors.

### Neutral
- **Desk** (`desk`): the page behind everything.
- **Card** (`card`): the form, the list and the alert. Also the text colour on a solid Ballpoint button.
- **Ink** (`ink`): body text, headings and names.
- **Muted Ink** (`muted-ink`): field labels, column headings, and loading or empty messages.
- **Feint Rule** (`feint-rule`): card and list borders and row dividers. It is decorative; never use it as the only edge of a control.

Each colour has a `-dark` counterpart that takes the same role when the system prefers dark.

### Named Rules
**The Margin Red Rule.** Red is only the card's header rule and errors. It never decorates and never marks a button.

## Typography

**Display Font:** Charter (with Iowan Old Style, Sitka Text, Cambria, serif)
**Body Font:** Avenir Next (with Avenir, Segoe UI, system-ui, sans-serif)

**Character:** A bookish serif for what was written down, a clean sans for the controls around it. Both are installed system fonts, so nothing is downloaded and the exact face varies by platform.

### Hierarchy
- **Display** (700, 2.074rem, 1.2): the page title.
- **Title** (700, 1.2rem, 1.3): the card heading. It may wrap anywhere, so a long name never overflows.
- **Record name** (700, 1.05rem, 1.5): a contact's name in the list.
- **Body** (400, 1rem, 1.5): inputs, table cells and messages.
- **Label** (600, 0.875rem, 1.5): field labels and column headings in Muted Ink, and the row button.

### Named Rules
**The Written Name Rule.** The serif is for page headings and people's names. Buttons, labels and fields stay in the sans.

## Layout

A two-column desk: a 19rem card beside a list that takes the rest, centred at up to 74rem, with 2.5rem above and below and 1.25rem at the sides. Columns are separated by 2rem and stacked items by 1.5rem. The page title and any alert span both columns.

At 52rem and below, the columns stack with the card first, and vertical padding drops to 1.5rem.

The table keeps a minimum width of 36rem and scrolls sideways inside its own container when space runs out. Its last column stays pinned to the right at every width, so the row action is always reachable. The page itself never scrolls sideways.

Buttons and inputs are at least 2.75rem tall.

## Elevation & Depth

The system is flat. There are no shadows. Depth comes from the Card surface against the Desk, 1px Feint Rule borders, and a pale Ballpoint tint for the selected row.

### Named Rules
**The Flat Desk Rule.** No shadows, including on screens not built yet. Separate things with surface colour and borders.

## Shapes

Corners are barely eased (4px) on cards, lists, alerts and buttons. Inputs have no box at all, only a bottom line. Lines are 1px; the two heavier 2px lines are the card's red header rule and an invalid field.

## Components

Plain and form-like: you write on lines and press simple rectangles.

### Buttons
- **Shape:** 4px corners, 1px Ballpoint border, weight 600, at least 2.75rem tall.
- **Primary:** solid Ballpoint with Card-coloured text. The card's submit action.
- **Secondary:** transparent with Ballpoint text, for Cancel.
- **Row:** the secondary style in label size with tighter padding, for Edit in the list.
- **Focus:** 2px Ballpoint outline, offset 2px.
- **Disabled:** half opacity and a default cursor, used while a save is in flight.
- **Hover:** no hover treatment yet.

### Cards / Containers
- **Corner Style:** 4px.
- **Background:** Card.
- **Shadow Strategy:** none; see Elevation & Depth.
- **Border:** 1px Feint Rule.
- **Internal Padding:** 1.25rem, with 1rem between fields.

### Inputs / Fields
- **Style:** label above, transparent background, a 1px bottom line in Field Line.
- **Focus:** the same Ballpoint outline as buttons.
- **Error:** the bottom line becomes 2px Margin Red, with the server's message below in Margin Red at 0.875rem.

### Alert
A Card box with a 1px Margin Red border and Margin Red text, spanning the page above the columns.

### Contact table
Muted label headings, 0.75rem cell padding, Feint Rule row dividers and none under the last row. Names use the record-name style; a missing detail shows a dash. The row being edited is tinted `selected-row`. Loading, empty and failed states replace the table with one Muted Ink message.

### Index card form (signature)
The card heading sits above a 2px Margin Red rule that runs edge to edge. The heading says whose card it is: "New contact", or "Editing" and the name.

## Do's and Don'ts

### Do:
- **Do** keep one solid Ballpoint button per card; everything else is outlined.
- **Do** use the serif for page headings and people's names only.
- **Do** keep text at 4.5:1 or better and control edges at 3:1, in light and dark.
- **Do** give every control a visible focus outline and at least 2.75rem of height.
- **Do** say what is happening in words when a list is loading, empty or failed.

### Don't:
- **Don't** use shadows or gradients.
- **Don't** add dashboard decoration that carries no data.
- **Don't** use Margin Red for anything but the card's header rule and errors.
- **Don't** box the inputs; they are lines to write on.
