import os
import json
import random
import math
import requests
import pandas as pd
from datetime import datetime

# Operators Pool
OPERATORS = [
    "Prologis", "Duke Realty", "GLP", "CBRE Investment Mgmt", "Lineage Logistics",
    "NFI Industries", "XPO Logistics", "RySupply Chain", "Amazon Logistics",
    "Walmart Distribution", "Target Supply Chain", "FedEx Supply Chain",
    "UPS Supply Chain", "DHL Supply Chain", "C.H. Robinson"
]

# City Seed Pool (WGS84 lat/lng)
CITY_SEEDS = [
    {"city": "Chicago", "state": "IL", "region": "Midwest", "lat": 41.8781, "lng": -87.6298},
    {"city": "Dallas", "state": "TX", "region": "Southwest", "lat": 32.7767, "lng": -96.7970},
    {"city": "Los Angeles", "state": "CA", "region": "West", "lat": 34.0522, "lng": -118.2437},
    {"city": "Atlanta", "state": "GA", "region": "Southeast", "lat": 33.7490, "lng": -84.3880},
    {"city": "New York", "state": "NY", "region": "Northeast", "lat": 40.7128, "lng": -74.0060},
    {"city": "Houston", "state": "TX", "region": "Southwest", "lat": 29.7604, "lng": -95.3698},
    {"city": "Memphis", "state": "TN", "region": "Southeast", "lat": 35.1495, "lng": -90.0490},
    {"city": "Columbus", "state": "OH", "region": "Midwest", "lat": 39.9612, "lng": -82.9988},
    {"city": "Indianapolis", "state": "IN", "region": "Midwest", "lat": 39.7684, "lng": -86.1581},
    {"city": "Louisville", "state": "KY", "region": "Southeast", "lat": 38.2527, "lng": -85.7585},
    {"city": "Kansas City", "state": "MO", "region": "Midwest", "lat": 39.0997, "lng": -94.5786},
    {"city": "Phoenix", "state": "AZ", "region": "West", "lat": 33.4484, "lng": -112.0740},
    {"city": "Seattle", "state": "WA", "region": "West", "lat": 47.6062, "lng": -122.3321},
    {"city": "Miami", "state": "FL", "region": "Southeast", "lat": 25.7617, "lng": -80.1918},
    {"city": "Philadelphia", "state": "PA", "region": "Northeast", "lat": 39.9526, "lng": -75.1652},
    {"city": "Denver", "state": "CO", "region": "West", "lat": 39.7392, "lng": -104.9903},
    {"city": "Nashville", "state": "TN", "region": "Southeast", "lat": 36.1627, "lng": -86.7816},
    {"city": "Charlotte", "state": "NC", "region": "Southeast", "lat": 35.2271, "lng": -80.8431},
    {"city": "Minneapolis", "state": "MN", "region": "Midwest", "lat": 44.9778, "lng": -93.2650},
    {"city": "Portland", "state": "OR", "region": "West", "lat": 45.5051, "lng": -122.6750}
]

def fetch_osm_warehouses():
    """Fetches real warehouse coordinates using Overpass API."""
    print("Attempting to fetch warehouse coordinates from Overpass API...")
    query = """
    [out:json][timeout:30];
    area["ISO3166-1"="US"]->.searchArea;
    (
      node["building"="warehouse"](area.searchArea);
      way["building"="warehouse"](area.searchArea);
    );
    out center 150;
    """
    try:
        url = "https://overpass-api.de/api/interpreter"
        response = requests.post(url, data=query, timeout=15)
        response.raise_for_status()
        data = response.json()
        elements = data.get("elements", [])
        seeds = []
        for el in elements:
            lat = el.get("lat") or el.get("center", {}).get("lat")
            lon = el.get("lon") or el.get("center", {}).get("lon")
            if lat and lon:
                # Get operator name or node name if available, otherwise generic
                tags = el.get("tags", {})
                name = tags.get("name") or tags.get("operator") or "OSM Warehouse"
                seeds.append({"lat": lat, "lng": lon, "name": name})
        print(f"Successfully fetched {len(seeds)} warehouse seeds from Overpass API.")
        return seeds
    except Exception as e:
        print(f"Failed to fetch from Overpass API ({e}). Falling back to local cities seed pool.")
        return []

