import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, CheckCircle2, AlertTriangle, Play, Clipboard, ChevronDown, Check, RefreshCw
} from 'lucide-react';
import { useDecisionIntelligence } from '../context/DecisionIntelligenceContext';

export interface Recommendation {
  id: string;
  title: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  priorityScore: number;
  riskReduction: string;
  estimatedTime: string;
  durationMins: number;
  mitigationKey: 'securityApproved' | 'dependencyUnblocked' | 'rollbackScriptImplemented' | 'infrastructureApproved' | 'qaAccelerated';
  reason: string;
  businessImpact: string;
  engineeringImpact: string;
  affectedRequirements: string[];
  dependencies: string;
  implementationSteps: string[];
  expectedOutcome: string;
}

const RECOMMENDATIONS_DATA: Recommendation[] = [
  {
    id: 'rec-webhook-hmac',
    title: 'Configure Webhook HMAC Verification',
    priority: 'Critical',
    priorityScore: 4,
    riskReduction: '+18%',
    estimatedTime: '30 mins',
    durationMins: 30,
    mitigationKey: 'securityApproved',
    reason: 'Webhook payloads currently bypass signature verification, exposing staging endpoint to external spoofing vectors.',
    businessImpact: 'Prevents fraudulent payment confirmations and unauthorized database status updates.',
    engineeringImpact: 'Adds SHA256 HMAC signature verification logic before processing Stripe event payloads.',
    affectedRequirements: ['FR7', 'FR11'],
    dependencies: 'Stripe Secret, Webhook Endpoint',
    implementationSteps: [
      'Fetch Stripe-Signature header from incoming webhook request.',
      'Retrieve endpoint secret from cloud secret environment parameters.',
      'Verify HMAC SHA256 payload digest.',
      'Reject invalid signatures with explicit 401 Unauthorized codes and log failures safely.'
    ],
    expectedOutcome: 'Risk ↓18% • Security Score +12%'
  },
  {
    id: 'rec-db-creds',
    title: 'Authorize Production Database Credentials',
    priority: 'Critical',
    priorityScore: 4,
    riskReduction: '+16%',
    estimatedTime: '4 Hours',
    durationMins: 240,
    mitigationKey: 'dependencyUnblocked',
    reason: 'Active connection drops on staging database due to missing Kubernetes Service Account mappings in Cloud SQL IAM policies.',
    businessImpact: 'Unlocks staging environment and blocks potential checkout timeout failures.',
    engineeringImpact: 'Configures Google Cloud SQL IAM role permissions to map to the Kubernetes service account pool.',
    affectedRequirements: ['FR5', 'FR2'],
    dependencies: 'Cloud Architect signature, IAM policy access',
    implementationSteps: [
      'Open Google Cloud console IAM dashboard.',
      'Map staging service account as cloudsql.client.',
      'Bind staging pod environment variables to database IAM token pool.',
      'Execute surge test and monitor active thread pool.'
    ],
    expectedOutcome: 'Risk ↓12% • Delivery Probability +12%'
  },
  {
    id: 'rec-rollback',
    title: 'Integrate Automated DDL Rollback Scripts',
    priority: 'High',
    priorityScore: 3,
    riskReduction: '+10%',
    estimatedTime: '1.5 Hours',
    durationMins: 90,
    mitigationKey: 'rollbackScriptImplemented',
    reason: 'Lack of clean rollback triggers risks cluster corruption during schema updates and migration rollouts.',
    businessImpact: 'Secures delivery pipeline against schema lockout states; protects data consistency.',
    engineeringImpact: 'Integrates liquibase-revert rollback scripts into continuous integration steps.',
    affectedRequirements: ['FR11', 'FR3'],
    dependencies: 'Staging cluster access, DB migration repository credentials',
    implementationSteps: [
      'Write companion SQL rollback files inside schema migration folder.',
      'Configure CI/CD yaml to execute testing rollback loops.',
      'Audit validation tables to confirm target state restoration.',
      'Log execution metrics to monitoring tools.'
    ],
    expectedOutcome: 'Launch Confidence +5% • Rollback Readiness Score 100%'
  },
  {
    id: 'rec-ingress',
    title: 'CI/CD Staging Ingress Configuration',
    priority: 'Medium',
    priorityScore: 2,
    riskReduction: '+8%',
    estimatedTime: '8 Hours',
    durationMins: 480,
    mitigationKey: 'infrastructureApproved',
    reason: 'Internal firewall rules block stripe API staging events, causing webhook packet loss.',
    businessImpact: 'Reduces delivery timeline delay by unblocking automated external integrations.',
    engineeringImpact: 'Configures cloud ingress rules to accept whitelisted Stripe subnet IPs.',
    affectedRequirements: ['FR9', 'FR6'],
    dependencies: 'SecOps firewall routing authorization',
    implementationSteps: [
      'Retrieve official list of Stripe API outgoing IP subnets.',
      'Update ingress controller configuration file.',
      'Apply security whitelist rules to staging VPC router.',
      'Run trace-route validation tests.'
    ],
    expectedOutcome: 'Delivery Probability +8% • Ingress Security Whitelisted'
  },
  {
    id: 'rec-qa-tests',
    title: 'Accelerate Staging QA Automated Tests',
    priority: 'Low',
    priorityScore: 1,
    riskReduction: '+6%',
    estimatedTime: '1 Hour',
    durationMins: 60,
    mitigationKey: 'qaAccelerated',
    reason: 'Manual verification of checkout state machines causes bottlenecks during release testing.',
    businessImpact: 'Speeds up release confidence cycles; ensures fast regressions feedback.',
    engineeringImpact: 'Deploys Jest/Vitest headless testing runners inside staging pipeline run.',
    affectedRequirements: ['FR8', 'FR12'],
    dependencies: 'Test suite repository, mocking assets',
    implementationSteps: [
      'Configure headless checkout test suites.',
      'Set up parallel execution threads inside pipeline container.',
      'Auto-publish coverage metrics report as build artifact.',
      'Connect slack alert triggers for test failure notifications.'
    ],
    expectedOutcome: 'Testing Confidence +15% • Launch Confidence +8%'
  }
];

