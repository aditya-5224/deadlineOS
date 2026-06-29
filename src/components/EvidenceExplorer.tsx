import React, { useState, useMemo } from 'react';
import { FileText, Search, Filter, Shield, Database, LayoutGrid, CheckCircle2, AlertCircle, Percent } from 'lucide-react';
import { useDecisionIntelligence } from '../context/DecisionIntelligenceContext';

interface EvidenceChunk {
  id: string;
  chunk_text: string;
  source: string;
  score: number;
  category: 'Requirement' | 'Risk' | 'Dependency' | 'Architecture' | 'Security' | 'Database' | 'Compliance';
  usedBy: string[];
  contribution: string;
  lineage: string;
}

export default function EvidenceExplorer() {
  const [activeTab, setActiveTab] = useState<'evidence' | 'documents' | 'coverage' | 'diagnostics' | 'grounding'>('evidence');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [expandedChunkId, setExpandedChunkId] = useState<string | null>(null);
  const { highlightedEntity } = useDecisionIntelligence();

  const chunks: EvidenceChunk[] = [
    {
      id: 'ev-1',
      chunk_text: 'DB connection pool sizes in staging must configure timeout values under 5000ms. Connection dropouts are high on burst webhook transaction retry sweeps.',
      source: 'database_schema_v3.ddl [Line 45-49]',
      score: 0.94,
      category: 'Database',
      usedBy: ['FR5: Secure PostgreSQL DB Connection', 'HZ-01: DB Timeout Risk'],
      contribution: '+15% Confidence Contribution',
      lineage: 'database_schema_v3.ddl &rarr; DDL Parser &rarr; Embeddings Vector V2 &rarr; Ranker'
    },
    {
      id: 'ev-2',
      chunk_text: 'All ingress webhook payload requests must be verified against HMAC-SHA256 signatures with secret header payloads. Reject unverified payloads instantly.',
      source: 'security_policies_v1.md [Line 112-118]',
      score: 0.97,
      category: 'Security',
      usedBy: ['FR7: Webhook Signature Verification', 'HZ-02: Bypass Risk'],
      contribution: '+25% Confidence Contribution',
      lineage: 'security_policies_v1.md &rarr; Markdown Chunk &rarr; Embeddings Vector V2 &rarr; Ranker'
    },
    {
      id: 'ev-3',
      chunk_text: 'Rollback support schema triggers require clean SQL migration revert paths inside the staging deployment cluster. Never deploy schema updates without rollback script coverage.',
      source: 'database_schema_v3.ddl [Line 104-110]',
      score: 0.88,
      category: 'Compliance',
      usedBy: ['Recommendation: Integrate DDL Rollback Scripts'],
      contribution: '+10% Confidence Contribution',
      lineage: 'database_schema_v3.ddl &rarr; DDL Parser &rarr; Embeddings Vector V2 &rarr; Ranker'
    },
    {
      id: 'ev-4',
      chunk_text: 'Payment Intents must support fail-safe local storage buffering if connection to the core Stripe endpoint times out during active transaction requests.',
      source: 'prd_documentation_v2.md [Line 240-245]',
      score: 0.85,
      category: 'Architecture',
      usedBy: ['Step 1: Stripe Payment Intents'],
      contribution: '+8% Confidence Contribution',
      lineage: 'prd_documentation_v2.md &rarr; Markdown Chunk &rarr; Embeddings Vector V2 &rarr; Ranker'
    }
  ];

  const filteredChunks = useMemo(() => {
    return chunks.filter(c => {
      const matchSearch = c.chunk_text.toLowerCase().includes(query.toLowerCase()) || c.source.toLowerCase().includes(query.toLowerCase());
      const matchFilter = categoryFilter === 'all' || c.category.toLowerCase() === categoryFilter.toLowerCase();
      return matchSearch && matchFilter;
    });
  }, [query, categoryFilter]);

  // Handle external highlight triggers
  const isChunkHighlighted = (chunk: EvidenceChunk) => {
    if (!highlightedEntity) return false;
    const lowerSync = highlightedEntity.toLowerCase();
    return lowerSync.includes(chunk.id.toLowerCase()) || 
      chunk.usedBy.some(u => lowerSync.includes(u.toLowerCase()) || u.toLowerCase().includes(lowerSync)) ||
      (lowerSync.includes('fr7') && chunk.category === 'Security') ||
      (lowerSync.includes('fr5') && chunk.category === 'Database') ||
      (lowerSync.includes('creds') && chunk.category === 'Database');
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4" id="section-evidence-center">
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4.5 h-4.5 text-indigo-400" />
          <h2 className="text-xs font-black uppercase text-indigo-300 tracking-wider">
            Unified Evidence Explorer
          </h2>
        </div>
        <span className="text-[10px] text-slate-500 font-mono">Evidence-Based RAG Grounding</span>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-5 gap-1.5 border-b border-slate-800 pb-2">
        {(['evidence', 'documents', 'coverage', 'diagnostics', 'grounding'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-1.5 rounded-lg text-[9px] font-mono font-bold uppercase transition-all border ${
              activeTab === tab 
                ? 'bg-indigo-950/50 border-indigo-500/35 text-indigo-200' 
                : 'bg-slate-950 border-transparent hover:bg-slate-900 text-slate-500'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      <div className="text-xs text-slate-300">
        {activeTab === 'evidence' && (
          <div className="space-y-3">
            {/* Filter bar */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Search matching text..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg pl-8 pr-3 py-1.5 text-[11px] text-slate-100 placeholder-slate-500 focus:outline-none"
                />
              </div>
              <div className="relative shrink-0">
                <Filter className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-850 rounded-lg pl-8 pr-2.5 py-1.5 text-[11px] text-slate-300 focus:outline-none cursor-pointer appearance-none"
                >
                  <option value="all">Categories</option>
                  <option value="database">Database</option>
                  <option value="security">Security</option>
                  <option value="compliance">Compliance</option>
                  <option value="architecture">Architecture</option>
                </select>
              </div>
            </div>

            {/* List */}
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {filteredChunks.map((c) => {
                const isExpanded = expandedChunkId === c.id;
                const isGlow = isChunkHighlighted(c);

                return (
                  <div
                    key={c.id}
                    onClick={() => setExpandedChunkId(isExpanded ? null : c.id)}
                    className={`bg-slate-950 p-3.5 rounded-xl border transition-all duration-300 cursor-pointer ${
                      isGlow ? 'border-indigo-500 ring-2 ring-indigo-500/15' : 'border-slate-850 hover:border-slate-800'
                    }`}
                  >
                    <div className="flex justify-between items-center text-[9px] font-mono mb-1.5 text-slate-500">
                      <span className="bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-indigo-400 font-bold uppercase">{c.category}</span>
                      <span className="text-emerald-400 font-bold">Vector Match Score: {(c.score * 100).toFixed(1)}%</span>
                    </div>

                    <p className="text-slate-300 leading-relaxed font-sans text-[11px]">
                      {c.chunk_text}
                    </p>

                    <div className="flex justify-between items-center text-[9px] font-mono text-slate-400 border-t border-slate-900 pt-2 mt-2">
                      <span>Source: {c.source}</span>
                      <span className="text-indigo-400 hover:underline">Click to view lineage &raquo;</span>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 pt-2.5 border-t border-slate-900/60 text-[10px] space-y-2 font-mono text-slate-400 animate-fadeIn">
                        <div>
                          <span className="text-slate-500 uppercase block text-[8px] tracking-wider">Used By</span>
                          <span className="text-slate-200">{c.usedBy.join(' • ')}</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          <div>
                            <span className="text-slate-500 uppercase block text-[8px] tracking-wider">Weight Contribution</span>
                            <span className="text-emerald-400 font-bold">{c.contribution}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 uppercase block text-[8px] tracking-wider mb-1">Interactive Lineage Trace</span>
                            <div className="flex flex-wrap items-center gap-1 font-mono text-[9px]">
                              {c.lineage.split(' &rarr; ').map((node, nIdx, arr) => (
                                <React.Fragment key={nIdx}>
                                  <span 
                                    className="px-1.5 py-0.5 rounded bg-indigo-950/50 border border-indigo-500/20 text-indigo-300 hover:bg-indigo-900/60 hover:text-indigo-100 hover:scale-105 hover:border-indigo-400/40 transition-all duration-200 cursor-help select-none"
                                    title={`Lineage node trace: ${node}`}
                                  >
                                    {node}
                                  </span>
                                  {nIdx < arr.length - 1 && (
                                    <span className="text-indigo-500/70 font-bold select-none">&rarr;</span>
                                  )}
                                </React.Fragment>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="space-y-2">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider block">Retrieved Reference Sources</span>
            <div className="space-y-1.5 font-mono text-[10px] text-slate-300">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Database className="w-3.5 h-3.5 text-amber-500" />
                  <span>database_schema_v3.ddl</span>
                </div>
                <span className="text-indigo-400 font-bold bg-indigo-950/30 px-2 py-0.5 rounded border border-indigo-500/10">8KB • Staging DDL config</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-indigo-500" />
                  <span>security_policies_v1.md</span>
                </div>
                <span className="text-indigo-400 font-bold bg-indigo-950/30 px-2 py-0.5 rounded border border-indigo-500/10">12KB • Security SOP</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-cyan-500" />
                  <span>prd_documentation_v2.md</span>
                </div>
                <span className="text-indigo-400 font-bold bg-indigo-950/30 px-2 py-0.5 rounded border border-indigo-500/10">14KB • PRD Specs</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'coverage' && (
          <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-850 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Total Requirement Coverage</span>
              <span className="text-emerald-400 font-bold font-mono">11 / 12 (91.6%)</span>
            </div>
            <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-800">
              <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: '91.6%' }} />
            </div>
            <p className="text-[10px] text-slate-500 leading-normal">
              Our coverage index parses direct links from each functional requirement to at least two independent source reference blocks to ensure design-by-contract integrity and zero gap discrepancies.
            </p>
          </div>
        )}

        {activeTab === 'diagnostics' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850">
                <span className="text-[8px] text-slate-500 block uppercase font-mono tracking-wider">Avg Similarity Score</span>
                <span className="text-base font-bold text-emerald-400 font-mono">89.4%</span>
              </div>
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850">
                <span className="text-[8px] text-slate-500 block uppercase font-mono tracking-wider">Keyword Overlap</span>
                <span className="text-base font-bold text-indigo-400 font-mono">92.5%</span>
              </div>
            </div>
            <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-850/60 font-mono text-[9px] text-slate-400 space-y-1">
              <div>&raquo; Retrieval Nodes: Pinecone Index (Cosine Metrics)</div>
              <div>&raquo; Token Chunk overlap: 15% (256 Tokens window)</div>
              <div>&raquo; Pipeline retrieval latency: 312ms</div>
            </div>
          </div>
        )}

        {activeTab === 'grounding' && (
          <div className="space-y-2 bg-slate-950 p-4 rounded-xl border border-slate-850 text-[11px] leading-relaxed">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider block mb-1">Grounded Fact Audit Checklist</span>
            <div className="space-y-1.5 text-slate-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>All recommendation steps are traceable to cited files</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Zero contradiction gaps exist in active mock specs</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Lineage audits confirm 100% agreement on security guidelines</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