def get_closest_city_seed(lat, lng):
    """Finds the closest city seed to standardise city, state, region."""
    min_dist = float('inf')
    best_seed = CITY_SEEDS[0]
    for s in CITY_SEEDS:
        dist = math.sqrt((s["lat"] - lat)**2 + (s["lng"] - lng)**2)
        if dist < min_dist:
            min_dist = dist
            best_seed = s
    return best_seed

def generate_records():
    # 1. Fetch OSM seeds
    osm_seeds = fetch_osm_warehouses()
    
    # 2. Build 80 standard records
    records = []
    
    # Tier Weights: Tier 1=15%, Tier 2=40%, Tier 3=45%
    # For exactly 80 records, we can do Tier 1=12, Tier 2=32, Tier 3=36
    tiers = ["Tier 1"] * 12 + ["Tier 2"] * 32 + ["Tier 3"] * 36
    random.shuffle(tiers)
    
    for i in range(80):
        wh_id = f"WH-{i+1:03d}"
        tier = tiers[i]
        
        # Decide location
        if i < len(osm_seeds):
            lat = osm_seeds[i]["lat"]
            lng = osm_seeds[i]["lng"]
            osm_name = osm_seeds[i]["name"]
            # Apply tiny jitter to ensure it's synthetic
            lat += random.uniform(-0.01, 0.01)
            lng += random.uniform(-0.01, 0.01)
            base_seed = get_closest_city_seed(lat, lng)
            city = base_seed["city"]
            state = base_seed["state"]
            region = base_seed["region"]
        else:
            base_seed = random.choice(CITY_SEEDS)
            lat = base_seed["lat"] + random.uniform(-0.35, 0.35)
            lng = base_seed["lng"] + random.uniform(-0.35, 0.35)
            city = base_seed["city"]
            state = base_seed["state"]
            region = base_seed["region"]
            osm_name = f"{city} Distribution Center {random.randint(1, 9)}"
            
        operator = random.choice(OPERATORS)
        name = f"{operator} {city} {tier.replace('Tier ', 'T')} Hub" if "OSM" in osm_name or "Warehouse" in osm_name else f"{operator} {osm_name}"
        
        # Ranges & Stats
        # Utilization: Gaussian mean=75%, σ=12%, clamped 10–100%
        util = max(10.0, min(100.0, random.normalvariate(75.0, 12.0)))
        util = round(util, 1)
        
        # SLA: Gaussian mean=94%, σ=4%, clamped 60–100%
        sla = max(60.0, min(100.0, random.normalvariate(94.0, 4.0)))
        sla = round(sla, 1)
        
        # Tier-based parameters
        if tier == "Tier 1":
            sq_ft = random.randint(400000, 1200000)
            capacity = random.randint(10000, 40000)
            radius = random.randint(300, 600)
            pop = round(random.uniform(5.0, 25.0), 1)
            dock_doors = int(sq_ft / 10000) + random.randint(-5, 5)
        elif tier == "Tier 2":
            sq_ft = random.randint(150000, 400000)
            capacity = random.randint(4000, 10000)
            radius = random.randint(150, 300)
            pop = round(random.uniform(1.5, 8.0), 1)
            dock_doors = int(sq_ft / 8000) + random.randint(-3, 3)
        else: # Tier 3
            sq_ft = random.randint(30000, 150000)
            capacity = random.randint(800, 4000)
            radius = random.randint(50, 150)
            pop = round(random.uniform(0.2, 2.0), 1)
            dock_doors = int(sq_ft / 6000) + random.randint(-2, 2)
            
        avg_proc_hrs = round(random.uniform(1.5, 6.0), 1)
        cold_storage = random.random() < 0.30
        rail_access = random.random() < 0.22
        hazmat = random.random() < 0.18
        
        automation = random.choice(["None", "Basic", "Moderate", "High", "Full"])
        owner_type = random.choice(["Private", "Public REIT", "Government", "Cooperative"])
        year_opened = random.randint(1995, 2024)
        
        # Last audit date (last 2 years)
        days_offset = random.randint(0, 730)
        audit_ts = datetime.now().timestamp() - (days_offset * 86400)
        last_audit = datetime.fromtimestamp(audit_ts).strftime("%Y-%m-%d")
        
        records.append({
            "id": wh_id,
            "name": name,
            "operator": operator,
            "tier": tier,
            "latitude": round(lat, 5),
            "longitude": round(lng, 5),
            "city": city,
            "state": state,
            "region": region,
            "sq_ft": sq_ft,
            "capacity_pallets": capacity,
            "utilization_pct": util,
            "sla_on_time_pct": sla,
            "avg_processing_hrs": avg_proc_hrs,
            "service_radius_mi": radius,
            "pop_reach_millions": pop,
            "dock_doors": max(1, dock_doors),
            "cold_storage": cold_storage,
            "hazmat_certified": hazmat,
            "rail_access": rail_access,
            "automation_level": automation,
            "owner_type": owner_type,
            "year_opened": year_opened,
            "last_audit_date": last_audit,
            "is_synthetic": True,
            "edge_case_flag": ""
        })
        
    # 3. Add the 7 edge cases
    edge_cases = [
        {
            "id": "WH-EC1",
            "name": "Over-Capacity Stress Test Hub",
            "operator": "Prologis",
            "tier": "Tier 1",
            "latitude": 41.8781,
            "longitude": -87.6298,
            "city": "Chicago",
            "state": "IL",
            "region": "Midwest",
            "sq_ft": 850000,
            "capacity_pallets": 25000,
            "utilization_pct": 100.0,
            "sla_on_time_pct": 61.2,
            "avg_processing_hrs": 18.5,
            "service_radius_mi": 400,
            "pop_reach_millions": 12.5,
            "dock_doors": 80,
            "cold_storage": True,
            "hazmat_certified": False,
            "rail_access": True,
            "automation_level": "High",
            "owner_type": "Private",
            "year_opened": 2015,
            "last_audit_date": "2024-05-15",
            "is_synthetic": True,
            "edge_case_flag": "OVER_CAPACITY"
        },
        {
            "id": "WH-EC2",
            "name": "Ghost Facility Center",
            "operator": "GLP",
            "tier": "Tier 3",
            "latitude": 32.7767,
            "longitude": -96.7970,
            "city": "Dallas",
            "state": "TX",
            "region": "Southwest",
            "sq_ft": 50000,
            "capacity_pallets": 0,
            "utilization_pct": 0.0,
            "sla_on_time_pct": 0.0,
            "avg_processing_hrs": 0.0,
            "service_radius_mi": 0,
            "pop_reach_millions": 0.0,
            "dock_doors": 10,
            "cold_storage": False,
            "hazmat_certified": False,
            "rail_access": False,
            "automation_level": "None",
            "owner_type": "Private",
            "year_opened": 2000,
            "last_audit_date": "2024-01-10",
            "is_synthetic": True,
            "edge_case_flag": "CLOSED_FACILITY"
        },
        {
            "id": "WH-EC3",
            "name": "Missing Coords Facility",
            "operator": "CBRE Investment Mgmt",
            "tier": "Tier 2",
            "latitude": None,
            "longitude": None,
            "city": "Unknown",
            "state": "",
            "region": "Unknown",
            "sq_ft": 200000,
            "capacity_pallets": 6000,
            "utilization_pct": 74.5,
            "sla_on_time_pct": 93.8,
            "avg_processing_hrs": 4.2,
            "service_radius_mi": 200,
            "pop_reach_millions": 3.2,
            "dock_doors": 30,
            "cold_storage": True,
            "hazmat_certified": True,
            "rail_access": False,
            "automation_level": "Moderate",
            "owner_type": "Public REIT",
            "year_opened": 2012,
            "last_audit_date": "2024-09-20",
            "is_synthetic": True,
            "edge_case_flag": "MISSING_COORDS"
        },
        {
            "id": "WH-EC4",
            "name": "Extreme Rural Hub",
            "operator": "C.H. Robinson",
            "tier": "Tier 1",
            "latitude": 48.55,
            "longitude": -109.68,
            "city": "Havre",
            "state": "MT",
            "region": "West",
            "sq_ft": 500000,
            "capacity_pallets": 15000,
            "utilization_pct": 68.2,
            "sla_on_time_pct": 95.1,
            "avg_processing_hrs": 3.5,
            "service_radius_mi": 600,
            "pop_reach_millions": 0.04,
            "dock_doors": 40,
            "cold_storage": False,
            "hazmat_certified": False,
            "rail_access": True,
            "automation_level": "Moderate",
            "owner_type": "Cooperative",
            "year_opened": 2019,
            "last_audit_date": "2024-08-14",
            "is_synthetic": True,
            "edge_case_flag": "LOW_POP_DENSITY"
        },
        {
            "id": "WH-EC5",
            "name": "Mega-Hub Outlier",
            "operator": "Amazon Logistics",
            "tier": "Tier 1",
            "latitude": 34.0522,
            "longitude": -118.2437,
            "city": "Los Angeles",
            "state": "CA",
            "region": "West",
            "sq_ft": 3200000,
            "capacity_pallets": 95000,
            "utilization_pct": 89.6,
            "sla_on_time_pct": 98.4,
            "avg_processing_hrs": 2.1,
            "service_radius_mi": 500,
            "pop_reach_millions": 42.1,
            "dock_doors": 480,
            "cold_storage": True,
            "hazmat_certified": True,
            "rail_access": True,
            "automation_level": "Full",
            "owner_type": "Private",
            "year_opened": 2022,
            "last_audit_date": "2024-10-05",
            "is_synthetic": True,
            "edge_case_flag": "STATISTICAL_OUTLIER"
        },
        {
            "id": "WH-EC6",
            "name": "Stale Audit Record DC",
            "operator": "FedEx Supply Chain",
            "tier": "Tier 2",
            "latitude": 33.7490,
            "longitude": -84.3880,
            "city": "Atlanta",
            "state": "GA",
            "region": "Southeast",
            "sq_ft": 250000,
            "capacity_pallets": 8000,
            "utilization_pct": 78.4,
            "sla_on_time_pct": 94.2,
            "avg_processing_hrs": 4.0,
            "service_radius_mi": 250,
            "pop_reach_millions": 5.8,
            "dock_doors": 24,
            "cold_storage": False,
            "hazmat_certified": False,
            "rail_access": False,
            "automation_level": "Basic",
            "owner_type": "Public REIT",
            "year_opened": 2010,
            "last_audit_date": "2018-03-01",
            "is_synthetic": True,
            "edge_case_flag": "STALE_AUDIT"
        },
        {
            "id": "WH-EC7",
            "name": "Null SLA Facility",
            "operator": "RySupply Chain",
            "tier": "Tier 3",
            "latitude": 40.7128,
            "longitude": -74.0060,
            "city": "New York",
            "state": "NY",
            "region": "Northeast",
            "sq_ft": 80000,
            "capacity_pallets": 2500,
            "utilization_pct": 72.1,
            "sla_on_time_pct": None,
            "avg_processing_hrs": 4.5,
            "service_radius_mi": 100,
            "pop_reach_millions": 18.2,
            "dock_doors": 12,
            "cold_storage": False,
            "hazmat_certified": True,
            "rail_access": False,
            "automation_level": "Moderate",
            "owner_type": "Private",
            "year_opened": 2014,
            "last_audit_date": "2024-07-22",
            "is_synthetic": True,
            "edge_case_flag": "MISSING_SLA"
        }
    ]
    
    all_records = records + edge_cases
    
    # 4. Perform Intelligence Enrichment
    # We need regional means of utilization for standard / valid records
    region_utils = {}
    for r in all_records:
        reg = r["region"]
        util = r["utilization_pct"]
        if reg != "Unknown" and util is not None:
            region_utils.setdefault(reg, []).append(util)
            
    region_means = {reg: sum(utils)/len(utils) for reg, utils in region_utils.items() if utils}
    
    for r in all_records:
        reg = r["region"]
        util = r["utilization_pct"]
        sla = r["sla_on_time_pct"]
        pop = r["pop_reach_millions"]
        year = r["year_opened"]
        
        # util_vs_regional_avg
        if reg in region_means and util is not None:
            r["util_vs_regional_avg"] = round(util - region_means[reg], 1)
        else:
            r["util_vs_regional_avg"] = 0.0
            
        # util_status
        if util is None:
            r["util_status"] = "Unknown"
        else:
            r["util_status"] = "Critical" if util >= 95 else "High" if util >= 85 else "Normal" if util >= 50 else "Underutilized"
            
        # sla_status
        if sla is None:
            r["sla_status"] = "Unknown"
        else:
            r["sla_status"] = "Excellent" if sla >= 97 else "Good" if sla >= 93 else "At Risk" if sla >= 85 else "Failing"
            
        # strategic_score = round((util*0.3 + sla*0.5 + min(pop_reach,25)/25*20), 1)
        # Note: handle null SLA or utilization gracefully
        calc_util = util if util is not None else 0.0
        calc_sla = sla if sla is not None else 90.0 # fallback for score calc
        calc_pop = pop if pop is not None else 0.0
        r["strategic_score"] = round((calc_util * 0.3 + calc_sla * 0.5 + min(calc_pop, 25.0) / 25.0 * 20), 1)
        
        # age_years
        r["age_years"] = 2025 - year
        
        # efficiency_index = round((sla/100) * (1 - util/200) * 100, 1)
        if sla is None or util is None:
            r["efficiency_index"] = 0.0
        else:
            r["efficiency_index"] = round((sla / 100.0) * (1.0 - util / 200.0) * 100.0, 1)
            
    return all_records

