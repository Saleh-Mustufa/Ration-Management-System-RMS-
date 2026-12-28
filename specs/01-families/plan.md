# Plan: 01 Families

- Spec: specs/01-families/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Write all 74 acceptance tests first in `tests/01-families.test.ts` and watch them fail. Then fill `lib/ration-desk.ts` in small steps, keeping the exported names and inputs. A registration is checked in R10 order, text is trimmed, and nothing is written until every check passes. The status is `floor(income / members)` and every valid family is saved, including review and not-eligible ones. Finally a simple `/families` page calls the desk and saves `DeskData` (originally in the browser; Level 2 later moves saving to the shared database — see specs/05-database/plan.md).

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| tests/01-families.test.ts | New | One test per acceptance criterion: R1-a to R10-e, R27, R28 and R32 to R34 (74 tests) |
| lib/ration-desk.ts | Changed | Builds `maskCnic`, `createRationDesk`, `registerFamily`, `getFamily`, `getData`; names and shapes stay as they are |
| app/families/page.tsx | New | Registration form, one error message, status, saved-families list with masked CNICs |
| app/page.tsx | Changed | Link to `/families` |

## 3. Data
```
{
  version: 1,
  families: [
    {
      name: "Fatima Bibi",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Orangi",
      members: 10,
      income: 40000,
      status: "eligible"
    }
  ]
}
```
- `families` keeps registration order; Feature 4 needs that order later.
- Name, CNIC, phone and area are stored trimmed; CNIC is stored as typed (with its two dashes).
- A refused registration writes nothing: no family, no counter, no partial record.
- `createRationDesk(saved)` restores `families` from saved data; with no saved data it starts with `[]`. Unknown or missing fields from older saves are ignored.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| registerFamily(input) | the six form values | `{ ok: true, status }` or `{ ok: false, error: "clear message" }` | R1–R8, R10 |
| getFamily(cnic) | CNIC text | the saved family, or `undefined` | R7, R9 |
| maskCnic(cnic) | a saved CNIC like `42101-1234567-1` | `42101-*******-1` | R9 |
| createRationDesk(saved?) | saved `DeskData`, or nothing | a desk with the saved families or an empty list | R7, R10 |
| getData() | none | `{ version: 1, families }` for the page to save | R7, R9 |

Internal helpers, not new exports: `trimText`, one small check per field (name, CNIC, phone, area, members, income), `findByCnic`, `statusFor` (uses `Math.floor(income / members)`). Checks run in the R10 order; duplicate CNIC is checked last, after income.

## 5. Screens
`/families` shows a form with name, CNIC, phone, area (the five names in a list), members and income, and a Save button. A refused save shows one message and keeps what was typed. A saved family shows its status. Below the form is the saved list: name, masked CNIC, phone, area, members, income and status. The full CNIC is never printed or logged. The home page links to `/families`.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R1-a accepts a valid family | R1-a | tests/01-families.test.ts |
| R1-b rejects an empty head name | R1-b | tests/01-families.test.ts |
| R1-c rejects a spaces-only head name | R1-c | tests/01-families.test.ts |
| R1-d trims spaces around the head name | R1-d | tests/01-families.test.ts |
| R2-a accepts a 5-7-1 CNIC | R2-a | tests/01-families.test.ts |
| R2-b rejects a 4-digit first CNIC part | R2-b | tests/01-families.test.ts |
| R2-c rejects a 6-digit first CNIC part | R2-c | tests/01-families.test.ts |
| R2-d rejects a 6-digit middle CNIC part | R2-d | tests/01-families.test.ts |
| R2-e rejects an 8-digit middle CNIC part | R2-e | tests/01-families.test.ts |
| R2-f rejects a CNIC with no last part | R2-f | tests/01-families.test.ts |
| R2-g rejects a 2-digit last CNIC part | R2-g | tests/01-families.test.ts |
| R2-h rejects slashes in a CNIC | R2-h | tests/01-families.test.ts |
| R2-i rejects a masked CNIC as input | R2-i | tests/01-families.test.ts |
| R3-a accepts an 11-digit phone starting 03 | R3-a | tests/01-families.test.ts |
| R3-b rejects a 10-digit phone | R3-b | tests/01-families.test.ts |
| R3-c rejects a 12-digit phone | R3-c | tests/01-families.test.ts |
| R3-d rejects a phone not starting 03 | R3-d | tests/01-families.test.ts |
| R3-e rejects a phone with a dash | R3-e | tests/01-families.test.ts |
| R4-a accepts Naya Nazimabad | R4-a | tests/01-families.test.ts |
| R4-b trims spaces around the area | R4-b | tests/01-families.test.ts |
| R4-c rejects a lowercase area | R4-c | tests/01-families.test.ts |
| R4-d rejects an area not in the list | R4-d | tests/01-families.test.ts |
| R4-e rejects a double space inside the area | R4-e | tests/01-families.test.ts |
| R5-a accepts 20 members | R5-a | tests/01-families.test.ts |
| R5-b rejects 21 members | R5-b | tests/01-families.test.ts |
| R5-c accepts 1 member | R5-c | tests/01-families.test.ts |
| R5-d rejects 0 members | R5-d | tests/01-families.test.ts |
| R5-e rejects 3.5 members | R5-e | tests/01-families.test.ts |
| R6-a accepts income 0 as eligible | R6-a | tests/01-families.test.ts |
| R6-b accepts income Rs 25,000 | R6-b | tests/01-families.test.ts |
| R6-c rejects a negative income | R6-c | tests/01-families.test.ts |
| R6-d rejects a fractional income | R6-d | tests/01-families.test.ts |
| R7-a rejects a duplicate CNIC and keeps the first family | R7-a | tests/01-families.test.ts |
| R8-a marks Rs 8,000 per person eligible | R8-a | tests/01-families.test.ts |
| R8-b marks Rs 7,999.9 per person eligible | R8-b | tests/01-families.test.ts |
| R8-c rounds Rs 8,000.1 down to eligible | R8-c | tests/01-families.test.ts |
| R8-d rounds Rs 8,000.9 down to eligible | R8-d | tests/01-families.test.ts |
| R8-e marks Rs 8,001 per person review | R8-e | tests/01-families.test.ts |
| R8-f marks Rs 12,000 per person review | R8-f | tests/01-families.test.ts |
| R8-g marks Rs 11,999.9 per person review | R8-g | tests/01-families.test.ts |
| R8-h rounds Rs 12,000.1 down to review | R8-h | tests/01-families.test.ts |
| R8-i rounds Rs 12,000.9 down to review | R8-i | tests/01-families.test.ts |
| R8-j marks Rs 12,001 per person not eligible | R8-j | tests/01-families.test.ts |
| R8-k rounds Rs 8,000.2 down to eligible | R8-k | tests/01-families.test.ts |
| R9-a shows 42101-\\*\\*\\*\\*\\*\\*\\*-1 for a saved family | R9-a | tests/01-families.test.ts |
| R9-b shows 35202-\\*\\*\\*\\*\\*\\*\\*-9 for a saved family | R9-b | tests/01-families.test.ts |
| R10-a saves nothing on an empty name | R10-a | tests/01-families.test.ts |
| R10-b saves nothing on a duplicate CNIC | R10-b | tests/01-families.test.ts |
| R10-c reports the name before a bad CNIC | R10-c | tests/01-families.test.ts |
| R10-d saves once after a corrected retry | R10-d | tests/01-families.test.ts |
| R10-e reports the area before 21 members | R10-e | tests/01-families.test.ts |

