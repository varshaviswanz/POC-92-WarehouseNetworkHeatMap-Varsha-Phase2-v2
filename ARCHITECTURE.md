# Architecture Summary: Warehouse Network Heatmap (POC-92)

## 1. High-Level Architecture Overview
The system follows a modern decoupled client-server architecture.
- **Frontend Layer:** Next.js (React 18), styling via Tailwind CSS, mapping via React-Leaflet.
- **Backend Layer:** FastAPI (Python), serving static datasets and real-time query aggregation.
- **Data Layer:** Synthetic mock JSON/CSV data stored locally on disk.

```mermaid
graph TD
    A[Browser Client] -->|HTTP GET /api/warehouses| B(FastAPI Server)
    A -->|HTTP GET /api/stats| B
    B -->|Read File| C[(Mock JSON Data)]
    B -->|Compute Filter Aggregation| D[JSON Response]
    A -->|Render Map| E[React-Leaflet]
    A -->|Render Sidebar| F[React State + Framer Motion]
```

## 2. Component Details

### 2.1 Backend (Python / FastAPI)
- **Framework:** `FastAPI` + `Uvicorn`.
- **Purpose:** Fast and asynchronous data delivery.
- **Core Endpoints:**
  - `/api/warehouses`: Returns filtered node records.
  - `/api/stats`: Computes aggregates (`avg_util`, `avg_sla`, `count`, `tier_breakdown`) dynamically on the server based on query parameters.
  - `/api/download/csv`: Uses Pandas and `StreamingResponse` for direct CSV export.

### 2.2 Frontend (Next.js / React)
- **Framework:** Next.js 14.2 App Router (`app/page.tsx`).
- **State Management:** React `useState` and `useMemo` for derived client-side calculations (e.g., Top Operators by Capacity/Reach/Count).
- **Geospatial Rendering:** `react-leaflet` wrapped in Next.js `dynamic(..., { ssr: false })` to prevent server-side `window` object reference errors.
- **Styling:** Tailwind CSS with heavy usage of utility classes for glassmorphism (`backdrop-blur`) and animations.

## 3. Data Flow & Intelligence Generation
1. On initial load, the frontend hits `/api/warehouses` and `/api/stats`.
2. The UI extracts intelligence on the client-side using `useMemo` to sort and aggregate top operators without requiring a round-trip to the server.
3. When the user updates a Filter (e.g., Tier 1), the `useEffect` hook catches the dependency change and fetches the new data from FastAPI.
4. The map markers and Network Comparison charts update via React re-renders, smoothed by `framer-motion` transitions.
