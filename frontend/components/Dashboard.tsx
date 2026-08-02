"use client";

import React, { useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { 
  Download, Filter, Globe2, BarChart3, Users, Building2,
  ChevronDown, Info, AlertTriangle, ShieldCheck, Target, Crosshair, Menu, X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const MapComponent = dynamic(() => import("./MapComponent"), { ssr: false });

function Accordion({ title, icon: Icon, defaultOpen = false, children, iconColor = "text-infocreon-amber" }: any) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-infocreon-amber/20 rounded-lg bg-infocreon-bg overflow-hidden shadow-md">
      <button 
        onClick={() => setOpen(!open)} 
        className="w-full px-4 py-2.5 flex items-center justify-between bg-white/5 hover:bg-white/10 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Icon className={`w-3.5 h-3.5 ${iconColor}`} />
          <span className="text-[10px] font-bold uppercase tracking-widest text-infocreon-primary">{title}</span>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-infocreon-secondary transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }} 
            animate={{ height: "auto", opacity: 1 }} 
            exit={{ height: 0, opacity: 0 }} 
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-3 border-t border-infocreon-amber/20">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);

  useEffect(() => {
    if (selectedWarehouseId) {
      setIsPanelOpen(true);
    }
  }, [selectedWarehouseId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPanelOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filters
  const [tier, setTier] = useState("All");
  const [region, setRegion] = useState("All");

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (tier && tier !== "All") query.append("tier", tier);
      if (region && region !== "All") query.append("region", region);

      const [whRes, statsRes] = await Promise.all([
        fetch(`${API_BASE}/api/warehouses?${query.toString()}`),
        fetch(`${API_BASE}/api/stats?${query.toString()}`)
      ]);

      if (whRes.ok) setWarehouses(await whRes.json());
      if (statsRes.ok) setStats(await statsRes.json());
    } catch (e) {
      console.error("Failed to fetch dashboard data:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [tier, region]);

  const downloadCSV = () => {
    const query = new URLSearchParams();
    if (tier && tier !== "All") query.append("tier", tier);
    if (region && region !== "All") query.append("region", region);
    window.open(`${API_BASE}/api/download/csv?${query.toString()}`, "_blank");
  };

  // Derived calculations
  const totalCapacity = useMemo(() => warehouses.reduce((acc, w) => acc + (w.capacity_pallets || 0), 0), [warehouses]);

  const topOperators = useMemo(() => {
    const data: Record<string, { count: number; cap: number; pop: number }> = {};
    warehouses.forEach(w => {
      if (!data[w.operator]) data[w.operator] = { count: 0, cap: 0, pop: 0 };
      data[w.operator].count += 1;
      data[w.operator].cap += (w.capacity_pallets || 0);
      data[w.operator].pop += (w.pop_reach_millions || 0);
    });
    return Object.entries(data).sort((a, b) => b[1].cap - a[1].cap).slice(0, 3);
  }, [warehouses]);

  const atRiskCount = useMemo(() => warehouses.filter(w => w.sla_status === "At Risk" || w.sla_status === "Failing").length, [warehouses]);

  return (
    <div className="relative w-full h-[100vh] text-infocreon-primary overflow-hidden bg-infocreon-bg">
      
      {/* Fullscreen Map Area */}
      <div className="absolute inset-0 z-0">
        
        <div className="relative w-full h-full">
          {/* Header Overlay */}
          <div className="absolute top-0 left-0 w-full z-[400] pointer-events-none p-5">
            <div className="flex items-start justify-between">
              <div className="bg-infocreon-bg/70 backdrop-blur-md border border-infocreon-amber/30 p-3 rounded-xl shadow-[0_0_20px_rgba(244,180,0,0.15)] pointer-events-auto">
                <div className="flex items-center gap-2 mb-1">
                  <div className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-infocreon-amber opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-infocreon-amber"></span>
                  </div>
                  <h2 className="text-[10px] font-bold uppercase tracking-widest text-infocreon-amber">Infocreon Internship</h2>
                </div>
                <h1 className="text-xl font-black text-infocreon-primary tracking-tight">Warehouse Network Heatmap</h1>
                <p className="text-[10px] text-infocreon-secondary font-medium uppercase tracking-widest mt-0.5">Supply Chain Intelligence Platform</p>
              </div>
            </div>
          </div>

          <div className="absolute top-5 right-5 z-[400] flex gap-3">
            <button 
              onClick={() => setIsInfoModalOpen(true)}
              className="bg-infocreon-bg/80 backdrop-blur-md border border-infocreon-amber/30 p-3 rounded-xl shadow-[0_0_20px_rgba(244,180,0,0.15)] text-infocreon-primary hover:text-infocreon-amber hover:bg-white/10 transition-colors flex items-center group pointer-events-auto"
            >
              <Info className="w-5 h-5 group-hover:scale-110 transition-transform" />
            </button>

            <button 
              onClick={() => setIsPanelOpen(true)}
              className="bg-infocreon-bg/80 backdrop-blur-md border border-infocreon-amber/30 p-3 rounded-xl shadow-[0_0_20px_rgba(244,180,0,0.15)] text-infocreon-amber hover:bg-white/10 transition-colors flex items-center gap-2 group pointer-events-auto"
            >
              <Menu className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold uppercase tracking-widest hidden md:inline">Intelligence Panel</span>
            </button>
          </div>

          {loading && (
            <div className="absolute inset-0 z-[500] bg-infocreon-bg/50 backdrop-blur-sm flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-infocreon-amber/20 border-t-infocreon-amber rounded-full animate-spin"></div>
                <p className="text-infocreon-amber font-mono text-[10px] tracking-widest animate-pulse">SYNCING RAIL DATA...</p>
              </div>
            </div>
          )}

          <MapComponent 
            warehouses={warehouses} 
            selectedId={selectedWarehouseId}
            onSelect={setSelectedWarehouseId}
          />
        </div>
      </div>

      {/* Dynamic Intelligence Panel */}
      <AnimatePresence>
        {isPanelOpen && (
          <motion.div 
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 w-full h-full md:w-[450px] flex flex-col bg-infocreon-bg/95 backdrop-blur-xl border-l border-infocreon-amber/20 shadow-2xl z-[500]"
          >
            
            {/* Fixed Header & Filters (No Scroll) */}
            <div className="p-4 border-b border-infocreon-amber/20 bg-infocreon-bg/50 z-20">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-infocreon-amber opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-infocreon-amber"></span>
                  </div>
                  <h2 className="text-[10px] font-bold uppercase tracking-widest text-infocreon-amber">Dynamic Intelligence Panel</h2>
                </div>
                <button 
                  onClick={() => setIsPanelOpen(false)} 
                  className="text-infocreon-secondary hover:text-infocreon-primary transition-colors bg-white/5 hover:bg-white/10 p-1.5 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-[9px] uppercase tracking-widest text-infocreon-secondary font-bold">Tier Filter</label>
              <select 
                value={tier} onChange={e => setTier(e.target.value)}
                className="bg-[#121816] border border-infocreon-amber/25 text-infocreon-primary text-xs rounded-md focus:ring-1 focus:ring-infocreon-amber focus:border-infocreon-amber hover:border-infocreon-amber/50 block w-full p-1.5 outline-none cursor-pointer transition-colors"
              >
                <option className="bg-[#121816] text-infocreon-primary" value="All">All Tiers</option>
                <option className="bg-[#121816] text-infocreon-primary" value="Tier 1">Tier 1 (Hubs)</option>
                <option className="bg-[#121816] text-infocreon-primary" value="Tier 2">Tier 2 (Regional)</option>
                <option className="bg-[#121816] text-infocreon-primary" value="Tier 3">Tier 3 (Local)</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[9px] uppercase tracking-widest text-infocreon-secondary font-bold">Region Filter</label>
              <select 
                value={region} onChange={e => setRegion(e.target.value)}
                className="bg-[#121816] border border-infocreon-amber/25 text-infocreon-primary text-xs rounded-md focus:ring-1 focus:ring-infocreon-amber focus:border-infocreon-amber hover:border-infocreon-amber/50 block w-full p-1.5 outline-none cursor-pointer transition-colors"
              >
                <option className="bg-[#121816] text-infocreon-primary" value="All">National (All)</option>
                <option className="bg-[#121816] text-infocreon-primary" value="Northeast">Northeast</option>
                <option className="bg-[#121816] text-infocreon-primary" value="Southeast">Southeast</option>
                <option className="bg-[#121816] text-infocreon-primary" value="Southwest">Southwest</option>
                <option className="bg-[#121816] text-infocreon-primary" value="Midwest">Midwest</option>
                <option className="bg-[#121816] text-infocreon-primary" value="West">West</option>
              </select>
            </div>
          </div>
          
          {/* Executive Metrics Strip */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            <div className="bg-white/5 rounded-lg p-2 border border-infocreon-amber/20 text-center">
              <p className="text-[9px] text-infocreon-secondary uppercase font-bold tracking-wider mb-0.5">Nodes</p>
              <p className="text-sm font-bold text-infocreon-primary">{stats?.count || 0}</p>
            </div>
            <div className="bg-white/5 rounded-lg p-2 border border-infocreon-amber/20 text-center">
              <p className="text-[9px] text-infocreon-secondary uppercase font-bold tracking-wider mb-0.5">Util %</p>
              <p className="text-sm font-bold text-infocreon-amber">{stats?.avg_util?.toFixed(0) || 0}</p>
            </div>
            <div className="bg-white/5 rounded-lg p-2 border border-infocreon-amber/20 text-center">
              <p className="text-[9px] text-infocreon-secondary uppercase font-bold tracking-wider mb-0.5">SLA %</p>
              <p className="text-sm font-bold text-infocreon-sage">{stats?.avg_sla?.toFixed(0) || 0}</p>
            </div>
            <div className="bg-white/5 rounded-lg p-2 border border-infocreon-amber/20 text-center">
              <p className="text-[9px] text-infocreon-secondary uppercase font-bold tracking-wider mb-0.5">Reach</p>
              <p className="text-sm font-bold text-infocreon-coral">{stats?.pop_reach?.toFixed(0) || 0}M</p>
            </div>
          </div>
        </div>

        {/* Scrollable Intelligence Accordions */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4 pb-24 bg-transparent">
          
          {/* Charts Moved into Sidebar */}
          <div className="bg-white/5 border border-infocreon-amber/10 rounded-lg p-4 mb-2 shadow-inner">
            <h3 className="text-xs font-bold uppercase tracking-widest text-infocreon-secondary mb-4 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-infocreon-sage" /> Network Distribution
            </h3>
            <div className="space-y-6">
              
              {/* Tier Chart */}
              <div>
                <h4 className="text-[10px] uppercase tracking-wider font-bold text-infocreon-secondary mb-3">Capacity by Tier Classification</h4>
                <div className="space-y-2">
                  {(() => {
                    const breakdown = stats?.tier_breakdown || {};
                    const maxCount = Math.max(1, ...Object.values(breakdown) as number[]);
                    return Object.entries(breakdown).sort((a: any, b: any) => b[1] - a[1]).map(([t, count]: any) => {
                      const pct = (count / maxCount) * 100;
                      const color = t === 'Tier 1' ? '#F4B400' : t === 'Tier 2' ? '#7FB069' : '#E76F51';
                      return (
                        <div key={t} className="flex items-center gap-3 text-xs">
                          <span className="w-14 text-infocreon-secondary font-medium">{t}</span>
                          <div className="flex-1 bg-black/40 rounded-full h-1.5 overflow-hidden relative">
                            <div 
                              className="absolute top-0 left-0 h-full rounded-full transition-all duration-1000 ease-out" 
                              style={{ width: `${pct}%`, backgroundColor: color }}
                            />
                          </div>
                          <span className="w-10 text-right text-infocreon-primary font-mono">{count}</span>
                        </div>
                      );
                    });
                  })()}
                  {(!stats?.tier_breakdown || Object.keys(stats.tier_breakdown).length === 0) && (
                    <p className="text-xs text-slate-600 py-2">No tier data available.</p>
                  )}
                </div>
              </div>

              {/* Region Chart */}
              <div>
                <h4 className="text-[10px] uppercase tracking-wider font-bold text-infocreon-secondary mb-3">Concentration by Geographic Region</h4>
                <div className="space-y-2">
                  {(() => {
                    const breakdown = stats?.region_breakdown || {};
                    const maxCount = Math.max(1, ...Object.values(breakdown) as number[]);
                    const colors = ['#F4B400', '#7FB069', '#E76F51'];
                    return Object.entries(breakdown).sort((a: any, b: any) => b[1] - a[1]).map(([r, count]: any, idx) => {
                      const pct = (count / maxCount) * 100;
                      const color = colors[idx % 3];
                      return (
                        <div key={r} className="flex items-center gap-3 text-xs">
                          <span className="w-20 text-infocreon-secondary font-medium truncate">{r}</span>
                          <div className="flex-1 bg-black/40 rounded-full h-1.5 overflow-hidden relative">
                            <div 
                              className="absolute top-0 left-0 h-full rounded-full transition-all duration-1000 ease-out" 
                              style={{ width: `${pct}%`, backgroundColor: color }}
                            />
                          </div>
                          <span className="w-10 text-right text-infocreon-primary font-mono">{count}</span>
                        </div>
                      );
                    });
                  })()}
                  {(!stats?.region_breakdown || Object.keys(stats.region_breakdown).length === 0) && (
                    <p className="text-xs text-infocreon-secondary py-2">No regional data available.</p>
                  )}
                </div>
              </div>

            </div>
          </div>

          <Accordion title="Strategic Intelligence" icon={Target} iconColor="text-infocreon-coral" defaultOpen={true}>
            <ul className="space-y-2 text-xs text-infocreon-secondary">
              <li className="flex gap-2 items-start"><Crosshair className="w-3 h-3 text-infocreon-amber mt-0.5 shrink-0"/> <span><strong className="text-white">Capacity Concentration:</strong> Top 3 operators control {((topOperators.reduce((a, b) => a + b[1].cap, 0) / (totalCapacity || 1)) * 100).toFixed(1)}% of filtered pallets.</span></li>
              <li className="flex gap-2 items-start"><Crosshair className="w-3 h-3 text-infocreon-coral mt-0.5 shrink-0"/> <span><strong className="text-white">Risk Exposure:</strong> {atRiskCount} facilities currently flagging SLA decay beneath 90%.</span></li>
              <li className="flex gap-2 items-start"><Crosshair className="w-3 h-3 text-infocreon-sage mt-0.5 shrink-0"/> <span><strong className="text-white">Utilization Efficiency:</strong> Network average running at {stats?.avg_util?.toFixed(1)}% optimal capacity.</span></li>
            </ul>
          </Accordion>

          <Accordion title="Why This Matters" icon={AlertTriangle} iconColor="text-infocreon-amber" defaultOpen={true}>
            <ul className="list-disc pl-4 text-xs text-infocreon-secondary space-y-1.5 marker:text-infocreon-amber">
              <li>The physical supply chain represents critical systemic risk and serves as a leading indicator of network failure.</li>
              <li>Monitoring node utilization and SLA health enables predictive resilience against massive supply shocks.</li>
              <li>Operator concentration directly exposes the logistics network to single-point-of-failure vulnerability.</li>
            </ul>
          </Accordion>

          <Accordion title="Who Controls This Rail" icon={Globe2} iconColor="text-infocreon-sage" defaultOpen={true}>
            <table className="w-full text-left text-xs">
              <thead className="text-[9px] uppercase tracking-widest text-infocreon-secondary border-b border-infocreon-amber/20">
                <tr>
                  <th className="pb-1 font-semibold">Operator</th>
                  <th className="pb-1 font-semibold text-right">Nodes</th>
                  <th className="pb-1 font-semibold text-right">Capacity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-infocreon-amber/10">
                {topOperators.map(([op, data]: any, i) => (
                  <tr key={op} className="hover:bg-white/5">
                    <td className="py-2 flex items-center gap-1.5 text-infocreon-primary font-medium">
                      <span className={`w-3 h-3 rounded-full flex items-center justify-center text-[8px] font-bold ${i === 0 ? 'bg-infocreon-amber/20 text-infocreon-amber' : 'bg-white/10 text-infocreon-secondary'}`}>{i+1}</span>
                      <span className="truncate max-w-[100px]" title={op}>{op}</span>
                    </td>
                    <td className="py-2 text-right font-mono text-infocreon-sage">{data.count}</td>
                    <td className="py-2 text-right font-mono text-infocreon-amber">{(data.cap / 1000).toFixed(0)}k</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Accordion>

          <Accordion title="Risks & Opportunities" icon={ShieldCheck} iconColor="text-infocreon-sage" defaultOpen={false}>
             <div className="space-y-3 text-xs text-infocreon-primary">
                <div className="bg-infocreon-coral/10 border border-infocreon-coral/20 p-2 rounded-md">
                  <strong className="text-infocreon-coral block mb-1">Systemic Risks</strong>
                  {atRiskCount} nodes are currently flagged for critical SLA decay. Supply shocks are highly probable in these specific regions if utilization spikes.
                </div>
                <div className="bg-infocreon-sage/10 border border-infocreon-sage/20 p-2 rounded-md">
                  <strong className="text-infocreon-sage block mb-1">Strategic Opportunities</strong>
                  Underutilized Tier 3 local hubs present immediate expansion opportunities to rapidly relieve Tier 1 stress bottlenecks.
                </div>
             </div>
          </Accordion>

          <Accordion title="Market Context & Methodology" icon={Info} iconColor="text-infocreon-amber" defaultOpen={false}>
            <p className="text-xs text-infocreon-secondary leading-relaxed">
              Intelligence is aggregated via proprietary synthetic baseline modeling applied to real physical infrastructure coordinates. SLA and Utilization metrics are simulated using bounded Gaussian distributions reflecting regional macroeconomic trends.
            </p>
          </Accordion>

        </div>

        {/* Sticky Footer: Download Action */}
        <div className="absolute bottom-0 left-0 w-full p-4 bg-gradient-to-t from-[#0A0F0C] via-[#0A0F0C]/90 to-transparent pt-8 z-20">
          <button 
            onClick={downloadCSV}
            className="w-full relative group overflow-hidden flex items-center justify-center gap-2 bg-infocreon-amber hover:bg-infocreon-amber/80 text-infocreon-bg font-bold py-2.5 px-4 rounded-lg transition-all shadow-[0_0_15px_rgba(244,180,0,0.3)] hover:shadow-[0_0_20px_rgba(244,180,0,0.5)] border border-infocreon-amber/50 text-xs tracking-wide"
          >
            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[100%] group-hover:animate-[shimmer_1.5s_infinite]"></div>
            <Download className="w-3.5 h-3.5" />
            <span>Download Sample Data</span>
          </button>
        </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Information Modal */}
      <AnimatePresence>
        {isInfoModalOpen && (
          <div className="fixed inset-0 z-[600] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-infocreon-bg border border-infocreon-amber/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-4 border-b border-infocreon-amber/20 flex justify-between items-center bg-white/5">
                <h2 className="text-sm font-bold uppercase tracking-widest text-infocreon-primary flex items-center gap-2">
                  <Info className="w-4 h-4 text-infocreon-amber" /> Project Information
                </h2>
                <button onClick={() => setIsInfoModalOpen(false)} className="text-infocreon-secondary hover:text-infocreon-primary p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4 text-sm text-infocreon-secondary">
                <div className="grid grid-cols-3 gap-2 border-b border-infocreon-amber/10 pb-4">
                  <span className="text-infocreon-primary font-bold">Architect</span>
                  <span className="col-span-2 text-right">Varsha C</span>
                  <span className="text-infocreon-primary font-bold">Batch</span>
                  <span className="col-span-2 text-right">Batch4</span>
                  <span className="text-infocreon-primary font-bold">POC ID</span>
                  <span className="col-span-2 text-right">92</span>
                  <span className="text-infocreon-primary font-bold">GitHub</span>
                  <span className="col-span-2 text-right">varshaviswanz</span>
                </div>
                <div>
                  <h3 className="text-infocreon-amber font-bold uppercase tracking-widest text-[10px] mb-2">Technology Stack</h3>
                  <div className="flex flex-wrap gap-2">
                    {["Next.js", "TypeScript", "Tailwind CSS", "FastAPI", "Leaflet"].map(tech => (
                      <span key={tech} className="bg-white/10 px-2 py-1 rounded text-xs text-infocreon-primary">{tech}</span>
                    ))}
                  </div>
                </div>
                <div className="mt-4 p-3 bg-infocreon-coral/10 border border-infocreon-coral/20 rounded-md text-xs text-infocreon-primary">
                  <strong className="text-infocreon-coral block mb-1">Synthetic Data Notice</strong>
                  All visualization metrics including utilization rates, SLA health, and capacity are generated synthetically via bounded Gaussian distributions for demonstration purposes only.
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
