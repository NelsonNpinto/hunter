# Stack Logix — UI Visual Design Spec
 
---
 
## Typography
 
**Font Family:** Inter (sans-serif)
 
| Role | Size | Weight | Line Height | Color |
|---|---|---|---|---|
| Page Title | 28px | 700 | 36px | `#1A1A1A` |
| Section Heading | 20px | 600 | 28px | `#1A1A1A` |
| Card Label | 16px | 600 | 24px | `#1A1A1A` |
| Stat Number (large) | 40–48px | 700 | 1 | `#1A1A1A` |
| Stat Number (small) | 28–32px | 700 | 1 | `#1A1A1A` |
| Table Header | 12px | 600 | 16px | `#F5A623` |
| Table Body | 14px | 400 | 20px | `#374151` |
| Badge / Tag | 12px | 500 | 16px | varies |
| Caption / Timestamp | 12px | 400 | 16px | `#9CA3AF` |
| Button | 14px | 600 | 20px | white or `#F5A623` |
| Chat message | 14px | 400 | 22px | `#374151` |
| AI highlight text | 14px | 500 | 22px | `#F5A623` |
 
Letter spacing is default (0) throughout. No tracking adjustments.
 
---
 
## Color
 
### Base Palette
 
| Name | Hex | Usage |
|---|---|---|
| Primary | `#F5A623` | Buttons, active states, chart fills, badges, header rows |
| Primary Light | `#FFF8ED` | Active nav bg, table header bg, card tints |
| Primary Dark | `#C47D00` | Donut segment, gradient stop |
| Background | `#F7F7F7` | Page background |
| Surface | `#FFFFFF` | Cards, table rows, modals |
| Border | `#E5E7EB` | Card borders, dividers, table lines |
| Text Primary | `#1A1A1A` | Headings, stat numbers |
| Text Secondary | `#6B7280` | Labels, helper text |
| Text Muted | `#9CA3AF` | Timestamps, placeholders |
 
### Status Colors
 
| Status | Background | Text |
|---|---|---|
| Active / In Stock | `#DCFCE7` | `#16A34A` |
| Inactive / Out of Stock | `#FEE2E2` | `#DC2626` |
| At Risk | `#FEF3C7` | `#D97706` |
| Over Stock | `#FEF9C3` | `#CA8A04` |
| Idle | `#FEE2E2` | `#DC2626` |
| Deleted | `#FEE2E2` | `#DC2626` |
 
### Gradient
 
The primary stat card (featured/gold) uses a diagonal gradient:
```
background: linear-gradient(135deg, #F5A623 0%, #C47D00 100%);
```
The chat input glow uses a soft radial bleed:
```
background: radial-gradient(ellipse at center bottom, rgba(236, 72, 153, 0.15) 0%, rgba(245, 166, 35, 0.10) 50%, transparent 80%);
```
 
---
 
## Spacing
 
Base unit: **4px**
 
| Token | Value | Usage |
|---|---|---|
| `space-1` | 4px | Icon gap, tight inline spacing |
| `space-2` | 8px | Badge padding, chip inner spacing |
| `space-3` | 12px | Table cell padding (vertical) |
| `space-4` | 16px | Table cell padding (horizontal), form field padding |
| `space-5` | 20px | Card padding (compact) |
| `space-6` | 24px | Card padding (default), section gap, column gutter |
| `space-8` | 32px | Between major sections |
| `space-10` | 40px | Page top padding |
 
Page horizontal padding: **24px** each side.
Sidebar width: **240px**.
Top nav height: **64px**.
Content area max-width: **1440px** (1800px on expanded AI Recs screens).
 
---
 
## Border Radius
 
| Element | Radius |
|---|---|
| Cards | `12px` |
| Buttons (pill) | `24px` |
| Badges / status chips | `20px` |
| Input fields | `8px` |
| Table rows | `0` (flat, no rounding) |
| Chart tooltip | `8px` |
| Sub-tab pills | `24px` (active), `0` background (inactive underline) |
| Sidebar active item | `8px` |
| Transfer recommendation chips | `20px` |
 
---
 
## Shadows
 
| Element | Shadow |
|---|---|
| Cards | `0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)` |
| Elevated modal / dropdown | `0 4px 16px rgba(0,0,0,0.12)` |
| Active button | `0 2px 8px rgba(245,166,35,0.35)` |
| Chart tooltip | `0 2px 8px rgba(0,0,0,0.12)` |
| Sidebar | `1px 0 0 #E5E7EB` (right border, no drop shadow) |
 
---
 
## Charts
 
### Bar + Line Combo (Sales Forecast)
 
