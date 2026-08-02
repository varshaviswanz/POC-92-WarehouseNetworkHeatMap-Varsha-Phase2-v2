import os
import json
import io
import pandas as pd
from typing import Optional, List
from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse

app = FastAPI(title="Real Rails Supply Chain Warehouse API", version="1.0.0")

# CORS configuration to allow local Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Constants for file paths
DATA_DIR = os.path.join(os.path.dirname(__file__), "mock-data")
SYNTHETIC_JSON_PATH = os.path.join(DATA_DIR, "warehouse_mock_data_SYNTHETIC.json")
FALLBACK_JSON_PATH = os.path.join(DATA_DIR, "warehouse_mock_data.json")

def load_data() -> List[dict]:
    """Loads warehouse records from the primary synthetic JSON or fallback."""
    path_to_try = SYNTHETIC_JSON_PATH if os.path.exists(SYNTHETIC_JSON_PATH) else FALLBACK_JSON_PATH
    if not os.path.exists(path_to_try):
        raise HTTPException(
            status_code=500,
            detail=f"Mock data file not found. Paths checked: {SYNTHETIC_JSON_PATH}, {FALLBACK_JSON_PATH}"
        )
    try:
        with open(path_to_try, "r") as f:
            data = json.load(f)
            return data.get("records", [])
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load mock data: {str(e)}")

def filter_records(
    records: List[dict],
    tier: Optional[str] = None,
    region: Optional[str] = None,
    operator: Optional[str] = None,
    min_util: Optional[float] = None,
    max_util: Optional[float] = None,
    cold_only: Optional[bool] = None,
    rail_only: Optional[bool] = None,
) -> List[dict]:
    """Filters records based on query parameters."""
    filtered = []
    for r in records:
        # Tier filter (case-insensitive check)
        if tier and tier.lower() != "all" and r.get("tier", "").lower() != tier.lower():
            continue
            
        # Region filter (case-insensitive check)
        if region and region.lower() != "all" and r.get("region", "").lower() != region.lower():
            continue
            
        # Operator filter (case-insensitive check)
        if operator and operator.lower() != "all" and r.get("operator", "").lower() != operator.lower():
            continue
            
        # Utilization Range filters
        util = r.get("utilization_pct")
        if util is not None:
            if min_util is not None and util < min_util:
                continue
            if max_util is not None and util > max_util:
                continue
        elif min_util is not None or max_util is not None:
            # Skip records with null utilization if we are filtering by utilization
            continue
            
        # Boolean flags
        if cold_only and not r.get("cold_storage", False):
            continue
        if rail_only and not r.get("rail_access", False):
            continue
            
        filtered.append(r)
    return filtered

@app.get("/")
def health_check():
    """Simple health check endpoint."""
    return {
        "status": "healthy",
        "service": "warehouse-heatmap-backend",
        "is_synthetic": True,
        "environment": "development"
    }

