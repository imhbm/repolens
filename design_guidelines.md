# RepoLens Design Guidelines

## Design Approach

**Selected Framework:** Carbon Design System (IBM) + VS Code Developer Aesthetics

**Rationale:** RepoLens is a developer-focused, information-dense productivity tool requiring exceptional usability for complex workflows. Carbon Design's enterprise-grade patterns for data visualization, forms, and content organization combined with VS Code's familiar developer interface aesthetics provide the optimal foundation. This approach prioritizes efficiency, learnability, and professional consistency over decorative elements.

**Core Principles:**
- Clarity over aesthetics: Every design element must serve function
- Familiar developer patterns: Leverage conventions from IDEs and dev tools
- Progressive disclosure: Complex features revealed when needed
- Immediate feedback: Always show system state and task progress

---

## Typography System

**Font Stack:**
- Primary: 'Inter' via Google Fonts - excellent readability for UI text
- Code/Monospace: 'JetBrains Mono' via Google Fonts - optimized for code display

**Type Scale:**
- Hero/Page Titles: text-4xl (36px), font-semibold
- Section Headers: text-2xl (24px), font-semibold
- Card Titles: text-lg (18px), font-medium
- Body Text: text-base (16px), font-normal
- Small Labels: text-sm (14px), font-medium
- Code Snippets: text-sm (14px), font-mono
- Metadata/Timestamps: text-xs (12px), font-normal

**Text Hierarchy Rules:**
- Use font-weight differentiation (normal/medium/semibold) rather than size alone
- Maintain 1.5-1.6 line height for body text, 1.2 for headings
- Code blocks use 1.4 line-height for optimal scanning
- All-caps sparingly for labels only (text-xs uppercase tracking-wide)

---

## Layout & Spacing System

**Spacing Primitives:** Limit to Tailwind units: **2, 4, 6, 8, 12, 16, 20**

**Application:**
- Component padding: p-4 (cards), p-6 (modals), p-8 (main containers)
- Component gaps: gap-4 (default), gap-6 (sections), gap-8 (major divisions)
- Section margins: mb-8 (within pages), mb-12 (between major sections)
- Icon-text spacing: gap-2
- Form field spacing: space-y-4
- Grid gutters: gap-6

**Container System:**
- Full-width app shell: w-full
- Main content area: max-w-7xl mx-auto px-6
- Reading content: max-w-4xl (documentation viewer)
- Code content: max-w-full (preserves horizontal scroll for wide code)
- Form containers: max-w-2xl

**Grid Patterns:**
- Dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6
- Recent analyses list: Single column with consistent spacing
- File tree: Nested indentation using pl-4 per level
- Settings form: Single column max-w-2xl

---

## Component Library

### Navigation & Shell

**Top Navigation Bar:**
- Sticky header (sticky top-0 z-50)
- Logo/brand: left-aligned, text-xl font-semibold
- Navigation links: horizontal flex gap-8, text-sm font-medium
- Model status indicator: right-aligned badge showing active provider
- Height: h-16 with px-6 horizontal padding

**Sidebar (Analysis Detail Page):**
- Fixed left sidebar: w-64, h-screen overflow-y-auto
- Tab navigation: vertical stack with py-3 px-4 per item
- Active state: border-l-4 indicator
- Icons: 20x20 from Heroicons (outline style)

### Cards & Containers

**Dashboard Upload Card:**
- Border style: border-2 border-dashed rounded-lg
- Padding: p-8
- Drag-drop zone: min-h-48 flex items-center justify-center
- Icon: 64x64 upload icon, text-center below
- CTA button: w-full mt-4

**Analysis Status Card:**
- Solid border: border rounded-lg
- Header: flex justify-between items-start p-4 border-b
- Body: p-4 space-y-2
- Footer: px-4 py-3 border-t flex justify-end gap-2

**Quick Action Cards:**
- Compact design: p-6 border rounded-lg
- Icon top: 24x24 Heroicons
- Title: text-base font-medium mt-4
- Description: text-sm mt-2
- Action button: mt-4 w-full
- Hover: subtle scale transform (scale-105 transition)

### Data Display

**File Tree:**
- Nested list with recursive indentation (pl-4 per level)
- File items: flex items-center gap-2 py-1.5 px-2 rounded
- File icons: 16x16 Heroicons (document, folder)
- Expandable folders: chevron-right/down icons
- Selected state: distinct treatment

**Code Block:**
- Container: rounded-lg overflow-hidden border
- Header bar: px-4 py-2 border-b (filename, copy button)
- Code area: p-4 overflow-x-auto font-mono text-sm
- Line numbers: optional, pl-12 with absolute positioned numbers
- Syntax highlighting: Use Prism.js or Highlight.js via CDN

**Markdown Viewer:**
- Container: prose prose-slate max-w-none
- Headers: Tailwind Typography defaults
- Code inline: px-1.5 py-0.5 rounded font-mono text-sm
- Code blocks: use CodeBlock component
- Links: underline on hover

**Mermaid Diagram View:**
- Full-width canvas: w-full min-h-96
- Toolbar above: flex justify-between items-center px-4 py-2 border-b
- Export button (PNG): right-aligned
- Zoom controls: left-aligned button group
- Diagram container: p-8 overflow-auto

### Forms & Inputs