- **Bars:** Rounded top corners (`4px`). Fill uses a vertical gradient: `#F5A623` → `#FBD080` (light at top, saturated at base). Bar width ~60% of column slot. Slight gap between bars.
- **Line:** Single orange line (`#F5A623`), stroke-width `2px`, smooth bezier curve. Circular data-point dots: `8px` diameter, white fill with `2px #F5A623` stroke.
- **Grid lines:** Horizontal only, `1px dashed #E5E7EB`, very subtle.
- **Axes:** No visible axis line. Y-axis labels: 0, 10K, 50K, 100K — `12px #9CA3AF`. X-axis month labels: `12px #9CA3AF`.
- **Background:** White card.
- **Legend:** None visible — chart type implied by shape.
 
### Donut Chart (Inventory Cost)
 
- **Ring width:** ~20–22% of radius (moderately thick ring).
- **Segments:** 3 segments — dark brown `#5C3A00` (Manufacturing 30%), gold `#F5A623` (Marketing 35%), light gold `#FBD080` (Branding 35%).
- **Center label:** Two lines — "Total Cost" in `12px #9CA3AF` + `$100,000` in `20px 700 #1A1A1A`.
- **Gap between segments:** `2px` arc gap.
- **Legend:** To the right of the donut. Dot + label + percentage, stacked vertically. Dot `8px` circle, label `13px #374151`, percentage `13px 600 #1A1A1A`.
 
### Multi-Line Chart (ML Performance)
 
- **Lines:** ~6 colored smooth curves. Each a different color (teal, purple, green, pink, blue, orange). Stroke-width `2px`. No fill beneath lines.
- **Grid:** Horizontal dashed lines `#E5E7EB`.
- **No dots** on data points.
- **Background:** White card.
 
### Line Chart (ML Monitoring — Actual VS Forecast)
 
- **Single golden line** `#F5A623`, stroke `2px`, smooth.
- Slight area fill under line: `rgba(245,166,35,0.08)`.
- X-axis: time labels, `12px #9CA3AF`.
- Grid: horizontal only, light dashed.
 
### Bar Chart (ML Monitoring — Forecast Performance)
 
- **Bars:** Same amber gradient as combo chart. Rounded top `4px`. No gap between bars (or minimal 1px).
- Labels above bars: `11px #9CA3AF`.
- Background: White card.
 
---
 
## Cards
 
### Standard Card
```
background: #FFFFFF
border: 1px solid #E5E7EB
border-radius: 12px
padding: 20px 24px
box-shadow: 0 1px 3px rgba(0,0,0,0.08)
```
 
### Featured / Primary Stat Card (gold)
```
background: linear-gradient(135deg, #F5A623, #C47D00)
border: none
border-radius: 12px
padding: 20px 24px
color: #FFFFFF
```
All text inside (label, number, icon) is white.
 
### Metric Tile (compact stat)
```
background: #FFFFFF
border: 1px solid #E5E7EB
border-radius: 12px
padding: 16px 20px
```
Layout: icon top-left (20px, `#F5A623`) → label below → large number.
 
---
 
## Tables
 
### Header Row
```
background: #FFF8ED
color: #F5A623
font-size: 12px
font-weight: 600
text-transform: uppercase (or sentence case)
padding: 12px 16px
border-bottom: 1px solid #E5E7EB
```
 
### Body Rows
```
background: #FFFFFF  (odd)
background: #FAFAFA  (even, very subtle stripe)
font-size: 14px
color: #374151
padding: 14px 16px
border-bottom: 1px solid #F3F4F6
```
 
### Row Height
- Standard table row: **48px**
- Compact row: **40px**
 
### Total / Summary Row
```
background: #F5A623
color: #FFFFFF
font-weight: 600
border-radius: 0  (or 0 0 8px 8px on last row)
```
 
### Column Widths
Fluid, using flex ratios. ID/SKU columns: ~80–100px fixed. Name/Product: flex-grow. Status badge column: ~100px. Actions: ~80px.
 
---
 
## Badges & Tags
 
### Status Badge
```
border-radius: 20px
padding: 4px 10px
font-size: 12px
font-weight: 500
display: inline-flex
align-items: center
```
Colors defined in Status Colors section above.
 
### Recommendation Transfer Chip (amber pill)
```
background: #FFF8ED
border: 1px solid #F5A623
border-radius: 20px
padding: 4px 12px
font-size: 13px
color: #F5A623
font-weight: 500
```
Arrow `→` between city names uses same `#F5A623`.
 
### Attached File Chip (chat)
```
background: #F5A623
border-radius: 20px
padding: 4px 10px 4px 8px
font-size: 12px
color: #FFFFFF
```
Includes a small file icon before the label.
 