@app.get("/api/filters/options")
def get_filter_options():
    """Returns unique options for filters based on current dataset."""
    try:
        records = load_data()
        tiers = sorted(list(set(r["tier"] for r in records if r.get("tier"))))
        regions = sorted(list(set(r["region"] for r in records if r.get("region") and r["region"] != "Unknown")))
        operators = sorted(list(set(r["operator"] for r in records if r.get("operator"))))
        return {
            "tiers": ["All"] + tiers,
            "regions": ["All"] + regions,
            "operators": ["All"] + operators
        }
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.get("/api/warehouses")
def get_warehouses(
    tier: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    operator: Optional[str] = Query(None),
    min_util: Optional[float] = Query(None),
    max_util: Optional[float] = Query(None),
    cold_only: Optional[bool] = Query(None),
    rail_only: Optional[bool] = Query(None),
):
    """Returns filtered warehouse records with intelligence enrichment."""
    try:
        records = load_data()
        filtered = filter_records(
            records, tier, region, operator, min_util, max_util, cold_only, rail_only
        )
        return filtered
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.get("/api/geojson")
def get_geojson(
    tier: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    operator: Optional[str] = Query(None),
    min_util: Optional[float] = Query(None),
    max_util: Optional[float] = Query(None),
    cold_only: Optional[bool] = Query(None),
    rail_only: Optional[bool] = Query(None),
):
    """Returns GeoJSON FeatureCollection of filtered warehouses."""
    try:
        records = load_data()
        filtered = filter_records(
            records, tier, region, operator, min_util, max_util, cold_only, rail_only
        )
        
        features = []
        for r in filtered:
            lat = r.get("latitude")
            lng = r.get("longitude")
            # Skip records without coordinates in GeoJSON (e.g. WH-EC3)
            if lat is None or lng is None:
                continue
                
            features.append({
                "type": "Feature",
                "geometry": {
                    "type": "Point",
                    "coordinates": [lng, lat]
                },
                "properties": {k: v for k, v in r.items() if k not in ["latitude", "longitude"]}
            })
            
        return {
            "type": "FeatureCollection",
            "crs": {
                "type": "name",
                "properties": {
                    "name": "urn:ogc:def:crs:OGC:1.3:CRS84"
                }
            },
            "features": features
        }
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.get("/api/stats")
def get_stats(
    tier: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    operator: Optional[str] = Query(None),
    min_util: Optional[float] = Query(None),
    max_util: Optional[float] = Query(None),
    cold_only: Optional[bool] = Query(None),
    rail_only: Optional[bool] = Query(None),
):
    """Returns aggregate stats on the filtered dataset."""
    try:
        records = load_data()
        filtered = filter_records(
            records, tier, region, operator, min_util, max_util, cold_only, rail_only
        )
        
        count = len(filtered)
        if count == 0:
            return {
                "count": 0,
                "pop_reach": 0.0,
                "avg_util": 0.0,
                "avg_sla": 0.0,
                "tier_breakdown": {},
                "region_breakdown": {}
            }
            
        # Filter out nulls for numeric averages
        pop_reach = sum(r.get("pop_reach_millions") or 0.0 for r in filtered)
        
        utils = [r["utilization_pct"] for r in filtered if r.get("utilization_pct") is not None]
        avg_util = sum(utils) / len(utils) if utils else 0.0
        
        slas = [r["sla_on_time_pct"] for r in filtered if r.get("sla_on_time_pct") is not None]
        avg_sla = sum(slas) / len(slas) if slas else 0.0
        
        # Breakdowns
        tier_breakdown = {}
        region_breakdown = {}
        for r in filtered:
            t = r.get("tier", "Unknown")
            reg = r.get("region", "Unknown")
            tier_breakdown[t] = tier_breakdown.get(t, 0) + 1
            region_breakdown[reg] = region_breakdown.get(reg, 0) + 1
            
        return {
            "count": count,
            "pop_reach": round(pop_reach, 2),
            "avg_util": round(avg_util, 2),
            "avg_sla": round(avg_sla, 2),
            "tier_breakdown": tier_breakdown,
            "region_breakdown": region_breakdown
        }
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.get("/api/download/csv")
def download_csv(
    tier: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    operator: Optional[str] = Query(None),
    min_util: Optional[float] = Query(None),
    max_util: Optional[float] = Query(None),
    cold_only: Optional[bool] = Query(None),
    rail_only: Optional[bool] = Query(None),
):
    """Returns streaming CSV download of filtered or full records."""
    try:
        records = load_data()
        filtered = filter_records(
            records, tier, region, operator, min_util, max_util, cold_only, rail_only
        )
        
        df = pd.DataFrame(filtered)
        
        # Buffer to write CSV
        stream = io.StringIO()
        df.to_csv(stream, index=False)
        response = StreamingResponse(
            iter([stream.getvalue()]),
            media_type="text/csv"
        )
        response.headers["Content-Disposition"] = "attachment; filename=warehouse_mock_data_SYNTHETIC.csv"
        return response
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})