**Text Input:**
- Height: h-10
- Padding: px-3
- Border: border rounded
- Focus: ring-2 offset-0
- Label: block text-sm font-medium mb-2

**Select Dropdown:**
- Matches text input height/padding
- Chevron down icon: 16x16 right-aligned

**File Picker:**
- Border-dashed container when empty
- Selected files: flex flex-wrap gap-2 with dismissible chips
- Chip design: px-3 py-1.5 rounded-full text-sm flex items-center gap-2

**Radio/Checkbox:**
- Size: w-4 h-4
- Label spacing: gap-2 inline-flex items-center
- Group spacing: space-y-3

**Form Section:**
- Section spacing: space-y-6
- Section header: text-lg font-medium mb-4
- Field groups: space-y-4

### Buttons & Actions

**Primary Button:**
- Padding: px-4 py-2 (compact), px-6 py-3 (default)
- Border radius: rounded-md
- Font: text-sm font-medium
- Full width option: w-full

**Secondary Button:**
- Same dimensions as primary
- Border: border-2

**Icon Button:**
- Size: w-8 h-8 (small), w-10 h-10 (default)
- Icon: 20x20 centered
- Rounded: rounded-md

**Button Group:**
- Horizontal: inline-flex rounded-md (first:rounded-l-md last:rounded-r-md)
- Dividers: border-r between items

### Feedback & Status

**Task Status Badge:**
- Inline badge: px-2.5 py-0.5 rounded-full text-xs font-medium
- States: Queued, Running (with spinner icon), Done, Failed
- Icon + text: inline-flex items-center gap-1

**Progress Indicator:**
- Linear: h-2 w-full rounded-full overflow-hidden
- Animated fill for running tasks
- Percentage text: text-xs font-medium above bar

**Toast Notification:**
- Fixed positioning: fixed top-4 right-4 z-50
- Container: rounded-lg shadow-lg p-4 max-w-sm
- Layout: flex items-start gap-3
- Icon: 20x20 (success/error/info/warning)
- Dismiss: Close button top-right

**Modal:**
- Overlay: fixed inset-0 backdrop-blur-sm
- Content: max-w-2xl mx-auto mt-20 rounded-lg shadow-xl
- Header: px-6 py-4 border-b
- Body: px-6 py-4
- Footer: px-6 py-4 border-t flex justify-end gap-2

### Tabs & Navigation

**Tab Bar (Analysis Detail):**
- Horizontal: flex border-b
- Tab item: px-4 py-3 border-b-2 (active), border-transparent (inactive)
- Font: text-sm font-medium
- Icon + text: inline-flex items-center gap-2

**Breadcrumbs:**
- Layout: flex items-center gap-2 text-sm
- Separator: chevron-right 16x16
- Current page: font-medium

### Data Tables

**Table Structure:**
- Container: overflow-x-auto rounded-lg border
- Header: border-b font-medium text-sm
- Row: border-b last:border-0
- Cell padding: px-4 py-3
- Striped: optional alternate row treatment

---

## Page-Specific Layouts

### Dashboard (/)
- Max-width container: max-w-7xl mx-auto px-6 py-8
- Page header: mb-8 (title + subtitle)
- Upload card: prominent position, mb-8
- Recent analyses: table or card grid below
- Quick actions: 3-column grid (lg:grid-cols-3)

### Analysis Detail (/analysis/:id)
- Two-column layout: Sidebar (w-64) + Main (flex-1)
- Sidebar: Fixed navigation tabs with icons
- Main area: px-8 py-6, full scrollable content
- Tab panels: Conditional rendering based on active tab
- Each tab maintains consistent inner padding

### Settings (/settings)
- Centered form: max-w-2xl mx-auto px-6 py-8
- Form sections: space-y-8
- Section dividers: border-t pt-8 (except first)
- Save buttons: sticky bottom-0 p-4 border-t (mobile) or inline (desktop)

---

## Responsive Behavior

**Breakpoint Strategy:**
- Mobile-first approach: base (mobile), md (768px), lg (1024px), xl (1280px)
- Sidebar: Hidden on mobile (hamburger menu), visible md+
- Grids: Single column mobile, 2-col tablet, 3-col desktop
- Tables: Horizontal scroll mobile, full display md+
- Modals: Full-screen mobile (inset-0), centered md+

---

## Micro-interactions & Animations

**Minimal Animation Policy:**
- Hover states: No complex animations, only subtle opacity/scale changes
- Transitions: transition-colors duration-200 for interactive elements
- Loading states: Simple spinner (animate-spin) for async actions
- No page transition animations
- No scroll-triggered effects
- Toast enter/exit: Simple fade (animate-fade-in/out)

---

## Accessibility Standards

- All interactive elements: min-height 44px touch target
- Focus visible: ring-2 outline on all interactive elements
- Semantic HTML: nav, main, section, article appropriately
- ARIA labels: on icon-only buttons and controls
- Skip to main content: Visually hidden link at page top
- Form labels: Always visible, properly associated
- Error messages: role="alert" for screen readers
- Keyboard navigation: Full tab order, Enter/Space activation
- Color contrast: WCAG AA minimum (4.5:1 for body text)

---

## Images

**Not applicable** - RepoLens is a developer tool with no hero imagery or marketing content. Interface relies entirely on functional UI components, code displays, and generated diagrams (Mermaid/Graphviz rendered programmatically).