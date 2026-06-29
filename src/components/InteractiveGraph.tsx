import React, { useState, useMemo } from 'react';
import { Search, Filter, Cpu, Layers, AlertCircle, Sparkles, Database, FileText, ArrowRight, X } from 'lucide-react';
import { useDecisionIntelligence } from '../context/DecisionIntelligenceContext';

interface Node {
  id: string;
  label: string;
  type: 'Task' | 'Document' | 'Dependency' | 'Requirement' | 'Risk' | 'Recommendation';
  x: number;
  y: number;
  desc: string;
  docs: string;
  confidence: number;
  impact: string;
  evidence: string;
  connected: string[];
}

interface Edge {
  source: string;
  target: string;
  label: string;
}

export default function InteractiveGraph() {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  // Helper to determine node status dynamically
  const getNodeStatus = (nodeId: string): 'completed' | 'blocked' | 'active' | 'normal' => {
    if (nodeId === 'node-prd') return 'completed'; // PRD specifications are always completed/compliant
    if (nodeId === 'node-task') {
      return simulationState.dependencyUnblocked ? 'completed' : 'blocked';
    }
    if (nodeId === 'node-pg') {
      return simulationState.dependencyUnblocked ? 'completed' : 'blocked';
    }
    if (nodeId === 'node-retry') {
      return simulationState.dependencyUnblocked ? 'completed' : 'blocked';
    }
    if (nodeId === 'node-webhook') {
      return simulationState.securityApproved ? 'completed' : 'blocked';
    }
    if (nodeId === 'node-risk-drop') {
      return simulationState.dependencyUnblocked ? 'completed' : 'blocked'; // mitigated/completed vs active hazard/blocked
    }
    if (nodeId === 'node-risk-bypass') {
      return simulationState.securityApproved ? 'completed' : 'blocked'; // mitigated/completed vs active hazard/blocked
    }
    if (nodeId === 'node-hmac') {
      return simulationState.securityApproved ? 'completed' : 'active';
    }
    if (nodeId === 'node-iam') {
      return simulationState.dependencyUnblocked ? 'completed' : 'active';
    }
    return 'normal';
  };

  // Helper to get linked relations of a node
  const getNodeRelations = (nodeId: string) => {
    let statusText = 'Active / Proposed';
    let badgeClass = 'bg-blue-950/60 border-blue-800 text-blue-400';
    let reqs: string[] = [];
    let risks: string[] = [];
    let actions: string[] = [];

    const status = getNodeStatus(nodeId);
    if (status === 'completed') {
      statusText = nodeId.startsWith('node-risk') ? 'Mitigated & Secured' : 'Completed / Compliant';
      badgeClass = 'bg-emerald-950/60 border-emerald-800 text-emerald-400';
    } else if (status === 'blocked') {
      statusText = nodeId.startsWith('node-risk') ? 'Active operational hazard' : 'Blocked / Spec Gap';
      badgeClass = 'bg-rose-950/60 border-rose-800 text-rose-400';
    } else if (status === 'active') {
      statusText = 'Active & Pending Setup';
      badgeClass = 'bg-sky-950/60 border-sky-800 text-sky-400';
    } else {
      statusText = 'System Resource';
      badgeClass = 'bg-slate-950/60 border-slate-800 text-slate-400';
    }

    if (nodeId === 'node-task') {
      reqs = ['FR1: Stripe Payment Intents', 'FR2: Dynamic Checkout API'];
      risks = ['HZ-01: Connection Timeout'];
      actions = ['Authorize Production DB Credentials'];
    } else if (nodeId === 'node-prd') {
      reqs = ['All 12 System Functional Specs'];
      risks = ['None'];
      actions = ['None'];
    } else if (nodeId === 'node-pg') {
      reqs = ['FR5: Secure PostgreSQL DB Connection Pool'];
      risks = ['HZ-01: Connection Timeout'];
      actions = ['Authorize Production DB Credentials'];
    } else if (nodeId === 'node-retry') {
      reqs = ['FR5: Retry Queue Transaction Integrity'];
      risks = ['HZ-01: Connection Timeout'];
      actions = ['Authorize Production DB Credentials'];
    } else if (nodeId === 'node-webhook') {
      reqs = ['FR7: Webhook Signature Verification'];
      risks = ['HZ-02: Webhook Signature Bypass Risk'];
      actions = ['Configure Webhook HMAC Verification'];
    } else if (nodeId === 'node-risk-drop') {
      reqs = ['FR5: Secure PostgreSQL DB Connection Pool'];
      risks = ['HZ-01: Connection Timeout'];
      actions = ['Authorize Production DB Credentials'];
    } else if (nodeId === 'node-risk-bypass') {
      reqs = ['FR7: Webhook Signature Verification'];
      risks = ['HZ-02: Webhook Signature Bypass Risk'];
      actions = ['Configure Webhook HMAC Verification'];
    } else if (nodeId === 'node-hmac') {
      reqs = ['FR7: Webhook Signature Verification'];
      risks = ['HZ-02: Webhook Signature Bypass Risk'];
      actions = ['Configure Webhook HMAC Verification'];
    } else if (nodeId === 'node-iam') {
      reqs = ['FR5: Secure PostgreSQL DB Connection Pool'];
      risks = ['HZ-01: Connection Timeout'];
      actions = ['Authorize Production DB Credentials'];
    }

    return { statusText, badgeClass, reqs, risks, actions };
  };

  const { simulationState, highlightedEntity, setHighlightedEntity } = useDecisionIntelligence();

  const nodes: Node[] = [
    { id: 'node-task', label: 'Stripe Payment Intents', type: 'Task', x: 80, y: 150, desc: 'Primary core payment integration task', docs: 'prd_documentation_v2.md', confidence: 95, impact: 'Blocks checkout path if connection drops', evidence: 'Section 4.1 Payment Pipelines', connected: ['node-prd', 'node-pg'] },
    { id: 'node-prd', label: 'PRD Specs v2', type: 'Document', x: 200, y: 70, desc: 'Master software definition and core constraints', docs: 'prd_documentation_v2.md', confidence: 98, impact: 'Foundation for entire requirement matrix', evidence: 'System manifest metadata', connected: ['node-task', 'node-retry', 'node-webhook'] },
    { id: 'node-pg', label: 'Staging PostgreSQL DB', type: 'Dependency', x: 220, y: 220, desc: 'Staging Postgres cloud database instance', docs: 'database_schema_v3.ddl', confidence: 90, impact: 'Blocks queue writing, causes connection drops', evidence: 'DDL config pool size', connected: ['node-task', 'node-retry', 'node-risk-drop', 'node-iam'] },
    { id: 'node-retry', label: 'FR5: Retry Queue', type: 'Requirement', x: 360, y: 150, desc: 'Requirement for failed database transactions and queue retry handles', docs: 'prd_documentation_v2.md', confidence: 92, impact: 'Ensures transactional integrity under spike load', evidence: 'FR5 retry loop spec', connected: ['node-prd', 'node-pg', 'node-risk-drop'] },
    { id: 'node-webhook', label: 'FR7: Webhook Signature', type: 'Requirement', x: 380, y: 60, desc: 'Strict SHA256 HMAC payload authenticity checks', docs: 'security_policies_v1.md', confidence: 96, impact: 'Ensures absolute ingest verification', evidence: 'SOP Webhook Security policy', connected: ['node-prd', 'node-risk-bypass', 'node-hmac'] },
    { id: 'node-risk-drop', label: 'HZ-01: Connection Timeout', type: 'Risk', x: 500, y: 230, desc: 'High load spikes can quickly exhaust DB pool connection resources', docs: 'database_schema_v3.ddl', confidence: 85, impact: '-12% launch confidence, breaks webhook write buffers', evidence: 'Audit code references', connected: ['node-pg', 'node-retry', 'node-iam'] },
    { id: 'node-risk-bypass', label: 'HZ-02: Signature Bypass', type: 'Risk', x: 520, y: 100, desc: 'Malformed webhook payloads can trigger validation skips', docs: 'security_policies_v1.md', confidence: 88, impact: '-15% security compliance, data pollution exposure', evidence: 'Grounding citation security_policies_v1', connected: ['node-webhook', 'node-hmac'] },
    { id: 'node-hmac', label: 'Action: HMAC Validate', type: 'Recommendation', x: 640, y: 110, desc: 'Verify incoming payloads against cloud secret keys before routing', docs: 'security_policies_v1.md', confidence: 94, impact: 'Completely eliminates signature bypass exposure', evidence: 'CISO web standards 2026', connected: ['node-webhook', 'node-risk-bypass'] },
    { id: 'node-iam', label: 'Action: DB IAM Setup', type: 'Recommendation', x: 620, y: 210, desc: 'Authorize PostgreSQL staging instance cloud connection roles', docs: 'database_schema_v3.ddl', confidence: 95, impact: 'Unblocks connection timeout hazard entirely', evidence: 'IAM proxy config specs', connected: ['node-pg', 'node-risk-drop'] }
  ];

  const edges: Edge[] = [
    { source: 'node-prd', target: 'node-task', label: 'Defines' },
    { source: 'node-prd', target: 'node-retry', label: 'Specifies' },
    { source: 'node-prd', target: 'node-webhook', label: 'Specifies' },
    { source: 'node-pg', target: 'node-task', label: 'Binds' },
    { source: 'node-pg', target: 'node-retry', label: 'Backs' },
    { source: 'node-pg', target: 'node-risk-drop', label: 'Vulnerable To' },
    { source: 'node-retry', target: 'node-risk-drop', label: 'Mitigates' },
    { source: 'node-webhook', target: 'node-risk-bypass', label: 'Bypassed By' },
    { source: 'node-hmac', target: 'node-risk-bypass', label: 'Resolves' },
    { source: 'node-iam', target: 'node-risk-drop', label: 'Resolves' }
  ];

  // Filters nodes and edges based on search & filter
  const filteredNodes = useMemo(() => {
    return nodes.filter(n => {
      const matchSearch = n.label.toLowerCase().includes(query.toLowerCase()) || n.desc.toLowerCase().includes(query.toLowerCase());
      const matchFilter = filterType === 'all' || n.type.toLowerCase() === filterType.toLowerCase();
      return matchSearch && matchFilter;
    });
  }, [query, filterType, simulationState]);

  // Check if a node is currently active (or is highlighted by external sync)
  const isHighlighted = (nodeId: string) => {
    if (!highlightedEntity) return false;
    // Semantic linkage
    const lowerId = nodeId.toLowerCase();
    const lowerSync = highlightedEntity.toLowerCase();
    return lowerSync.includes(lowerId) || lowerId.includes(lowerSync) || 
      (lowerSync.includes('fr7') && lowerId.includes('webhook')) ||
      (lowerSync.includes('fr5') && lowerId.includes('retry')) ||
      (lowerSync.includes('hz-01') && lowerId.includes('drop')) ||
      (lowerSync.includes('hz-02') && lowerId.includes('bypass')) ||
      (lowerSync.includes('creds') && lowerId.includes('iam')) ||
      (lowerSync.includes('rollback') && lowerId.includes('iam'));
  };

  const activeNeighbors = useMemo(() => {
    if (!selectedNode) return new Set<string>();
    return new Set<string>([selectedNode.id, ...selectedNode.connected]);
  }, [selectedNode]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4 relative overflow-hidden" id="section-knowledge-graph">
      {/* Dynamic Keyframes for Edge Flows */}
      <style>{`
        @keyframes edgeFlowAnim {
          to {
            stroke-dashoffset: -20;
          }
        }
        .edge-flow {
          stroke-dasharray: 6 4;
          animation: edgeFlowAnim 0.8s infinite linear;
        }
      `}</style>

      {/* Header controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Database className="w-4.5 h-4.5 text-indigo-400" />
          <h2 className="text-xs font-black uppercase text-indigo-300 tracking-wider">
            Knowledge Graph Explorer
          </h2>
        </div>
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search nodes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-[11px] text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 w-36 sm:w-44 transition-all"
            />
          </div>
          {/* Filter */}
          <div className="relative">
            <Filter className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-[11px] text-slate-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer appearance-none"
            >
              <option value="all">All Types</option>
              <option value="task">Tasks</option>
              <option value="document">Documents</option>
              <option value="requirement">Requirements</option>
              <option value="risk">Risks</option>
              <option value="recommendation">Recommendations</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main viewport area */}
      <div className="relative flex flex-col md:flex-row gap-4 h-[340px]">
        {/* SVG Topology */}
        <div className="flex-1 bg-slate-950 border border-slate-850 rounded-xl relative overflow-hidden h-full">
          {/* Background mesh glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.04)_0,transparent_70%)] pointer-events-none" />

          <svg className="w-full h-full" viewBox="0 0 740 300">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="15" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#1e293b" />
              </marker>
              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Links/Edges */}
            {edges.map((edge, idx) => {
              const src = nodes.find(n => n.id === edge.source);
              const tgt = nodes.find(n => n.id === edge.target);
              if (!src || !tgt) return null;

              // Check dim/isolation state
              const isDimmed = selectedNode && (!activeNeighbors.has(edge.source) || !activeNeighbors.has(edge.target));
              const isGlow = isHighlighted(edge.source) || isHighlighted(edge.target);

              // Check if connection is resolved
              const isResolvedConnection = 
                (edge.source === 'node-iam' && edge.target === 'node-risk-drop' && simulationState.dependencyUnblocked) ||
                (edge.source === 'node-hmac' && edge.target === 'node-risk-bypass' && simulationState.securityApproved) ||
                (edge.source === 'node-pg' && edge.target === 'node-task' && simulationState.dependencyUnblocked);

              return (
                <g key={idx} className="transition-opacity duration-300" style={{ opacity: isDimmed ? 0.15 : 1 }}>
                  {/* Glowing link line */}
                  <line
                    x1={src.x}
                    y1={src.y}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke={isResolvedConnection ? '#10b981' : isGlow ? '#6366f1' : '#1e293b'}
                    strokeWidth={isResolvedConnection ? 2.2 : isGlow ? 2.5 : 1.2}
                    className={isResolvedConnection ? 'edge-flow' : isGlow ? 'stroke-dash' : ''}
                    style={{
                      strokeDasharray: isResolvedConnection ? undefined : isGlow ? '4 4' : undefined,
                      animation: isResolvedConnection ? undefined : isGlow ? 'pulse 1.5s infinite linear' : undefined
                    }}
                    markerEnd="url(#arrow)"
                  />
                  {/* Small inline edge label */}
                  <text
                    x={(src.x + tgt.x) / 2}
                    y={(src.y + tgt.y) / 2 - 4}
                    fill={isResolvedConnection ? '#10b981' : '#475569'}
                    fontSize="7"
                    fontFamily="monospace"
                    textAnchor="middle"
                    className="select-none font-bold"
                  >
                    {isResolvedConnection ? 'Resolved' : edge.label}
                  </text>
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const activeFilter = filteredNodes.some(fn => fn.id === node.id);
              const isDimmed = (selectedNode && !activeNeighbors.has(node.id)) || (!activeFilter && query);
              const isGlow = isHighlighted(node.id);
              const isChosen = selectedNode?.id === node.id;

              // Dynamic colors based on node statuses
              const status = getNodeStatus(node.id);
              let glowColor = '#6366f1';
              let nodeStroke = '#1e293b';
              let fillIndicatorClass = 'text-slate-400';
              let centerDotClass = 'fill-slate-400';

              if (status === 'completed') {
                glowColor = '#10b981';
                nodeStroke = '#10b981';
                fillIndicatorClass = 'text-emerald-500';
                centerDotClass = 'fill-emerald-400';
              } else if (status === 'blocked') {
                glowColor = '#ef4444';
                nodeStroke = '#ef4444';
                fillIndicatorClass = 'text-rose-500';
                centerDotClass = 'fill-rose-500';
              } else if (status === 'active') {
                glowColor = '#3b82f6';
                nodeStroke = '#3b82f6';
                fillIndicatorClass = 'text-sky-400';
                centerDotClass = 'fill-sky-400';
              } else {
                // fallback types
                if (node.type === 'Requirement') {
                  fillIndicatorClass = 'text-cyan-400';
                  centerDotClass = 'fill-cyan-400';
                } else if (node.type === 'Dependency') {
                  fillIndicatorClass = 'text-amber-500';
                  centerDotClass = 'fill-amber-500';
                }
              }

              if (isChosen) {
                nodeStroke = '#10b981'; // Green for selected
              } else if (isGlow) {
                nodeStroke = glowColor;
              }

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className="cursor-pointer select-none transition-all duration-300"
                  onMouseEnter={() => {
                    setSelectedNode(node);
                    setHighlightedEntity(node.id);
                  }}
                  onClick={() => {
                    setSelectedNode(node);
                    setHighlightedEntity(node.id);
                  }}
                  style={{ opacity: isDimmed ? 0.25 : 1 }}
                >
                  {/* Glowing backing for highlight */}
                  {(isGlow || isChosen || status === 'completed' || status === 'blocked' || status === 'active') && (
                    <circle
                      r="22"
                      fill="none"
                      stroke={isChosen ? '#10b981' : glowColor}
                      strokeWidth="2"
                      filter="url(#glow)"
                      className="animate-pulse opacity-70"
                    />
                  )}

                  {/* Node Circle */}
                  <circle
                    r="15"
                    fill="#0f172a"
                    stroke={nodeStroke}
                    strokeWidth="1.8"
                    className="transition-all"
                  />

                  {/* Inner small category indicator */}
                  <circle
                    r="8"
                    className={`fill-current ${fillIndicatorClass}`}
                    opacity="0.25"
                  />

                  {/* Center Dot */}
                  <circle r="3" className={centerDotClass} />

                  {/* Text Label */}
                  <text
                    y="25"
                    fill={isChosen ? '#10b981' : isGlow ? '#a5b4fc' : '#e2e8f0'}
                    fontSize="8.5"
                    fontWeight={isChosen || isGlow ? 'bold' : 'normal'}
                    textAnchor="middle"
                    className="font-sans"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="absolute bottom-3 left-3 text-[9px] text-slate-500 font-mono flex items-center gap-3">
            <span>● Green glow = Completed/Compliant</span>
            <span>● Blue = Proposed/Active</span>
            <span>● Red = Blocked/Gap</span>
          </div>
        </div>

        {/* Right Details Drawer */}
        {selectedNode && (() => {
          const { statusText, badgeClass, reqs, risks, actions } = getNodeRelations(selectedNode.id);
          return (
            <div className="w-full md:w-64 bg-slate-950 border border-slate-800 rounded-xl p-4.5 flex flex-col justify-between h-full overflow-y-auto animate-slideRight">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                  <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase block">
                    {selectedNode.type} Topology Node
                  </span>
                  <button
                    onClick={() => setSelectedNode(null)}
                    className="text-slate-500 hover:text-slate-300 p-0.5 rounded hover:bg-slate-900 transition-all"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-100">{selectedNode.label}</h3>
                  </div>
                  <span className={`inline-block mt-1.5 text-[9px] font-mono border px-1.5 py-0.5 rounded ${badgeClass}`}>
                    {statusText}
                  </span>
                  <p className="text-[10px] text-slate-400 leading-relaxed mt-2 border-l border-slate-800 pl-2">
                    {selectedNode.desc}
                  </p>
                </div>

                {/* Grounding & Dynamic Trace details */}
                <div className="space-y-2 text-[10px] bg-slate-900/40 p-2.5 rounded-lg border border-slate-850">
                  <div>
                    <span className="text-slate-500 uppercase block font-mono text-[7.5px] tracking-wider">Document Reference</span>
                    <span className="text-slate-300 font-mono">{selectedNode.docs}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase block font-mono text-[7.5px] tracking-wider">Retrieval Evidence Match</span>
                    <span className="text-indigo-300 italic">"{selectedNode.evidence}"</span>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase block font-mono text-[7.5px] tracking-wider">System Impact / Constraint</span>
                    <span className="text-rose-300 leading-normal block">{selectedNode.impact}</span>
                  </div>
                </div>

                {/* Linked Elements Trace */}
                <div className="space-y-1.5 text-[10px]">
                  {reqs.length > 0 && (
                    <div>
                      <span className="text-slate-500 uppercase block font-mono text-[7.5px] tracking-wider">Linked Requirements</span>
                      <div className="flex flex-col gap-0.5 mt-0.5">
                        {reqs.map((r, i) => (
                          <span key={i} className="text-cyan-400 font-mono text-[9px]">↳ {r}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {risks.length > 0 && (
                    <div className="mt-1">
                      <span className="text-slate-500 uppercase block font-mono text-[7.5px] tracking-wider">Linked Operational Risks</span>
                      <div className="flex flex-col gap-0.5 mt-0.5">
                        {risks.map((r, i) => (
                          <span key={i} className="text-rose-400 font-mono text-[9px]">↳ {r}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {actions.length > 0 && (
                    <div className="mt-1">
                      <span className="text-slate-500 uppercase block font-mono text-[7.5px] tracking-wider">Linked Recommended Actions</span>
                      <div className="flex flex-col gap-0.5 mt-0.5">
                        {actions.map((a, i) => (
                          <span key={i} className="text-indigo-400 font-mono text-[9px]">↳ {a}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-900 pt-3 mt-3 flex items-center justify-between text-[10px] shrink-0">
                <span className="text-slate-400 font-mono">Confidence: {selectedNode.confidence}%</span>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="text-emerald-400 font-bold flex items-center gap-1 hover:underline"
                >
                  <span>Close</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