def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    target_dir = os.path.join(script_dir, "mock-data")
    os.makedirs(target_dir, exist_ok=True)
    records = generate_records()
    
    # Save warehouse_mock_data_SYNTHETIC.json
    json_out = {
        "_meta": {
            "title": "Warehouse Network Heatmap Synthetic Dataset",
            "generated_at": datetime.utcnow().isoformat() + "Z",
            "is_synthetic": True,
            "warning": "ALL RECORDS ARE SYNTHETIC. Do not use for operational decisions."
        },
        "records": records
    }
    
    json_path = os.path.join(target_dir, "warehouse_mock_data_SYNTHETIC.json")
    with open(json_path, "w") as f:
        json.dump(json_out, f, indent=2)
    print(f"Created {json_path}")
    
    # Save warehouse_mock_data_SYNTHETIC.csv
    df = pd.DataFrame(records)
    csv_path = os.path.join(target_dir, "warehouse_mock_data_SYNTHETIC.csv")
    df.to_csv(csv_path, index=False)
    print(f"Created {csv_path}")
    
    # Save data_dictionary_SYNTHETIC.json
    dictionary = {
        "title": "Data Dictionary - Warehouse Network Heatmap",
        "description": "Schema definition for the Warehouse Network Heatmap synthetic dataset.",
        "is_synthetic": True,
        "fields": {
            "id": "Unique identifier (WH-NNN or WH-ECN for edge cases)",
            "name": "Human-readable facility name",
            "operator": "Logistics company operating the warehouse",
            "tier": "Tier classification: Tier 1 (National Hub), Tier 2 (Regional), Tier 3 (Local)",
            "latitude": "WGS84 latitude coordinate",
            "longitude": "WGS84 longitude coordinate",
            "city": "US city location",
            "state": "2-letter US state code",
            "region": "US Census region",
            "sq_ft": "Total indoor floor area in square feet",
            "capacity_pallets": "Maximum storage capacity in standard pallet positions",
            "utilization_pct": "Current floor space utilization percentage (0-100)",
            "sla_on_time_pct": "90-day trailing on-time shipment percentage (60-100)",
            "avg_processing_hrs": "Average dock-to-shelf and pick-to-pack processing time in hours",
            "service_radius_mi": "Delivery and fulfillment service radius in miles",
            "pop_reach_millions": "Estimated population reachable within the service radius",
            "dock_doors": "Number of active loading dock doors",
            "cold_storage": "Refrigeration/freezer capability flag",
            "hazmat_certified": "Hazardous materials certification flag",
            "rail_access": "Direct link to local rail infrastructure flag",
            "automation_level": "Automation scale: None, Basic, Moderate, High, Full",
            "owner_type": "Ownership type: Private, Public REIT, Government, Cooperative",
            "year_opened": "Year of initial opening or major retrofitting",
            "last_audit_date": "ISO 8601 date of the most recent safety and compliance audit",
            "is_synthetic": "Flag identifying synthetic data (always True)",
            "edge_case_flag": "Identifier for test/edge records: OVER_CAPACITY, CLOSED_FACILITY, MISSING_COORDS, LOW_POP_DENSITY, STATISTICAL_OUTLIER, STALE_AUDIT, MISSING_SLA, or empty string for standard records",
            "util_vs_regional_avg": "Utilization difference from Census region average",
            "util_status": "Human-readable utilization category: Underutilized, Normal, High, Critical",
            "sla_status": "Human-readable SLA performance category: Failing, At Risk, Good, Excellent",
            "strategic_score": "Composite value indicating facility score based on utilization, SLA, and population reach",
            "age_years": "Age of the facility in years based on 2025 baseline",
            "efficiency_index": "Compound metric reflecting throughput relative to utilization"
        }
    }
    
    dict_path = os.path.join(target_dir, "data_dictionary_SYNTHETIC.json")
    with open(dict_path, "w") as f:
        json.dump(dictionary, f, indent=2)
    print(f"Created {dict_path}")

if __name__ == "__main__":
    main()