## 7. Risks
- Rounding mistakes: `Math.floor` must run before the band check; R8-c, R8-d, R8-h, R8-i and R8-k catch it.
- Message order drifting from R10: tests assert which field the message names, not one exact English sentence, so wording can improve without breaking tests.
- Trimming and duplicates: `getFamily` trims too, so a CNIC typed with spaces still finds the saved family.
- The form sends text, not numbers: the page converts members and income with `Number`; empty or non-numeric text becomes NaN and is refused by R5/R6.
- Old saved data without `families`: treat it as an empty list instead of crashing.
- A full CNIC leaking to the screen or console: the list renders only `maskCnic(...)`, and the page never logs the raw input.
- Next.js 16.5.1 differs from older versions: read the guides in `node_modules/next/dist/docs/` before building the page.
- The page is not covered by Vitest (node environment): check it by hand in the browser, then rely on `npm run build`.

## Change 1: new look (R27, R28)

### Approach
One shared menu and one shared style, used by every screen. Plain CSS in `app/globals.css`, no new library. The Home numbers come from a new rules function, so the screen only shows them. No saved data changes.

### Look
- Calm green: light grey-green page, white cards, green (`#1f7a4d`) menu bar and buttons.
- Menu bar across the top; content in a centred column about 1120px wide, with a phone layout added in Change 3 (cards and fields stack, menu wraps or scrolls, tables scroll inside their panel).
- Forms and sections in cards, lists as tables, statuses as coloured labels that keep the word.
- Success messages in green boxes, error messages in red boxes.

### Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | Adds `homeSummary` |
| app/menu.tsx | new | The shared menu; each screen says which one it is |
| app/globals.css | changed | The shared style |
| app/page.tsx | changed | Menu, live numbers and four cards |
| app/families/page.tsx | changed | New look; the family list becomes a table |

### Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| homeSummary(desk, today) | a desk and a date like `2026-12-14` | { familiesRegistered, lowStockItems, rationsToday } | R28 to R30 |

### Test plan
| Test name | Test file |
|---|---|
| R27-a | tests/01-families.test.ts |
| R27-b | tests/01-families.test.ts |
| R27-c | tests/01-families.test.ts |
| R28-a | tests/01-families.test.ts |
| R28-b | tests/01-families.test.ts |
| R28-c | tests/01-families.test.ts |

Screens are tested by drawing them to text with `react-dom/server`, which is already installed.

### Risks
- A restyled screen could show a full CNIC (R9): check every screen by hand.
- A phone layout could hide the menu or make a table overflow the page: check at 640px and below, and see Change 3.
- Numbers that load from the browser are not in the drawn text, so check them by hand on the Home screen.

