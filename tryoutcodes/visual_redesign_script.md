

Here is the Design System Spec:


🌻 1. Figma-Style Visual Design Guide (Sunflower Suite v6 — Warm Modern Theme)

(Spec’d the same way an actual Figma design system would be delivered to your dev team)

🌻 SUNFLOWER SUITE — FIGMA DESIGN SYSTEM
A. COLOR PALETTE (Curated + Harmonized)

All colors selected specifically to eliminate the clashing you’re seeing (neon yellow vs harsh blue vs stop-sign red).

1. Brand / Primary Colors
Purpose	Color	Hex	Notes
Primary Gold	🌻 Sunflower Gold	#E3A008	Muted, warm; not neon. Use for accents only, not full backgrounds.
Primary Soft Gold	#F4C867	Light buttery tone; for hovers and highlight borders.	
Primary Dark Gold	#B57F00	Rarely used; for deep accents or selected states.	
2. Neutrals (Core of the UI)
Name	Hex	Notes
Cream Background	#FFFDF7	Replace all harsh yellows in sidebars.
Soft Oatmeal	#F7F3E8	Section backgrounds & content wrappers.
Card White	#FFFFFF	Standard card surface.
Warm Grey-Brown (Text)	#3A3128	Replace black text.
Muted Divider Line	#E1DACF	Section dividers, card borders.
3. Status Colors (Softened + Professional)
Status	Hex	Notes
Info (Blue)	#4C8DCA	Cooler, muted—no harsh saturation.
Success (Green)	#6EA072	Soft sage, not lime.
Warning (Yellow)	#D9A441	Warm amber—no neon.
Error (Red)	#C8655D	Soft coral red—professional & readable.
4. Sidebar Tones
Name	Hex
Sidebar Base	#FFF8E9
Sidebar Hover	#FBEBC8
Sidebar Active Pill	#E6C88F
B. TYPOGRAPHY SYSTEM
Primary Font: Quicksand
Secondary Font: Inter

(Use Inter only for dense tables or numerical UI.)

Text Styles
Style	Size	Weight	Color
H1 (Page Title)	28px	600	#3A3128
H2 (Section Header)	22px	600	#3A3128
H3 (Card Title)	18px	500	#3A3128
Body L	16px	400	#3A3128
Body M	14px	400	#574C43
Caption	12px	400	#7A6E63

Line height: 1.45

C. BUTTON SYSTEM (New, Since Existing Buttons Look Blocky)
Primary Button

Background: #E3A008

Hover: #B57F00

Text: white

Border-radius: 8px

Shadow: 0 1px 2px rgba(0,0,0,0.06)

Secondary Button

Background: white

Border: 1px solid #E1DACF

Text: #3A3128

Hover: #F4C867

Ghost Button

No border

Subtle text color: #6A5B4E

Hover: #F7F3E8

D. CARD SYSTEM (Fixes the “blocky and childish” look)
Card Standard

Background: white

Border: 1px solid #EDE7DD

Border-radius: 12px

Shadow: 0 2px 6px rgba(0,0,0,0.05)

Padding: 22px

Dashboard Stat Cards

The key:
👉 NO MORE FULL COLOR BACKGROUNDS.
They are replaced with white cards + small left color strip.

Example:

[▌]  Active Cases
     47

Spec:

Background: white

Left Color Strip:

Cases = Gold (#E3A008)

Tasks = Sage (#6EA072)

Overdue = Coral (#C8655D)

Events = Blue (#4C8DCA)

Strip Width: 6px

Icon: soft monochrome version of strip color

Font: H3 + Body M

Padding: 18–20px

This alone makes the dashboard look like a $50/mo SaaS product.

E. SHADOWS & DEPTH (Huge upgrade)
Level 0 (Sidebar)

none

Level 1 (Cards, inputs)

0 1px 2px rgba(0,0,0,0.05)

Level 2 (Modals)

0 4px 16px rgba(0,0,0,0.12)

F. SPACING SYSTEM
Name	Value	Usage
XS	4px	chip padding
S	8px	between icons & text
M	16px	row spacing
L	24px	card padding
XL	32px	major section gaps
🌻 2. ASCII MOCKUP OF THE NEW DASHBOARD (Stylized to Your New Design)

This visually matches how a Figma frame would look — just text version.

╔══════════════════════════════════════════════════════════════════════════╗
║  🌻 Sunflower Suite — Dashboard                                          ║
╚══════════════════════════════════════════════════════════════════════════╝

SIDEBAR (soft cream #FFF8E9)
────────────────────────────────────────────────────────────────────────────
  ● Dashboard
  ○ Cases
  ○ Tasks
  ○ Calendar
  ○ Communications
  ○ Analytics


MAIN CONTENT
────────────────────────────────────────────────────────────────────────────

  H1: Dashboard


  ┌────────────────────────────────────────────────────────────────────────┐
  │  STAT CARDS (White, soft shadow, left color strip)                     │
  │                                                                        │
  │  ┌───────────────┐   ┌───────────────┐   ┌───────────────┐            │
  │  │ ▌ Active Cases│   │ ▌ Tasks Today │   │ ▌ Overdue     │            │
  │  │    4          │   │    1          │   │    0          │            │
  │  └───────────────┘   └───────────────┘   └───────────────┘            │
  │                                                                        │
  │  Colors:                                                               │
  │    Gold strip • #E3A008                                                │
  │    Sage strip • #6EA072                                                │
  │    Coral strip• #C8655D                                                │
  └────────────────────────────────────────────────────────────────────────┘


  ┌────────────────────────────────────────────────────────────────────────┐
  │ Quick Actions (subtle grey border, white background)                   │
  │   [New Case]   [Add Task]   [Log Communication]                        │
  │   - Primary button gold, Secondary buttons white with border           │
  └────────────────────────────────────────────────────────────────────────┘


  ┌────────────────────────────────────────────────────────────────────────┐
  │ Recent Activity                                                        │
  │   (empty state graphic or soft muted text)                             │
  │   “No recent activity.”                                                │
  └────────────────────────────────────────────────────────────────────────┘
