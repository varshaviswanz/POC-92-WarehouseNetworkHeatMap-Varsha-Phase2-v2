# User Acceptance Testing (UAT) Checklist

**Project:** Real Rails Intelligence Library - Warehouse Network Heatmap (POC-92)  
**QA Lead:** Antigravity AI Auditor

## A. Filters

| Test ID | Feature | Test Steps | Expected Result | Status |
|---|---|---|---|---|
| F-01 | Tier Filtering | 1. Select "Tier 1" from Tier dropdown. | Map updates to show only Tier 1 nodes. Count reflects active filter. | ✅ Pass |
| F-02 | Region Filtering | 1. Select "West" from Region dropdown. | Map updates to show only West region nodes. Stats recalculate correctly. | ✅ Pass |
| F-03 | Multi-Filter | 1. Select "Tier 2" and "South". | UI filters down to intersection. Empty state shown if 0 nodes match. | ✅ Pass |
| F-04 | Filter Reset | 1. Select "All Tiers" and "National". | Dashboard resets to full synthetic dataset state. | ✅ Pass |

## B. Tooltips

| Test ID | Feature | Test Steps | Expected Result | Status |
|---|---|---|---|---|
| T-01 | Tooltip Hover | 1. Mouse over a blue warehouse node on the map. | Custom tooltip appears instantly with all 7 key metrics. | ✅ Pass |
| T-02 | Edge Case Alert | 1. Mouse over a pulsing orange node. | Tooltip contains a red warning alert banner with the edge case flag. | ✅ Pass |
| T-03 | Tooltip Dismissal | 1. Move mouse away from the node. | Tooltip hides cleanly without flickering. | ✅ Pass |

## C. Loading States

| Test ID | Feature | Test Steps | Expected Result | Status |
|---|---|---|---|---|
| L-01 | Initial Load | 1. Hard refresh dashboard. | Map overlay shows "SYNCING RAIL DATA..." pulse loader until API responds. | ✅ Pass |
| L-02 | Data Refresh | 1. Change a filter selection. | Loader briefly appears and disappears when API responds. | ✅ Pass |
| L-03 | Fast Network | 1. Ensure backend responds <50ms. | Loader prevents UI layout shift during fast transitions. | ✅ Pass |

## D. Interactions

| Test ID | Feature | Test Steps | Expected Result | Status |
|---|---|---|---|---|
| I-01 | Map Pan/Zoom | 1. Pan around map, zoom in/out. | Circles scale proportionally to map zoom level. | ✅ Pass |
| I-02 | Click Drill-down | 1. Click on a node. | Map camera smoothly animates and centers on the selected node. | ✅ Pass |
| I-03 | Download CTA | 1. Click "Download Sample Data" button. | Opens API `/api/download/csv` in new tab with active filters. | ✅ Pass |

## E. Navigation

| Test ID | Feature | Test Steps | Expected Result | Status |
|---|---|---|---|---|
| N-01 | Single Page App | 1. Ensure no page reloads occur. | Next.js dynamic routing correctly maintains client-side state. | ✅ Pass |
| N-02 | Map Re-renders | 1. Resize browser window. | Map resizes fluidly without throwing "window is not defined". | ✅ Pass |

## F. Responsiveness

| Test ID | Feature | Test Steps | Expected Result | Status |
|---|---|---|---|---|
| R-01 | Desktop (1080p) | 1. View at 1920x1080. | 70/30 split is maintained exactly. | ✅ Pass |
| R-02 | Mobile Stack | 1. View at 390x844 (iPhone 12). | Map takes top 50vh, sidebar takes bottom 50vh with internal scroll. | ✅ Pass |

## G. Edge Cases

| Test ID | Feature | Test Steps | Expected Result | Status |
|---|---|---|---|---|
| E-01 | Null SLA Data | 1. Hover over "Null SLA Facility". | SLA correctly displays as "N/A" rather than crashing the UI. | ✅ Pass |
| E-02 | Empty Dataset | 1. Filter to non-existent combo (e.g. Tier 1 + Northeast). | "No operators found" and empty states appear in sidebars gracefully. | ✅ Pass |
| E-03 | Missing Coords | 1. Review console logs. | Nodes with null coordinates are safely filtered out by MapComponent. | ✅ Pass |

## H. Data Correctness

| Test ID | Feature | Test Steps | Expected Result | Status |
|---|---|---|---|---|
| D-01 | Top Operators | 1. Inspect "Who Controls This Rail" | Operators are correctly ranked descending by Capacity, Reach, and Count. | ✅ Pass |
| D-02 | Capacity Totals | 1. Verify "Total Capacity (Pallets)" | Correctly sums `w.capacity_pallets` for all active nodes. | ✅ Pass |
| D-03 | Chart Values | 1. Check Network Comparison bars. | Tiers sum exactly to 100% of visible nodes. | ✅ Pass |
