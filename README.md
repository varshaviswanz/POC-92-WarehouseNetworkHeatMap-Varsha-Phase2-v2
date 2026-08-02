# Real Rails Intelligence Library: Warehouse Network Heatmap (POC-92)

## Project Overview
The Warehouse Network Heatmap is an interactive geospatial intelligence terminal designed to visualize and track supply chain infrastructure across the United States. 

## Business Problem
Modern supply chains lack real-time visibility into the health and capacity of physical nodes. High utilization rates correlated with falling Service Level Agreements (SLAs) act as leading indicators for network failure. This tool solves this by providing a unified, high-level map of operators, capacities, and geographic risk.

## Data Sources
- **OSM Data Extraction**: Seed coordinates extracted from real OpenStreetMap nodes.
- **Synthetic Metrics**: Simulated SLAs, utilization, capacity, and population reach generated via local scripts.

## Architecture
- **Frontend**: Next.js (React), TailwindCSS, React-Leaflet.
- **Backend**: Python FastAPI.
For a detailed breakdown, see [ARCHITECTURE.md](ARCHITECTURE.md).

## Features
- **Interactive Heatmap**: 70% screen real-estate map with hovering node tooltips.
- **Service Radius Tracking**: Population reach visualized via circle scaling.
- **Executive Leaderboards**: Top operators by Capacity, Population Reach, and Node Count.
- **Dynamic Insights**: Automatically calculated intelligence on SLA risks.
- **CSV Download**: Direct export of network data.

## Installation
1. Install backend dependencies: `cd backend && pip install -r requirements.txt`
2. Run data generation: `python generate_synthetic_data.py`
3. Install frontend dependencies: `cd frontend && npm install`

## Environment Setup
This repository uses `.env` files for configuration, which are git-ignored for security. To set up your local environment:
1. Copy the `.env.example` file to `.env` in the root (or `.env.local` inside the `frontend` folder).
   ```bash
   cp .env.example .env
   ```
2. Update the environment variables as needed. The key variable required for the dashboard is:
   - `NEXT_PUBLIC_API_URL`: Points to your FastAPI backend (defaults to `http://127.0.0.1:8000`).

## Usage
1. Start the API server: `cd backend && uvicorn main:app --reload --port 8000`
2. Start the Frontend terminal: `cd frontend && npm run dev`
3. Navigate to `http://localhost:3000`.

## Screenshots
*(Saved in `/artifacts/screenshots/`)*
- `dashboard_main.webp` - Main 70/30 UI View
- `dashboard_filters.webp` - Filter logic and Insights

## Demo Video Link
*(Saved in `/artifacts/videos/`)*
- [demo_recording.webp](/artifacts/videos/demo_recording.webp)

## Future Enhancements
- Live integration with external warehouse API providers.
- Time-series historical scrubbing of SLA changes.
- Machine Learning models for predictive failure alerts.

## Project Audit Documentation
- [VAR Report](VAR_REPORT.md)
- [UAT Checklist](UAT_CHECKLIST.md)
