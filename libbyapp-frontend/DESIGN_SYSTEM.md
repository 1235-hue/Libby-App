# LibbyApp design system

## Direction

A calm, discovery-led reading experience: deep evergreen surfaces, soft natural highlights, editorial serif titles, and compact sans-serif utility text. The interface borrows familiar content-shelf and persistent-navigation patterns while using original LibbyApp branding and content.

## Tokens

The source tokens live at the top of `src/styles.css`:

- Main background: `#0e100f`
- Surface: `#151816`
- Elevated surface: `#1b1f1c`
- Primary text: `#f3f5f2`
- Secondary text: `#9da69f`
- Accent: `#c4ee76`
- Reader theme variables are scoped to `.reader-dark`, `.reader-light`, and `.reader-sepia`

## Components and behavior

- Desktop: left navigation, central content, contextual reading rail, and persistent mini reader
- Mobile: collapsible navigation, touch-sized bottom navigation, swipeable content shelves, and full-width reading
- Publication, author, and playlist cards share spacing, corner, typography, and action patterns
- Focus states are visible; motion is reduced when the system requests reduced motion

The current design is implemented with CSS tokens and reusable React components. Tailwind is available for future utility styling.
