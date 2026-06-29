import React, { useState, useEffect } from 'react';
import { Search, Sparkles, AlertTriangle, Layers, ListTodo, FileText, HelpCircle, GitBranch, X } from 'lucide-react';
import { useDecisionIntelligence } from '../context/DecisionIntelligenceContext';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (targetId: string, sectionId: string) => void;
}

export default function CommandPalette({ isOpen, onClose, onNavigate }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const { setHighlightedEntity } = useDecisionIntelligence();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(); // parent handles toggle
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const items = [
    { id: 'section-scenario-simulator', section: 'simulator', type: 'tool', label: 'Scenario Cockpit & Interactive Simulator', desc: 'Simulate database, security, and infrastructure approvals' },
    { id: 'rec-db-creds', section: 'recommendations', type: 'recommendation', label: 'Authorize Production Database Credentials', desc: 'Critical priority action for DB Admin' },
    { id: 'rec-rollback', section: 'recommendations', type: 'recommendation', label: 'Integrate Automated DDL Rollback Scripts', desc: 'High priority rollback action for DevOps Lead' },
    { id: 'rec-ingress', section: 'recommendations', type: 'recommendation', label: 'CI/CD Staging Ingress Migration', desc: 'Medium priority networking action for Cloud Architect' },
    { id: 'risk-hz-01', section: 'risks', type: 'risk', label: 'HZ-01: PostgreSQL Connection Timeout on Retry Loop Spikes', desc: 'Staging environment connection dropout risk' },
    { id: 'risk-hz-02', section: 'risks', type: 'risk', label: 'HZ-02: Webhook Signature Verification Bypass', desc: 'Compliance & bypass security risk' },
    { id: 'step-stripe', section: 'execution', type: 'task', label: 'Step 1: Stripe Payment Intents Integration', desc: 'Blocked task, priority High, owner Lead Dev' },
    { id: 'step-webhook', section: 'execution', type: 'task', label: 'Step 2: Webhook Security Ingestion HMAC Validate', desc: 'Blocked task, priority High, owner InfoSec' },
    { id: 'step-migration', section: 'execution', type: 'task', label: 'Step 3: Staging Cloud SQL Migration Rollout', desc: 'Active task, priority Medium, owner DevOps' },
    { id: 'rtm-fr5', section: 'rtm', type: 'requirement', label: 'FR5: Secure PostgreSQL DB Connection Pool', desc: 'Requirements coverage database spec' },
    { id: 'rtm-fr7', section: 'rtm', type: 'requirement', label: 'FR7: Webhook SHA256 HMAC Payload Verification', desc: 'Requirements coverage security spec' },
    { id: 'stage-retrieval', section: 'pipeline', type: 'pipeline', label: 'Pipeline Stage 02: Retrieval RAG Engine', desc: 'AI debug tracer retrieved specs' },
    { id: 'stage-synthesis', section: 'pipeline', type: 'pipeline', label: 'Pipeline Stage 03: Knowledge Synthesis', desc: 'AI debug tracer synthesized schema' }
  ];

  const filtered = items.filter(item => 
    item.label.toLowerCase().includes(query.toLowerCase()) || 
    item.desc.toLowerCase().includes(query.toLowerCase()) ||
    item.type.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (item: typeof items[0]) => {
    onNavigate(item.id, item.section);
    setHighlightedEntity(item.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden ring-2 ring-indigo-500/20">
        {/* Search Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800">
          <Search className="w-5 h-5 text-indigo-400 shrink-0" />
          <input
            type="text"
            placeholder="Type a command or search (e.g. 'rollback', 'FR7', 'risk')..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
            autoFocus
          />
          <button 
            onClick={onClose}
            className="p-1 rounded-md text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results list */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No matches found for "{query}"
            </div>
          ) : (
            filtered.map((item, index) => {
              const Icon = item.type === 'risk' ? AlertTriangle 
                : item.type === 'requirement' ? Layers 
                : item.type === 'task' ? ListTodo 
                : item.type === 'recommendation' ? Sparkles 
                : item.type === 'pipeline' ? GitBranch 
                : FileText;

              return (
                <button
                  key={index}
                  onClick={() => handleSelect(item)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800/80 flex items-start gap-3 transition-colors group"
                >
                  <div className="p-1.5 rounded-md bg-slate-950 border border-slate-800 group-hover:border-indigo-500/30 transition-colors">
                    <Icon className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-200 group-hover:text-indigo-300 transition-colors">
                        {item.label}
                      </span>
                      <span className="text-[9px] font-mono font-bold bg-slate-950 px-1.5 py-0.2 rounded border border-slate-800 text-slate-400 group-hover:text-indigo-400 group-hover:border-indigo-500/25 uppercase shrink-0">
                        {item.type}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 group-hover:text-slate-400 mt-0.5 truncate">
                      {item.desc}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 bg-slate-950 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex items-center justify-between">
          <span>Use <kbd className="bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded text-slate-400">↑↓</kbd> keys to navigate</span>
          <span>Press <kbd className="bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded text-slate-400">Esc</kbd> or <kbd className="bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded text-slate-400">⌘K</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
