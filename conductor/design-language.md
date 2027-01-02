# Design Language

> What holds now for LC Boardroom (`boardroom/web`), at most 80 lines. Work goes into tracks, not listed here.

## Standard first
- Use the ordinary web conventions: a top bar, one menu, drop-downs, lists as rows. Do not invent a layout where a common one exists.
- One thing per page. What a person does rarely goes in the menu or on its own page, not on the first page.
- Phone first: every page fits 375px with no sideways scroll.

## Top bar (every page)
- Left: the LaneConductor mark (36px, rounded, without its wordmark), then the name "LC Boardroom". Both lead to the start.
- Right: the active repository drop-down (on pages that do not list them), sign-in (signed out), and the menu button.
- On a phone the drop-down has a line of its own, and sign-in reads "Sign in".
- Never a large logo or the wordmark picture in the interface.

## Menu
- Signed in as, Active repositories, Manage repositories, See a demo, Install the app, Sign out.
- Terms and the GitHub link stay in the footer.

## Pages
- Signed out: what it is, sign-in, the picture of the office, and a public repository by name. No repository lists.
- Signed in: the active repositories, and a link to manage them.
- Manage (`/?manage`): the active ones with Remove, all the others with "Make active", and adding one by name.

## Components
- Lists: a card with a border and rounded corners, one row each, a line between rows. The row opens; actions sit at its end.
- Buttons: at most one main action in a view (lamp fill). Others are outlined. A rare action is underlined text.
- Bar buttons are 44px high. Every control shows a clear focus outline. Pop-ups close with Escape and a press outside.
- Names of actions are the same everywhere: "Make active", "Remove", "Manage repositories".
- Work for Claude is handed over with a copy button, never a link that opens Claude or a wall of text.

## Colour and type
Values live in `boardroom/web/tailwind.config.js` and `boardroom/web/src/index.css`; use the names, not new colours.

| Name | Use |
|------|-----|
| `ground`, `card`, `ink` | page, surfaces, text; each has a light and a dark value |
| `lamp`, `lampEdge` | the main action and its edge |
| `night` | text on `lamp` or on a picture |

- Typeface: Schibsted Grotesk, one family. Page headings extrabold 24px; body 17px.

## The office
The rooms, boards and meeting keep their game-like drawing. The bar, menus, lists and forms around them stay plain.

## Decisions
- 2027-01-02: a standard top bar, menu and list rows replace controls spread over the page, because the owner found it had no structure.
- 2027-01-02: the small mark sits left of the name, because the large logo with its wordmark looked out of place.
