# `<autocomplete-input>`

This custom element implements an autocomplete (aka combobox) input as a form associated custom element. As a form associated element, it will "quack" just like a real input when added to a form: it will use its `name` attribute to populate the `FormData` of its surrounding form element.

## Motivation

Existing solutions generally expect to manage and filter their own list of options, which is problematic for applications that wish to manage this process from outside the element (e.g. server side).

This element does *not* fetch its own list of elements or do filtering based on the input value. Instead, it relies on the surrounding application to provide the current set of options and emits events based on user interaction. This makes it a good fit with event-oriented backends such as [LiveView](https://hexdocs.pm/phoenix_live_view/Phoenix.LiveView.html) or [LiveState](https://github.com/launchscout/live_state).

The component is a pure behavior layer — it does no rendering of its own. You provide pre-styled child elements using `slot=""` attributes, and the component attaches combobox navigation, state management, and form association to them. This makes it straightforward to style with any CSS framework (Tailwind, DaisyUI, etc.).

## Installation

```
npm install @launchscout/autocomplete-input
```

## Usage

Provide two child elements with `slot` attributes. The component manages list visibility and attaches keyboard/combobox behavior:

```html
<autocomplete-input name="organization_id">
  <!-- Always-visible search input; opens the dropdown on focus -->
  <input slot="input" placeholder="Search…" class="input input-bordered w-full" />

  <!-- Dropdown list; shown when open, hidden when closed -->
  <ul slot="list" class="menu bg-base-100 rounded-box shadow-lg absolute w-full mt-1 z-10">
    <li role="option" data-value="1" data-label="Acme Corp"><a>Acme Corp</a></li>
    <li role="option" data-value="2" data-label="Globex"><a>Globex</a></li>
  </ul>
</autocomplete-input>
```

The component:
- Opens the dropdown on `focus` of `[slot="input"]`
- Closes on `Escape`, `focusout`, or after a commit
- Sets the input's value to the committed option's label after selection
- Styles the focused option via `aria-selected="true"` (set by `@github/combobox-nav`):

```css
autocomplete-input [aria-selected="true"] {
  background-color: var(--color-base-200);
}
```

## Events

- `autocomplete-open` — fired when the input is focused and the dropdown opens
  - `detail.name` — value of the `name` attribute
- `autocomplete-search` — fired when the input value changes and meets `min-length`, debounced
  - `detail.name` — value of the `name` attribute
  - `detail.query` — current search string
- `autocomplete-commit` — fired when an option is selected (click, Enter, or Tab)
  - `detail.name` — value of the `name` attribute
  - `detail.value` — `data-value` of the selected `<li>`
  - any other `data-*` attributes on the selected `<li>` are spread into `detail`
- `autocomplete-close` — fired when the dropdown closes (Escape, focusout, or commit)
  - `detail.name` — value of the `name` attribute

## Attributes

- `name` — required; sets the `FormData` key (same as any form input)
- `value` — initial value used to populate the associated form's `FormData`
- `debounce` — debounce delay in ms before firing `autocomplete-search` (default: 300)
- `min-length` — minimum character count to trigger a search (default: 3)
- `open` — when present, the dropdown starts open

## List options

Each `<li>` inside `[slot="list"]` must have `role="option"`. Use `data-value` for the committed value and `data-label` for the label shown in the input after selection (falls back to the element's text content if omitted). Any other `data-*` attributes are forwarded in the `autocomplete-commit` event detail.

```html
<li role="option" data-value="42" data-label="Acme Corp"><a>Acme Corp</a></li>
```

## Credits

The excellent [@github/combobox-nav](https://github.com/github/combobox-nav) provides keyboard navigation and ARIA management for the list of options.
