# Systems Advisory Group — Brand Identity Specification (`R1.1`)

Official production identity artwork for **Systems Advisory Group**, refined from the original founder draft into the **`R1.1` (Matched Heavy Grotesk Weight)** master lockup. All vector files use **100% pure outlined `<path>` geometry** with **zero font dependencies** so they open identically on Windows, macOS, Linux, CAD/CAM, laser engravers, VectorCraft, Illustrator, Inkscape, and commercial print RIPs.

---

## Color Palette

| Swatch Name | Hex | RGB | Typical Application |
|---|---|---|---|
| **Primary Ink Black** | `#000000` | `0, 0, 0` | Print documents, whitepapers, proposals, light UIs |
| **Pure White** | `#FFFFFF` | `255, 255, 255` | Light backgrounds & reversed dark-mode ink |
| **Digital Dark Surface** | `#111111` | `17, 17, 17` | Dark-mode SCADA/supervisory UIs, slide decks |
| **Anodized Panel Surface** | `#1A1A1A` | `26, 26, 26` | Matte-black hardware enclosures & front panels |
| **Panel Silkscreen Yellow** | `#FFE300` | `255, 227, 0` | Matches `#ffe300` silkscreen print in `reactor-controller - panels.svg` |

---

## Clear Space & Minimum Scale Rules

- **Clear Space (`X`):** Maintain a clear zone on all four sides equal to at least **`1×` the height of `S`'s horizontal white slot** (`38` units on the `1050`-unit master grid — ~`3.6%` of total logo width). Keep text, panel holes, bezels, and borders outside this zone.
- **Full Lockup (`SAG` + `SYSTEMS ADVISORY GROUP`):** Use down to **`24 mm` (`0.95 in`) wide in print** or **`140 px` wide on screen**.
- **Standalone `SAG` Monogram:** Below `24 mm` / `140 px` (favicons, PCB stamps, small switch bezels, app icons), switch to `SAG-Monogram-*.svg` or `SAG-Favicon-*.png` so the sub-wordmark never plugs.

---

## Production File Inventory

### Vector Masters (`svg/` — Zero Font Dependencies, Transparent Background)
| File | ViewBox | Color | Best For |
|---|---|---|---|
| `svg/SAG-Logo-Primary-Black.svg` | `0 0 1050 470.7` | `#000000` | Light web, print, Figma, VectorCraft, Illustrator |
| `svg/SAG-Logo-Reversed-White.svg` | `0 0 1050 470.7` | `#FFFFFF` | Dark web/SCADA UIs, dark decks, white etching |
| `svg/SAG-Logo-Panel-Silkscreen-Yellow.svg` | `0 0 1050 470.7` | `#FFE300` | Direct drop-in for matte-black reactor front panels |
| `svg/SAG-Monogram-Black.svg` | `0 0 1050 365` | `#000000` | Small badges, laser etching, CNC stencils, stamps |
| `svg/SAG-Monogram-White.svg` | `0 0 1050 365` | `#FFFFFF` | Small dark-UI badges, app icons, favicons |

### Vector PDFs (`pdf/` — Print-Ready, Single Page)
| File | Artboard | Best For |
|---|---|---|
| `pdf/SAG-Logo-Primary-Black.pdf` | `10.5 × 4.707 in` | Print vendors, letterhead, tight-cropped vector placement |
| `pdf/SAG-Brand-Presentation-Sheet.pdf` | `16 × 9 in` | Brand overview sheet showing light, dark, panel, and monogram |

### High-Resolution Lossless PNGs (`png/` — Zero-Halo Alpha & 4K)
| File | Dimensions | Notes |
|---|---|---|
| `png/SAG-Logo-Primary-Black-Transparent-4000w.png` | `4000 × 1837` | Transparent `#000000`, `40 px` safe pad |
| `png/SAG-Logo-Reversed-White-Transparent-4000w.png` | `4000 × 1837` | Transparent `#FFFFFF`, `40 px` safe pad |
| `png/SAG-Logo-Panel-Yellow-Transparent-4000w.png` | `4000 × 1837` | Transparent `#FFE300`, `40 px` safe pad |
| `png/SAG-Monogram-Black-Transparent-2000w.png` | `2000 × 747` | Standalone transparent `#000000`, `40 px` safe pad |
| `png/SAG-Monogram-White-Transparent-2000w.png` | `2000 × 747` | Standalone transparent `#FFFFFF`, `40 px` safe pad |
| `png/SAG-Logo-On-White-3840x2160.png` | `3840 × 2160` | 4K UHD slide/wallpaper (`#000000` on `#FFFFFF`) |
| `png/SAG-Logo-On-Dark-3840x2160.png` | `3840 × 2160` | 4K UHD dark slide/wallpaper (`#FFFFFF` on `#111111`) |
| `png/SAG-Logo-On-Reactor-Panel-3840x2160.png` | `3840 × 2160` | 4K UHD panel preview (`#FFE300` on `#1A1A1A`) |
| `png/SAG-Favicon-Light-512x512.png` | `512 × 512` | Square app/browser icon (`#000000` on `#FFFFFF`) |
| `png/SAG-Favicon-Dark-512x512.png` | `512 × 512` | Square dark app/browser icon (`#FFFFFF` on `#111111`) |

*(Note: exact PNG heights for the transparent cutouts are computed proportionally from the `1050 × 470.7` and `1050 × 365` master viewBoxes with a `40 px` transparent safety margin on all sides.)*

---

## Master Geometric Construction (`R1.1`, `1050 × 470.7` Grid)

- **Monogram Bounds:** `x = 0..1050`, `y = 0..365` (`S` flat cap at `y = 7`, `G` subtle optical crown overshoot `7` units = `1.96%` at `y = 0`, dead-flat shared baseline at `y = 365`).
- **`S` Vertical Rhythm:** `116 / 38 / 50 / 38 / 116` (top slab / pill-rounded upper slot `r = 19` / spine / pill-rounded lower slot `r = 19` / bottom slab).
- **Negative-Space `A`:** Pure symmetrical `1.000:1` weight — parallel `±0.40`-slope diagonal flanks (`124` horizontal / `115.13` perpendicular units on both ascending and descending strokes), dual-datum `50`-unit crossbar (`y = 199..249`, flush top with `G`'s terminal bar and flush bottom with `S`'s bottom slab), lower trapezoid base `x = 409..641` (`232` units wide).
- **G1 Micro-Fillets on `A` Counters:** Upper counter apex `r = 4.0`, upper counter bottom corners `r = 5.0`, lower trapezoid top corners `r = 2.75`, baseline corners `r = 0`.
- **`G` Counter & Slot:** Circular inner eye `r = 72` centered at `(851, 190)`, uniform `38`-unit right opening slot (`y = 161..199`), single flat `34`-unit horizontal terminal bar (`y = 199..233`).
- **Sub-Wordmark:** `SYSTEMS ADVISORY GROUP`, outlined directly from `Segoe UI Semibold` (`56 px`, `letter-spacing: 9.5`, `word-spacing: 10`), spanning `x = 56.73..993.97` (`937.25` units wide, `89.3%` of monogram width), `65.13` units below the monogram baseline.