export function AnimatedCounter({ value, suffix = '%' }: { value: number; suffix?: string }) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let start = displayValue;
    const end = value;
    if (start === end) return;

    const duration = 800; // ms
    const startTime = performance.now();
    let animationFrameId: number;

    const updateCounter = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = progress * (2 - progress); // ease out quad
      const current = Math.round(start + (end - start) * easeProgress);
      setDisplayValue(current);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(updateCounter);
      }
    };

    animationFrameId = requestAnimationFrame(updateCounter);
    return () => cancelAnimationFrame(animationFrameId);
  }, [value]);

  return <span>{displayValue}{suffix}</span>;
}

export interface ProgressSummaryProps {
  completedCount: number;
  inProgressCount: number;
  pendingCount: number;
  totalCount: number;
  criticalRemaining: number;
  estimatedRemainingText: string;
  completionPercentage: number;
}

export function ProgressSummary({ 
  completedCount, 
  inProgressCount,
  pendingCount,
  totalCount, 
  criticalRemaining, 
  estimatedRemainingText, 
  completionPercentage 
}: ProgressSummaryProps) {
  return (
    <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800/80 rounded-xl p-5 shadow-lg relative overflow-hidden mb-6">
      <div className="absolute top-0 right-0 w-64 h-32 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      
      <div className="flex flex-col md:flex-row justify-between gap-6 relative z-10">
        <div className="space-y-4 flex-1">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-indigo-950 border border-indigo-500/20 text-indigo-400">
              <Sparkles className="w-4 h-4 animate-pulse" />
            </span>
            <h3 className="text-xs font-black uppercase text-slate-200 tracking-wider font-sans">
              Operational Recommendations Progress
            </h3>
          </div>
          
          <div className="grid grid-cols-3 gap-4 font-mono">
            <div className="bg-slate-950/60 border border-slate-850 p-3 rounded-lg">
              <span className="text-slate-500 text-[8px] uppercase tracking-wider block">Today's Progress</span>
              <span className="text-sm font-black text-slate-100">{completedCount} / {totalCount}</span>
              <span className="text-[9px] text-slate-400 block font-sans mt-0.5">Tasks Completed</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-850 p-3 rounded-lg">
              <span className="text-slate-500 text-[8px] uppercase tracking-wider block">Critical Remaining</span>
              <span className={`text-sm font-black block ${criticalRemaining > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {criticalRemaining}
              </span>
              <span className="text-[9px] text-slate-400 block font-sans mt-0.5">High Urgency Gaps</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-850 p-3 rounded-lg">
              <span className="text-slate-500 text-[8px] uppercase tracking-wider block">Estimated Remaining</span>
              <span className="text-sm font-black text-indigo-400">{estimatedRemainingText}</span>
              <span className="text-[9px] text-slate-400 block font-sans mt-0.5">SLA Time to Finish</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center w-full md:w-80 space-y-2">
          <div className="flex justify-between items-baseline font-mono">
            <span className="text-slate-400 text-[10px] uppercase font-bold">Overall Completion</span>
            <span className="text-indigo-400 text-sm font-black">
              <AnimatedCounter value={completionPercentage} />
            </span>
          </div>
          
          <div className="h-2.5 w-full bg-slate-950 border border-slate-850 rounded-full overflow-hidden p-[2px]">
            <motion.div 
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400"
              initial={{ width: 0 }}
              animate={{ width: `${completionPercentage}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
          
          <div className="flex justify-between text-[9.5px] font-mono text-slate-400 leading-none">
            <span>Completed: <strong className="text-emerald-400">{completedCount}</strong></span>
            <span>In Progress: <strong className="text-amber-400">{inProgressCount}</strong></span>
            <span>Pending: <strong className="text-slate-500">{pendingCount}</strong></span>
          </div>

          <p className="text-[8px] font-mono text-slate-500 text-center uppercase tracking-wider leading-tight">
            Base Platform Readiness (48%) + Resolved Tasks ({completedCount} × 10%) = {completionPercentage}%
          </p>
        </div>
      </div>
    </div>
  );
}

export function PriorityBadge({ priority }: { priority: 'Critical' | 'High' | 'Medium' | 'Low' }) {
  const getStyle = () => {
    switch (priority) {
      case 'Critical':
        return 'bg-rose-950/40 text-rose-400 border-rose-800/40';
      case 'High':
        return 'bg-amber-950/40 text-amber-400 border-amber-800/40';
      case 'Medium':
        return 'bg-indigo-950/40 text-indigo-400 border-indigo-800/40';
      default:
        return 'bg-slate-950/40 text-slate-400 border-slate-800/40';
    }
  };

  return (
    <span className={`text-[8.5px] font-mono border rounded px-2 py-0.5 uppercase tracking-wider font-bold ${getStyle()}`}>
      {priority}
    </span>
  );
}

export function StatusChip({ 
  status, 
  onChangeStatus 
}: { 
  status: 'Pending' | 'In Progress' | 'Completed';
  onChangeStatus?: (status: 'Pending' | 'In Progress' | 'Completed') => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getStyle = () => {
    switch (status) {
      case 'Completed':
        return 'text-emerald-400 bg-emerald-950/30 border border-emerald-500/20';
      case 'In Progress':
        return 'text-amber-400 bg-amber-950/30 border border-amber-500/20';
      default:
        return 'text-slate-400 bg-slate-950/30 border border-slate-800/80';
    }
  };

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (onChangeStatus) setIsOpen(!isOpen);
        }}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9.5px] font-mono font-bold uppercase transition-all cursor-pointer ${getStyle()} ${onChangeStatus ? 'hover:bg-slate-800/50' : ''}`}
      >
        {status === 'Completed' && (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        )}
        {status === 'In Progress' && (
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
        )}
        {status === 'Pending' && (
          <span className="h-2 w-2 rounded-full border border-slate-500 shrink-0" />
        )}
        <span>{status}</span>
        {onChangeStatus && <ChevronDown className="w-3 h-3 opacity-60" />}
      </button>

      {isOpen && onChangeStatus && (
        <div className="absolute right-0 mt-1 w-28 rounded-lg bg-slate-950 border border-slate-800 shadow-xl z-50 overflow-hidden font-mono text-[9px]">
          {(['Pending', 'In Progress', 'Completed'] as const).map((s) => (
            <button
              key={s}
              onClick={(e) => {
                e.stopPropagation();
                onChangeStatus(s);
                setIsOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white transition-colors flex items-center gap-1.5"
            >
              {s === 'Completed' && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
              {s === 'In Progress' && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
              {s === 'Pending' && <span className="h-1.5 w-1.5 rounded-full border border-slate-500" />}
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ActionDetails({ card }: { card: Recommendation }) {
  return (
    <div className="mt-4 pt-4 border-t border-slate-850/60 grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] font-sans leading-relaxed text-slate-400">
      <div className="space-y-3.5">
        <div>
          <span className="text-slate-500 font-mono text-[8px] uppercase tracking-wider block mb-0.5">Reason for Recommendation</span>
          <span className="text-slate-300 leading-normal block">{card.reason}</span>
        </div>
        
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-slate-500 font-mono text-[8px] uppercase tracking-wider block mb-0.5">Business Impact</span>
            <span className="text-emerald-400 leading-normal block font-medium">{card.businessImpact}</span>
          </div>
          <div>
            <span className="text-slate-500 font-mono text-[8px] uppercase tracking-wider block mb-0.5">Engineering Impact</span>
            <span className="text-slate-300 leading-normal block">{card.engineeringImpact}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-950">
          <div>
            <span className="text-slate-500 font-mono text-[8px] uppercase tracking-wider block mb-0.5">Affected Requirements</span>
            <div className="flex gap-1.5 flex-wrap mt-0.5">
              {card.affectedRequirements.map(req => (
                <span key={req} className="bg-indigo-950/30 border border-indigo-500/20 text-indigo-400 font-mono text-[9px] px-1.5 py-0.5 rounded">
                  {req}
                </span>
              ))}
            </div>
          </div>
          <div>
            <span className="text-slate-500 font-mono text-[8px] uppercase tracking-wider block mb-0.5">Topological Dependencies</span>
            <span className="text-slate-300 font-mono block text-[9.5px]">{card.dependencies}</span>
          </div>
        </div>
      </div>

      <div className="space-y-3.5">
        <div>
          <span className="text-slate-500 font-mono text-[8px] uppercase tracking-wider block mb-1">Implementation Steps</span>
          <div className="space-y-2">
            {card.implementationSteps.map((step, idx) => (
              <div key={idx} className="flex gap-2.5 items-start">
                <span className="flex items-center justify-center w-4 h-4 rounded bg-slate-950 border border-slate-850 font-mono text-[9px] font-bold text-indigo-400 shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="text-slate-300">{step}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-950 flex justify-between items-center bg-slate-950/40 p-3 rounded-lg border border-slate-850">
          <div>
            <span className="text-slate-500 font-mono text-[8px] uppercase tracking-wider block">Expected Result Outcome</span>
            <span className="text-emerald-400 font-mono font-bold text-[10px] block mt-0.5">
              {card.expectedOutcome}
            </span>
          </div>
          <div className="bg-emerald-950/20 border border-emerald-500/10 px-2.5 py-1 rounded-md text-[9px] font-mono text-emerald-400">
            SLAs Compliant
          </div>
        </div>
      </div>
    </div>
  );
}

export interface ActionCardProps {
  key?: string | number;
  card: Recommendation;
  status: 'Pending' | 'In Progress' | 'Completed';
  isExpanded: boolean;
  onToggleExpand: () => void;
  onChangeStatus: (status: 'Pending' | 'In Progress' | 'Completed') => void;
  onCopy: (e: React.MouseEvent) => void;
  isCopied: boolean;
}

export function ActionCard({
  card,
  status,
  isExpanded,
  onToggleExpand,
  onChangeStatus,
  onCopy,
  isCopied
}: ActionCardProps) {
  return (
    <div
      onClick={onToggleExpand}
      className={`bg-slate-900/40 backdrop-blur-md border rounded-xl p-5 flex flex-col justify-between transition-all duration-300 cursor-pointer ${
        isExpanded 
          ? 'border-indigo-500/60 ring-1 ring-indigo-500/20 bg-slate-900/70 shadow-lg' 
          : 'border-slate-800/80 hover:border-indigo-500/30 hover:bg-slate-900/50 hover:shadow-md'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3.5">
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={card.priority} />
            <span className="text-[10px] font-mono text-slate-400">
              Risk Reduction: <strong className="text-emerald-400 font-bold">{card.riskReduction}</strong>
            </span>
            <span className="text-slate-500 font-mono text-[9px]">•</span>
            <span className="text-[10px] font-mono text-slate-400">
              ETA: <strong className="text-slate-300">{card.estimatedTime}</strong>
            </span>
          </div>

          <h3 className="text-xs font-black text-slate-100 uppercase tracking-tight font-sans transition-colors">
            {card.title}
          </h3>
          <p className="text-[11px] text-slate-400 leading-normal max-w-2xl">
            {card.reason}
          </p>
        </div>

        <div className="self-start sm:self-auto shrink-0">
          <StatusChip status={status} onChangeStatus={onChangeStatus} />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-850/60 pt-3.5 mt-1.5">
        <div className="flex flex-wrap gap-1.5">
          {status !== 'Completed' ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onChangeStatus('Completed');
              }}
              className="px-3 py-1.5 rounded-lg text-[9px] font-mono font-bold uppercase bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-md shadow-emerald-950/20 transition-all flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3 h-3" />
              <span>Mark Complete</span>
            </button>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onChangeStatus('Pending');
              }}
              className="px-3 py-1.5 rounded-lg text-[9px] font-mono font-bold uppercase bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-400 transition-all flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Mark Pending</span>
            </button>
          )}

          {status !== 'In Progress' && status !== 'Completed' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onChangeStatus('In Progress');
              }}
              className="px-3 py-1.5 rounded-lg text-[9px] font-mono font-bold uppercase bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/10 transition-all flex items-center gap-1 cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>Start Working</span>
            </button>
          )}

          <button
            onClick={onCopy}
            className="px-2.5 py-1.5 rounded-lg text-[9px] font-mono font-bold uppercase bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-400 hover:text-slate-200 transition-all flex items-center gap-1 cursor-pointer"
          >
            {isCopied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Clipboard className="w-3 h-3 text-indigo-400" />
                <span>Copy Plan</span>
              </>
            )}
          </button>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand();
          }}
          className="text-[9.5px] font-mono font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5 uppercase tracking-wide cursor-pointer"
        >
          <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <ActionDetails card={card} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DecisionCenter() {
  const { simulationState, setSimulationState, highlightedEntity, setHighlightedEntity } = useDecisionIntelligence();

  const [cardStatuses, setCardStatuses] = useState<Record<string, 'Pending' | 'In Progress' | 'Completed'>>({
    'rec-webhook-hmac': 'Pending',
    'rec-db-creds': 'Completed',
    'rec-rollback': 'In Progress',
    'rec-ingress': 'Completed',
    'rec-qa-tests': 'Pending'
  });

  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setCardStatuses(prev => {
      const updated = { ...prev };
      let changed = false;
      
      RECOMMENDATIONS_DATA.forEach(card => {
        const isCompletedInSim = simulationState[card.mitigationKey];
        if (isCompletedInSim && updated[card.id] !== 'Completed') {
          updated[card.id] = 'Completed';
          changed = true;
        } else if (!isCompletedInSim && updated[card.id] === 'Completed') {
          updated[card.id] = card.id === 'rec-rollback' ? 'In Progress' : 'Pending';
          changed = true;
        }
      });
      
      return changed ? updated : prev;
    });
  }, [simulationState]);

  const handleStatusChange = (id: string, status: 'Pending' | 'In Progress' | 'Completed') => {
    setCardStatuses(prev => ({ ...prev, [id]: status }));
    
    const card = RECOMMENDATIONS_DATA.find(r => r.id === id);
    if (card) {
      setSimulationState(sim => {
        if (sim[card.mitigationKey] === (status === 'Completed')) {
          return sim;
        }
        return {
          ...sim,
          [card.mitigationKey]: status === 'Completed'
        };
      });
    }
  };

  const handleCopyPlan = (card: Recommendation, e: React.MouseEvent) => {
    e.stopPropagation();
    const text = `Implementation Steps for: ${card.title}\n\n` + 
      card.implementationSteps.map((step, idx) => `${idx + 1}. ${step}`).join('\n');
    
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(card.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const sortedCards = useMemo(() => {
    return [...RECOMMENDATIONS_DATA].sort((a, b) => b.priorityScore - a.priorityScore);
  }, []);

  const completedCount = Object.values(cardStatuses).filter(s => s === 'Completed').length;
  const inProgressCount = Object.values(cardStatuses).filter(s => s === 'In Progress').length;
  const pendingCount = Object.values(cardStatuses).filter(s => s === 'Pending').length;
  const totalCount = RECOMMENDATIONS_DATA.length;
  
  const criticalRemaining = RECOMMENDATIONS_DATA.filter(
    r => r.priority === 'Critical' && cardStatuses[r.id] !== 'Completed'
  ).length;

  const estimatedRemainingText = useMemo(() => {
    const mins = RECOMMENDATIONS_DATA.reduce((acc, card) => {
      if (cardStatuses[card.id] === 'Completed') return acc;
      return acc + card.durationMins;
    }, 0);
    
    if (mins === 0) return '0 mins';
    if (mins >= 60) {
      const hours = mins / 60;
      return `${hours.toFixed(1).replace('.0', '')}h`;
    }
    return `${mins} mins`;
  }, [cardStatuses]);

  const completionPercentage = useMemo(() => {
    if (completedCount === 5) return 100;
    return 48 + completedCount * 10;
  }, [completedCount]);

  return (
    <div className="space-y-4" id="section-executive-decision-center">
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <Sparkles className="w-4.5 h-4.5 text-indigo-400 animate-pulse" />
        <h2 className="text-xs font-black uppercase text-indigo-300 tracking-wider font-sans">
          Interactive AI Action Center
        </h2>
      </div>

      <ProgressSummary 
        completedCount={completedCount}
        inProgressCount={inProgressCount}
        pendingCount={pendingCount}
        totalCount={totalCount}
        criticalRemaining={criticalRemaining}
        estimatedRemainingText={estimatedRemainingText}
        completionPercentage={completionPercentage}
      />

      <div className="space-y-3.5">
        {sortedCards.map((card) => {
          const status = cardStatuses[card.id] || 'Pending';
          const isExpanded = expandedCardId === card.id || highlightedEntity === card.id;

          return (
            <ActionCard 
              key={card.id}
              card={card}
              status={status}
              isExpanded={isExpanded}
              onToggleExpand={() => setExpandedCardId(isExpanded ? null : card.id)}
              onChangeStatus={(newStatus) => handleStatusChange(card.id, newStatus)}
              onCopy={(e) => handleCopyPlan(card, e)}
              isCopied={copiedId === card.id}
            />
          );
        })}
      </div>
    </div>
  );
}
