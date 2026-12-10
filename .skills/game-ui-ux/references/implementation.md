# Implementation Notes

The design rules don't change when building; they move into the code. Deliver working UI with a short note of assumptions, not a spec document.

## Tokens become a theme

Define every token from SKILL.md §3 once and reference it everywhere. Hard-coded colours scattered across screens are how "Style Without System" happens.

| Platform | Where tokens live |
| --- | --- |
| HTML/CSS, React | CSS custom properties on `:root`, used via `var(--accent)`. Dark and light variants only if the game has them. |
| Unity UI Toolkit | USS custom properties (`--accent`) in a theme stylesheet |
| Unity uGUI | A ScriptableObject theme read by small styling components |
| Godot 4 | A project-wide Theme resource, with type variations for button and panel roles |
| Unreal | UMG style assets or Common UI styles, defined once and reused |

## Shapes that survive text scaling

- **No fixed widths:** never size a shaped frame to fit the current text.
  - CSS: padding plus `clip-path` on a content-sized element (`width: fit-content`).
  - Godot: Containers with a NinePatchRect or StyleBoxTexture.
  - Unity UI Toolkit: flex layout with 9-slice backgrounds.
- **Stress test:** text at 200% and a long translated string (German is a good test).

## Focus and input

- **Controller and keyboard navigation:** explicit and in layout order.
  - Godot: `focus_neighbor_*` and `grab_focus()` on screen open.
  - Unity: Navigation settings, plus a default selected element per screen.
  - Unreal: Common UI handles much of input routing and platform prompts.
  - Web: tab order, arrow-key handlers for grids, and visible `:focus-visible` styles.
- **Default focus:** every screen sets it on the most common action (SKILL.md §2.2).
- **Prompt swapping:** track the last-used input device and swap button prompts the moment it changes.

## Motion

- **Central constants:** one easing family and the durations (press ~80 ms, transitions under ~300 ms) as named constants.
- **Reduced motion:** reads a single setting. On the web, also honour `prefers-reduced-motion`.
- **Ceremony timing:** commit results before playing the animation, so "skip" just jumps to the end state.

## Safe areas

Read the platform safe area and inset edge UI:

| Platform | API |
| --- | --- |
| Web | `env(safe-area-inset-*)` |
| Unity | `Screen.safeArea` |
| Godot | `DisplayServer.get_display_safe_area()` |
| Console | Overscan margins |

## States

Build every screen with its populated, empty, locked, loading, failure, and offline states from the start. Mock data should include the empty and the overflowing case.