## Change 2: supervisor review and editing (R32 to R34)

### Approach
Two new actions on the desk: one for the supervisor's decision and one for editing. Editing reuses the registration checks, so the rules live in one place. The status is saved with the family, so a decision stays after a refresh. There is no login, so anyone at the desk can press Approve or Reject.

### Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | Adds `reviewFamily` and `editFamily` |
| app/families/page.tsx | changed | Approve and Reject on review families; an Edit button that opens the form with the family's details; uses the family's saved id |
| app/api/families/route.ts | changed | Returns each family's saved `id` with a masked CNIC; edit and review look the family up by `id` |
| lib/db-map.ts | changed | Keeps the family `id` beside the saved family data and builds masked list items |

### Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| reviewFamily(cnic, decision) | a CNIC and `"approve"` or `"reject"` | { ok, status } or a message | R32 |
| editFamily(cnic, changes) | a CNIC and name, phone, area, members, income | { ok, status } or a message | R33, R34 |

### Test plan
| Test name | Test file |
|---|---|
| R32-a | tests/01-families.test.ts |
| R32-b | tests/01-families.test.ts |
| R32-c | tests/01-families.test.ts |
| R32-d | tests/01-families.test.ts |
| R32-e | tests/01-families.test.ts |
| R32-f | tests/01-families.test.ts |
| R33-a | tests/01-families.test.ts |
| R33-b | tests/01-families.test.ts |
| R33-c | tests/01-families.test.ts |
| R33-d | tests/01-families.test.ts |
| R33-e | tests/01-families.test.ts |
| R33-f | tests/01-families.test.ts |
| R34-a | tests/01-families.test.ts |
| R34-b | tests/01-families.test.ts |
| R34-c | tests/01-families.test.ts |
| R34-d | tests/01-families.test.ts |
| R34-e | tests/01-families.test.ts |

### Risks
- The edit form must show the CNIC masked and not let it be typed over (R9, R33): check by hand.
- A refused edit must not half-save: the tests compare the whole family before and after.
- Two families can share a masked CNIC; the screen must use the saved id, never the masked CNIC, so edit and review reach the right family (R32, R33, R42).


## Change 3: UI polish and responsive layout (R38)

### Approach
The shared look is tightened (spacing, cards, status labels, message boxes) and the responsive breakpoints are made part of the design: two-column cards on tablets, one column on phones, a wrapping or sideways-scrolling menu, and wide tables inside a sideways-scrolling wrapper. Plain CSS in `app/globals.css`; no new library. The old `laptop only` limit is removed from the spec.

### Files
| File | New or changed | What it does |
|---|---|---|
| app/globals.css | changed | Phone breakpoints at 900px and 640px; single-column cards and fields; scrollable menu and tables; slip card styles |
| app/menu.tsx | changed | Brand mark and wrapping/scrollable menu that stays usable on a phone |
| app/page.tsx | changed | Card grid and page header that fit both laptop and phone |
| app/families/page.tsx, app/stock/page.tsx, app/distribution/page.tsx, app/report/page.tsx | changed | Panels, tables and form fields that fit both laptop and phone |
| tests/01-ui.test.ts | new | Checks the responsive breakpoints and skip link are present (R38, R39) |

### Test plan
| Test name | Test file |
|---|---|
| R38-a: the style sheet has the phone breakpoints and scrollable table wrapper | tests/01-ui.test.ts |
| R38-b: the page shell keeps the shared menu usable on a narrow screen | tests/01-ui.test.ts |

### Risks
- Responsive rules can be checked only partly without a browser: check the real pages at laptop and phone widths by hand.
- Adding `overflow-x: auto` around a table can hide the scrollbar on some phones; the wrapper also keeps the page width fixed.

## Change 4: accessibility polish (R39)

### Approach
Add one skip link in the root layout and give every page's `<main>` the matching id. Add captions and `scope="col"` on data tables. Link form error messages to the form fields with `aria-describedby` and mark the fields `aria-invalid` while the error is shown. Keep the markup simple; no accessibility library.

### Files
| File | New or changed | What it does |
|---|---|---|
| app/layout.tsx | changed | Skip link before the page content |
| app/globals.css | changed | Visible-on-focus skip link and screen-reader-only caption style |
| app/page.tsx, app/families/page.tsx, app/stock/page.tsx, app/distribution/page.tsx, app/report/page.tsx | changed | Main content id, table captions and header scopes, form error links |
| tests/01-ui.test.ts | new | Checks the skip link and main target, captions/scopes and error attributes |

### Test plan
| Test name | Test file |
|---|---|
| R39-a: the layout has a skip link to the main content | tests/01-ui.test.ts |
| R39-b: data tables have captions and `scope="col"` headers | tests/01-ui.test.ts |

### Risks
- A skip link that points to a missing id does nothing: every page's `<main>` keeps `id="main-content"`.
- `aria-describedby` pointing at a missing id confuses screen readers: the error element keeps the matching id while shown.