---
 
## Buttons
 
### Primary (filled)
```
background: #F5A623
color: #FFFFFF
border-radius: 24px
padding: 10px 20px
font-size: 14px
font-weight: 600
border: none
box-shadow: 0 2px 8px rgba(245,166,35,0.30)
```
Hover: `background: #E09600` (slightly darker)
 
### Outline
```
background: transparent
color: #F5A623
border: 1.5px solid #F5A623
border-radius: 24px
padding: 10px 20px
font-size: 14px
font-weight: 600
```
 
### Ghost / Icon-only
```
background: transparent
color: #6B7280
border: none
padding: 8px
border-radius: 8px
```
 
### Destructive (red icon button in tables)
```
background: #FEE2E2
color: #DC2626
border-radius: 50%
width: 28px
height: 28px
```
 
---
 
## Input Fields
 
### Search / Text Input
```
background: #F9FAFB
border: 1px solid #E5E7EB
border-radius: 8px
padding: 10px 16px
font-size: 14px
color: #374151
```
Focus: `border-color: #F5A623`, `box-shadow: 0 0 0 3px rgba(245,166,35,0.15)`
 
### Inline Edit Cell (table)
```
border: 1.5px dashed #F5A623
border-radius: 6px
background: #FFFFFF
padding: 6px 10px
font-size: 14px
```
 
### Chat Input
```
background: #FFFFFF
border: 1.5px solid #F5A623
border-radius: 12px
padding: 14px 16px
font-size: 14px
min-height: 52px
```
Has a soft pink-to-amber radial glow behind it.
 
---
 
## Navigation
 
### Sidebar Item (inactive)
```
color: #6B7280
font-size: 14px
font-weight: 400
padding: 10px 16px
border-radius: 8px
icon-color: #9CA3AF
```
 
### Sidebar Item (active)
```
background: #FFF8ED
color: #F5A623
font-size: 14px
font-weight: 600
padding: 10px 16px
border-radius: 8px
icon-color: #F5A623
```
 
### Sub-tab Bar (horizontal pill tabs)
Active:
```
background: #F5A623
color: #FFFFFF
border-radius: 24px
padding: 8px 20px
font-size: 14px
font-weight: 600
```
Inactive:
```
background: transparent
color: #6B7280
font-size: 14px
font-weight: 400
```
The tab bar itself sits on a `#F3F4F6` pill-shaped track with `border-radius: 24px`.
 
---
 
## Icons
 
- Style: **Line icons**, 1.5px stroke weight, rounded line caps
- Size: **20px** in sidebar, **18px** inline, **16px** in tables/badges
- Color: inherits from parent (gold when active, gray when inactive)
- Icon library appearance: consistent with Lucide / Heroicons style
 
---
 
## AI / Chatbot Visual Language
 
### AI Avatar
- Blue-purple gradient blob / organic shape illustration
- ~80px diameter, centered on welcome screen
 
### User Message Bubble
```
background: #F5A623
color: #FFFFFF
border-radius: 18px 18px 4px 18px
padding: 12px 16px
max-width: 60%
align-self: flex-end
font-size: 14px
```
 
### AI Response Card
```
background: #FFFFFF
border: 1px solid #E5E7EB
border-radius: 4px 18px 18px 18px
padding: 16px 20px
max-width: 70%
align-self: flex-start
font-size: 14px
```
 
### AI Highlight (answer card)
```
background: #FFF8ED
border: 1px solid #F5A623
border-radius: 8px
padding: 14px 16px
color: #F5A623
font-weight: 500
```
 
### Typing Indicator
Three dots `• • •`, amber color, animated pulse.
 
### Collapsible Section (SQL response)
```
border: 1px solid #E5E7EB
border-radius: 8px
padding: 12px 16px
background: #FFFFFF
chevron: right-aligned, rotates on expand
```
 
---
 
## Suggestion Cards (Custom Dashboard)
 
```
background: #FFFFFF
border: 1px solid #E5E7EB
border-radius: 12px
padding: 16px
width: ~280px
```
Layout: icon (colored, 24px) top-left → title `15px 600` → description `13px #6B7280` → "Bar Chart" label `12px #9CA3AF` bottom.
 
---
 
## Channel Cards (Open to Buy)
 
Each channel shown as a branded card with logo + KPIs:
```
background: brand color (Macy pink, AJIO blue, Myntra pink, Amazon orange, Flipkart blue)
border-radius: 12px
padding: 16px
color: #FFFFFF
```
KPI values: `14px 600` white text. Sub-labels: `11px` white 70% opacity.