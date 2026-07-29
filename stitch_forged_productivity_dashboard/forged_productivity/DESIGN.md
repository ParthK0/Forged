---
name: Forged Productivity
colors:
  surface: '#10131a'
  surface-dim: '#10131a'
  surface-bright: '#363941'
  surface-container-lowest: '#0b0e15'
  surface-container-low: '#191b23'
  surface-container: '#1d2027'
  surface-container-high: '#272a31'
  surface-container-highest: '#32353c'
  on-surface: '#e1e2ec'
  on-surface-variant: '#c2c6d6'
  inverse-surface: '#e1e2ec'
  inverse-on-surface: '#2e3038'
  outline: '#8c909f'
  outline-variant: '#424754'
  surface-tint: '#adc6ff'
  primary: '#adc6ff'
  on-primary: '#002e6a'
  primary-container: '#4d8eff'
  on-primary-container: '#00285d'
  inverse-primary: '#005ac2'
  secondary: '#ffb3ad'
  on-secondary: '#68000a'
  secondary-container: '#a40217'
  on-secondary-container: '#ffaea8'
  tertiary: '#4ae176'
  on-tertiary: '#003915'
  tertiary-container: '#00a74b'
  on-tertiary-container: '#003111'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a42'
  on-primary-fixed-variant: '#004395'
  secondary-fixed: '#ffdad7'
  secondary-fixed-dim: '#ffb3ad'
  on-secondary-fixed: '#410004'
  on-secondary-fixed-variant: '#930013'
  tertiary-fixed: '#6bff8f'
  tertiary-fixed-dim: '#4ae176'
  on-tertiary-fixed: '#002109'
  on-tertiary-fixed-variant: '#005321'
  background: '#10131a'
  on-background: '#e1e2ec'
  surface-variant: '#32353c'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '800'
    lineHeight: '1.1'
    letterSpacing: -0.04em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: '1.2'
  stat-xl:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '800'
    lineHeight: '1'
    letterSpacing: -0.02em
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 8px
  sm: 16px
  md: 24px
  lg: 40px
  xl: 64px
  gutter: 24px
  margin: 32px
---

## Brand & Style

The design system is engineered for high-performance individuals who view personal growth as a craft. The aesthetic is "Technological Brutalism refined by Minimalism"—combining a raw, dark environment with hyper-precise, vibrant data visualization. 

The personality is energetic, disciplined, and rewarding. It utilizes a tactile, game-like feedback loop to make productivity feel visceral. The UI should evoke the feeling of a high-end developer tool or a performance sports dashboard: dark, focused, and powerful.

**Key Visual Principles:**
- **High-Energy Contrast:** Dark backgrounds make action-oriented colors pop with near-neon intensity.
- **Tactile Feedback:** Every interaction should feel "weighted" and responsive, using micro-interactions to signal progress.
- **Data-First:** Statistics and progress markers are the primary decorative elements.

## Colors

The palette is anchored by a deep "Obsidian" background that eliminates distractions. Functional colors are assigned to specific life domains to provide immediate cognitive mapping:

- **Background (#0a0a0f):** The void. Used for the lowest level of the UI.
- **Surface (#16161e):** Used for cards, sidebars, and elevated containers.
- **Electric Blue (Study):** Focus, logic, and acquisition of knowledge.
- **Orange-Red (Gym):** Energy, physical exertion, and urgency.
- **Green (Coding):** Success, building, and output.
- **Purple (Career):** Ambition, long-term goals, and status.

Success states should lean into the Green palette, while destructive actions use the Orange-Red palette.

## Typography

The design system relies on **Inter** to maintain a systematic and neutral foundation, allowing the colorful data to take center stage. 

**Usage Guidelines:**
- **Numerical Dominance:** Numbers and statistics should always use "Bold" or "ExtraBold" weights.
- **Stat-XL:** Specifically for streak counters and progress percentages.
- **Uppercase Labels:** Used for section headers and metadata to create a structured, "dashboard" feel.
- **Tight Kerning:** Negative letter spacing is applied to large display text to create a more aggressive, modern appearance.

## Layout & Spacing

This design system utilizes a **Fluid Grid** model with high-density spacing.

- **Grid:** 12-column layout for desktop; 4-column for mobile.
- **Flow Board:** The node-based layout uses a free-form "No Grid" canvas approach where nodes snap to an 8px underlying rhythm.
- **Rhythm:** An 8px base unit is used for all padding and margins to ensure visual harmony.
- **Generous Whitespace:** Despite the "dark" aesthetic, large margins (32px+) are used between major functional blocks to prevent the UI from feeling cluttered.

## Elevation & Depth

Hierarchy is established through **Tonal Layering** and **Luminous Accents** rather than traditional heavy shadows.

- **Level 0:** Base Background (#0a0a0f).
- **Level 1:** Cards and Sidebar (#16161e).
- **Level 2:** Modals and Popovers (#1c1c26) with a 1px subtle border (#2d2d3d).
- **Glow Effects:** Hover states on interactive cards should trigger a soft "Ambient Glow"—a 20px blur shadow using the card's category accent color at 15% opacity.
- **Glassmorphism:** Navigation sidebars should use a slight backdrop blur (12px) when overlaid on the Flow Board to maintain context.

## Shapes

The shape language is consistently "Rounded" to provide a modern, approachable feel that balances the aggressive dark theme.

- **Cards/Containers:** 16px (rounded-lg) for main surface elements.
- **Buttons/Inputs:** 8px (standard) for high-density interaction areas.
- **Nodes:** The Flow Board uses 16px roundedness to make connections feel fluid and organic.
- **Progress Rings:** Use rounded caps on strokes to maintain the soft-geometry aesthetic.

## Components

### Buttons
- **Primary:** High-contrast background (Primary Blue), white text, bold weight.
- **Secondary:** Transparent with a 1px border of the accent color.
- **Interaction:** On click, buttons should scale down slightly (0.98) for a tactile "click" sensation.

### Stats Cards
- Features a **Progress Ring** in the top right.
- Large numerical display (Stat-XL).
- Category-specific accent used for the progress stroke and subtle background tint.

### Task Cards & Streaks
- Left-aligned title with a right-aligned "Streak Counter" pill.
- **Streak Pill:** Background color matches the category accent; text is black/dark-gray for high legibility.

### Flow Board Nodes
- Interactive nodes with "Connectors" on the left and right. 
- Connection lines should use a gradient stroke from the source color to the destination color.

### Sidebar Navigation
- Vertical orientation.
- Active state indicated by a vertical bar and a subtle inner glow of the primary blue.