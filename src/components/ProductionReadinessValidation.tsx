import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, AlertTriangle, Clock, Play, ArrowRight, Shield, Database, 
  Sparkles, Layers, ListTodo, Activity, ChevronDown, ChevronRight, HelpCircle 
} from 'lucide-react';
import { useDecisionIntelligence } from '../context/DecisionIntelligenceContext';

export default function ProductionReadinessValidation() {
  const { 
    simulationState, 
    toggleMitigation, 
    readinessPercentage, 
    blockingItemsCount, 
    pendingItemsCount, 
    estimatedRemainingMins 
  } = useDecisionIntelligence();
  const [expandedCard, setExpandedCard] = useState<string | null>('rollback');

  // Dynamic values based on active simulation states
  const isDbUnblocked = simulationState.dependencyUnblocked;
  const isSecurityApproved = simulationState.securityApproved;
  const isRollbackDone = simulationState.rollbackScriptImplemented;
  const isQaDone = simulationState.qaAccelerated;

  const totalActionsRemaining = blockingItemsCount + pendingItemsCount;

  const statusText = useMemo(() => {
    if (blockingItemsCount > 0) {
      return "🔴 Blocked by Critical Path Gaps";
    } else if (pendingItemsCount > 0) {
      return "🟢 Ready After Final Validation";
    } else {
      return "🟢 Approved for Production Release";
    }
  }, [blockingItemsCount, pendingItemsCount]);

  const etaText = useMemo(() => {
    if (blockingItemsCount > 0) {
      return "Blocked";
    }
    if (estimatedRemainingMins === 0) return "Approved";
    return `${estimatedRemainingMins} min`;
  }, [blockingItemsCount, estimatedRemainingMins]);

  // Visual text bar: e.g. ████████░░ 84%
  const barStr = useMemo(() => {
    const numBlocks = Math.round(readinessPercentage / 10);
    return "█".repeat(numBlocks) + "░".repeat(10 - numBlocks);
  }, [readinessPercentage]);

  const executiveNarrative = useMemo(() => {
    if (blockingItemsCount > 0) {
      const parts: string[] = [];
      if (!isDbUnblocked) parts.push("PostgreSQL IAM credentials & Stripe payment intent mapping (FR5/FR1)");
      if (!isSecurityApproved) parts.push("Webhook cryptographic SHA256 HMAC signature verification (FR7)");
      return `Staging deployment is currently BLOCKED by critical infrastructure and security path gaps. Specifically, ${parts.join(" and ")} remain unconfigured. Surge retry simulation runs indicate high risk of connection timeout pool exhaustion and unauthorized webhook integrity bypass. Deployment is suspended until these high-priority mitigations are authorized in the simulator dashboard.`;
    }

    let validationSect = "";
    if (!isRollbackDone && !isQaDone) {
      validationSect = "rollback verification testing, and automated headless QA execution.";
    } else if (!isRollbackDone) {
      validationSect = "automated database schema rollback testing.";
    } else if (!isQaDone) {
      validationSect = "automated headless QA test suites.";
    } else {
      validationSect = "none. All pre-production milestones are fully certified.";
    }

    return `Infrastructure validation is complete and all critical deployment risks have been mitigated. Webhook verification, PostgreSQL connection pooling, and secure subnet ingress routing are now fully operational. The remaining activities are non-development validations consisting of ${validationSect} No architectural blockers remain. Deployment can proceed immediately after successful completion of these final checks.`;
  }, [blockingItemsCount, isDbUnblocked, isSecurityApproved, isRollbackDone, isQaDone]);

  // Interactive Timeline stages
  const timelineStages = [
    { name: 'Requirements', status: 'completed' },
    { name: 'Implementation', status: isDbUnblocked ? 'completed' : 'active' },
    { name: 'Infrastructure', status: !isDbUnblocked ? 'pending' : (isSecurityApproved ? 'completed' : 'active') },
    { name: 'Security', status: !isDbUnblocked || !isSecurityApproved ? 'pending' : (isRollbackDone && isQaDone ? 'completed' : 'active') },
    { name: 'Testing', status: !isDbUnblocked || !isSecurityApproved ? 'pending' : (isRollbackDone && isQaDone ? 'completed' : 'active') },
    { name: 'Approval', status: isDbUnblocked && isSecurityApproved && isRollbackDone && isQaDone ? 'completed' : (isDbUnblocked && isSecurityApproved ? 'active' : 'pending') },
    { name: 'Deploy 🚀', status: isDbUnblocked && isSecurityApproved && isRollbackDone && isQaDone ? 'completed' : 'pending' }
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-5">
      {/* Title Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4.5 h-4.5 text-indigo-400" />
          <h2 className="text-xs font-black uppercase text-slate-200 tracking-wider font-sans">
            Production Readiness Validation
          </h2>
        </div>
        <span className="text-[10px] font-mono text-indigo-400 font-bold flex items-center gap-1.5 bg-indigo-950/40 border border-indigo-900/40 px-2 py-0.5 rounded">
          <Activity className="w-3 h-3 text-indigo-400 animate-pulse" />
          Pre-deployment Gate
        </span>
      </div>

      {/* Overview Stats Block */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-950 p-4 border border-slate-850 rounded-xl font-mono text-xs">
        {/* Progress */}
        <div className="space-y-1">
          <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Deployment Readiness</span>
          <div className="flex items-center gap-2 font-mono">
            <span className="text-indigo-400 text-sm font-bold tracking-tight">{barStr}</span>
            <span className="text-slate-200 font-bold">{readinessPercentage}%</span>
          </div>
        </div>

        {/* Status */}
        <div className="space-y-1">
          <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Gate Status</span>
          <span className={`font-bold block ${blockingItemsCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {statusText}
          </span>
        </div>

        {/* Blocking Items */}
        <div className="space-y-1">
          <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Blocking Items Remaining</span>
          <span className={`text-sm font-bold block ${blockingItemsCount > 0 ? 'text-rose-400 font-extrabold animate-pulse' : 'text-slate-300'}`}>
            {blockingItemsCount}
          </span>
        </div>

        {/* ETA */}
        <div className="space-y-1">
          <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Estimated Remaining</span>
          <span className="text-sm font-bold block text-slate-300">
            {etaText}
          </span>
        </div>
      </div>

      {/* Main Layout Grid: Checklist + Decision Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left column: Checklist & Visual Pipeline (8 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-3.5">
            <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
              Release Milestone Checklist
            </span>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-sans">
              {/* Item 1: Stripe */}
              <div className="flex items-center justify-between p-2 rounded bg-slate-950/80 border border-slate-900">
                <div className="flex items-center gap-2">
                  {isDbUnblocked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
                  )}
                  <span className="text-slate-300 font-medium">Stripe Payment Integration</span>
                </div>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${isDbUnblocked ? 'bg-emerald-950/40 text-emerald-400' : 'bg-rose-950/40 text-rose-400'}`}>
                  {isDbUnblocked ? 'PASSED' : 'BLOCKED'}
                </span>
              </div>

              {/* Item 2: Database Connectivity */}
              <div className="flex items-center justify-between p-2 rounded bg-slate-950/80 border border-slate-900">
                <div className="flex items-center gap-2">
                  {isDbUnblocked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
                  )}
                  <span className="text-slate-300 font-medium">PostgreSQL DB Verified</span>
                </div>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${isDbUnblocked ? 'bg-emerald-950/40 text-emerald-400' : 'bg-rose-950/40 text-rose-400'}`}>
                  {isDbUnblocked ? 'PASSED' : 'BLOCKED'}
                </span>
              </div>

              {/* Item 3: Webhook HMAC */}
              <div className="flex items-center justify-between p-2 rounded bg-slate-950/80 border border-slate-900">
                <div className="flex items-center gap-2">
                  {isSecurityApproved ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
                  )}
                  <span className="text-slate-300 font-medium">Webhook HMAC SHA256</span>
                </div>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${isSecurityApproved ? 'bg-emerald-950/40 text-emerald-400' : 'bg-rose-950/40 text-rose-400'}`}>
                  {isSecurityApproved ? 'PASSED' : 'BLOCKED'}
                </span>
              </div>

              {/* Item 4: Idempotency Validation */}
              <div className="flex items-center justify-between p-2 rounded bg-slate-950/80 border border-slate-900">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-slate-300 font-medium">Idempotency Core Active</span>
                </div>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-950/40 text-emerald-400">
                  PASSED
                </span>
              </div>

              {/* Item 5: CI/CD Ingress Subnets */}
              <div className="flex items-center justify-between p-2 rounded bg-slate-950/80 border border-slate-900">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-slate-300 font-medium">CI/CD Subnet Ingress</span>
                </div>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-950/40 text-emerald-400">
                  HEALTHY
                </span>
              </div>

              {/* Item 6: Rollback Test */}
              <div className="flex items-center justify-between p-2 rounded bg-slate-950/80 border border-slate-900">
                <div className="flex items-center gap-2">
                  {isRollbackDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-400 shrink-0 animate-spin" />
                  )}
                  <span className="text-slate-300 font-medium">Rollback Dry Run</span>
                </div>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${isRollbackDone ? 'bg-emerald-950/40 text-emerald-400' : 'bg-amber-950/40 text-amber-400'}`}>
                  {isRollbackDone ? 'PASSED' : 'RUNNING (82%)'}
                </span>
              </div>

              {/* Item 7: QA Automation */}
              <div className="flex items-center justify-between p-2 rounded bg-slate-950/80 border border-slate-900">
                <div className="flex items-center gap-2">
                  {isQaDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <div className="w-3.5 h-3.5 rounded-full border border-slate-600 border-t-indigo-400 animate-spin shrink-0" />
                  )}
                  <span className="text-slate-300 font-medium">QA Automation Run</span>
                </div>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${isQaDone ? 'bg-emerald-950/40 text-emerald-400' : 'bg-slate-950/40 text-slate-500'}`}>
                  {isQaDone ? 'PASSED' : 'PENDING'}
                </span>
              </div>

              {/* Item 8: Final release approval */}
              <div className="flex items-center justify-between p-2 rounded bg-slate-950/80 border border-slate-900">
                <div className="flex items-center gap-2">
                  {readinessPercentage === 100 ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <HelpCircle className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                  <span className="text-slate-300 font-medium">Executive Release Approval</span>
                </div>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${readinessPercentage === 100 ? 'bg-emerald-950/40 text-emerald-400' : 'bg-slate-950/40 text-slate-500'}`}>
                  {readinessPercentage === 100 ? 'APPROVED' : 'PENDING'}
                </span>
              </div>
            </div>
          </div>

          {/* Deployment Pipeline Flow */}
          <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-3">
            <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
              Deployment Pipeline Progress
            </span>
            
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono py-1">
              {timelineStages.map((stage, idx) => (
                <React.Fragment key={idx}>
                  <div className={`px-2.5 py-1 rounded border font-bold flex items-center gap-1 transition-all ${
                    stage.status === 'completed' 
                      ? 'bg-emerald-950/30 text-emerald-400 border-emerald-900/40' 
                      : stage.status === 'active' 
                      ? 'bg-indigo-950/40 text-indigo-400 border-indigo-700/50 animate-pulse' 
                      : 'bg-slate-950/40 text-slate-600 border-slate-900'
                  }`}>
                    {stage.status === 'completed' && <span className="text-[8px]">✔</span>}
                    {stage.name}
                  </div>
                  {idx < timelineStages.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* Right column: AI Summary & Decision Panel (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* AI Recommendation / Decision Panel */}
          <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-3">
            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">
              AI Deploy Decision Panel
            </span>

            <div className="space-y-2">
              <span className="text-[10px] text-slate-500 block">DEPLOYMENT STATUS</span>
              {blockingItemsCount > 0 ? (
                <div className="bg-rose-950/30 border border-rose-900/50 p-3 rounded-lg text-rose-400 font-bold text-xs space-y-1">
                  <span className="flex items-center gap-1.5 text-sm uppercase font-black">
                    ❌ NOT APPROVED FOR RELEASE
                  </span>
                  <p className="text-[10px] font-normal font-sans text-rose-300/80">
                    Staging deployment is suspended due to {blockingItemsCount} critical path blocker{blockingItemsCount > 1 ? 's' : ''}.
                  </p>
                </div>
              ) : pendingItemsCount > 0 ? (
                <div className="bg-amber-950/30 border border-amber-900/50 p-3 rounded-lg text-amber-400 font-bold text-xs space-y-1 animate-pulse">
                  <span className="flex items-center gap-1.5 text-sm uppercase font-black text-amber-300">
                    🟢 SAFE TO DEPLOY AFTER FINAL VALIDATIONS
                  </span>
                  <p className="text-[10px] font-normal font-sans text-amber-300/80">
                    Remaining steps are limited to non-development tests. Clear to roll out after checks.
                  </p>
                </div>
              ) : (
                <div className="bg-emerald-950/30 border border-emerald-900/50 p-3 rounded-lg text-emerald-400 font-bold text-xs space-y-1">
                  <span className="flex items-center gap-1.5 text-sm uppercase font-black">
                    🚀 APPROVED FOR PRODUCTION
                  </span>
                  <p className="text-[10px] font-normal font-sans text-emerald-300/80">
                    All staging validation constraints successfully verified. Ready to deploy.
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3.5 border-t border-slate-900 pt-3 text-xs">
              <div>
                <span className="text-[9px] text-slate-500 font-mono block">AI CONFIDENCE</span>
                <span className="text-sm font-black text-slate-200">
                  {blockingItemsCount > 0 ? '42%' : pendingItemsCount > 0 ? '94%' : '100%'}
                </span>
              </div>
              <div>
                <span className="text-[9px] text-slate-500 font-mono block">RECOMMENDATION</span>
                <span className={`text-[10.5px] font-bold block ${blockingItemsCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {blockingItemsCount > 0 ? 'Fix Blockers First' : 'Proceed After Tests'}
                </span>
              </div>
            </div>

            <div className="border-t border-slate-900 pt-3 space-y-1.5 text-[10.5px] font-mono">
              <span className="text-[9px] text-slate-500 uppercase block">Active Reasoning Trace</span>
              <ul className="space-y-1">
                <li className={`flex items-center gap-1.5 ${isDbUnblocked ? 'text-emerald-400' : 'text-rose-400'}`}>
                  <span>{isDbUnblocked ? '✔' : '❌'}</span>
                  <span>PostgreSQL Connectivity {isDbUnblocked ? 'Verified' : 'Failed'}</span>
                </li>
                <li className={`flex items-center gap-1.5 ${isDbUnblocked ? 'text-emerald-400' : 'text-rose-400'}`}>
                  <span>{isDbUnblocked ? '✔' : '❌'}</span>
                  <span>Stripe Payment Sandbox {isDbUnblocked ? 'Cleared' : 'Blocked'}</span>
                </li>
                <li className={`flex items-center gap-1.5 ${isSecurityApproved ? 'text-emerald-400' : 'text-rose-400'}`}>
                  <span>{isSecurityApproved ? '✔' : '❌'}</span>
                  <span>Webhook Cryptographic HMAC {isSecurityApproved ? 'Validated' : 'Exposed'}</span>
                </li>
                <li className={`flex items-center gap-1.5 ${isRollbackDone ? 'text-emerald-400' : 'text-amber-500'}`}>
                  <span>{isRollbackDone ? '✔' : '⚠'}</span>
                  <span>Rollback Dry Run {isRollbackDone ? 'Complete' : 'Pending Verification'}</span>
                </li>
                <li className={`flex items-center gap-1.5 ${isQaDone ? 'text-emerald-400' : 'text-amber-500'}`}>
                  <span>{isQaDone ? '✔' : '⚠'}</span>
                  <span>Automated QA Ingestion {isQaDone ? 'PASSED' : 'Pending Run'}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* AI Narrative Box */}
      <div className="bg-slate-950/80 border border-slate-850/60 rounded-xl p-4 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-16 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center gap-1.5 mb-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          <span className="text-[9px] font-mono uppercase tracking-wider text-indigo-300 font-bold">
            AI Chief of Staff Executive Summary
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed font-sans font-medium">
          {executiveNarrative}
        </p>
      </div>

      {/* Live Validation Cards - Accordion/Details */}
      <div className="space-y-3">
        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
          Detailed Live Validation Evidence
        </span>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {/* Validation Card 1: Rollback Dry Run */}
          <div 
            onClick={() => setExpandedCard(expandedCard === 'rollback' ? null : 'rollback')}
            className={`bg-slate-950 border rounded-xl p-4 transition-all cursor-pointer hover:border-indigo-500/40 ${
              expandedCard === 'rollback' ? 'border-indigo-500/30 ring-1 ring-indigo-500/10' : 'border-slate-850'
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-[11px] font-bold text-slate-200 block font-mono">Rollback Dry Run</span>
              <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${isRollbackDone ? 'bg-emerald-950/40 text-emerald-400' : 'bg-amber-950/40 text-amber-400'}`}>
                {isRollbackDone ? 'COMPLETED' : 'RUNNING (82%)'}
              </span>
            </div>

            <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-2">
              <span>Progress: {isRollbackDone ? '100%' : '82%'}</span>
              <span>ETA: {isRollbackDone ? '0 min' : '18 min'}</span>
            </div>

            {expandedCard === 'rollback' && (
              <div className="border-t border-slate-900 pt-2.5 mt-2 text-[10.5px] font-mono space-y-2 text-slate-400 leading-relaxed">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-emerald-400">
                    <span>✓</span> <span>Schema rollback executed</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-400">
                    <span>✓</span> <span>Data consistency verified</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-400">
                    <span>✓</span> <span>Migration checksum passed</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <span className={isRollbackDone ? "text-emerald-400" : "text-amber-400 animate-pulse"}>{isRollbackDone ? "✓" : "⚡"}</span> 
                    <span>Sandbox payment replay</span>
                  </div>
                </div>
                <div className="text-[9.5px] bg-slate-900/60 p-2 rounded border border-slate-850/40 font-mono text-indigo-300">
                  Evidence: Liquibase container verified checksum `v3_rollback_check_sha256`. Sandbox replay assert completed.
                </div>
              </div>
            )}
            
            <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono mt-2">
              <span>Click to {expandedCard === 'rollback' ? 'collapse' : 'expand details'}</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${expandedCard === 'rollback' ? 'rotate-180' : ''}`} />
            </div>
          </div>

          {/* Validation Card 2: QA Automation */}
          <div 
            onClick={() => setExpandedCard(expandedCard === 'qa' ? null : 'qa')}
            className={`bg-slate-950 border rounded-xl p-4 transition-all cursor-pointer hover:border-indigo-500/40 ${
              expandedCard === 'qa' ? 'border-indigo-500/30 ring-1 ring-indigo-500/10' : 'border-slate-850'
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-[11px] font-bold text-slate-200 block font-mono">QA Automation Suite</span>
              <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${isQaDone ? 'bg-emerald-950/40 text-emerald-400' : 'bg-slate-950 text-slate-500'}`}>
                {isQaDone ? 'PASSED' : 'PENDING'}
              </span>
            </div>

            <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-2">
              <span>Progress: {isQaDone ? '100%' : '0%'}</span>
              <span>ETA: {isQaDone ? '0 min' : '30 min'}</span>
            </div>

            {expandedCard === 'qa' && (
              <div className="border-t border-slate-900 pt-2.5 mt-2 text-[10.5px] font-mono space-y-2 text-slate-400 leading-relaxed">
                <div className="space-y-1">
                  <div className={`flex items-center gap-1.5 ${isQaDone ? 'text-emerald-400' : 'text-slate-500'}`}>
                    <span>{isQaDone ? '✓' : '○'}</span> <span>12 functional user scenarios</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${isQaDone ? 'text-emerald-400' : 'text-slate-500'}`}>
                    <span>{isQaDone ? '✓' : '○'}</span> <span>Automated headless browser tests</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${isQaDone ? 'text-emerald-400' : 'text-slate-500'}`}>
                    <span>{isQaDone ? '✓' : '○'}</span> <span>Mock payment capture assertions</span>
                  </div>
                </div>
                <div className="text-[9.5px] bg-slate-900/60 p-2 rounded border border-slate-850/40 font-mono text-indigo-300">
                  {isQaDone ? 'Evidence: Staging Playwright test-suite run completed successfully. All 12 assertions validated green.' : 'Prerequisite: Staging database pool credentials must be unblocked before headless browser tests can initialize connectivity.'}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono mt-2">
              <span>Click to {expandedCard === 'qa' ? 'collapse' : 'expand details'}</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${expandedCard === 'qa' ? 'rotate-180' : ''}`} />
            </div>
          </div>

          {/* Validation Card 3: Ingress Webhook HMAC */}
          <div 
            onClick={() => setExpandedCard(expandedCard === 'webhook' ? null : 'webhook')}
            className={`bg-slate-950 border rounded-xl p-4 transition-all cursor-pointer hover:border-indigo-500/40 ${
              expandedCard === 'webhook' ? 'border-indigo-500/30 ring-1 ring-indigo-500/10' : 'border-slate-850'
            }`}
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-[11px] font-bold text-slate-200 block font-mono">Ingress Security Gate</span>
              <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${isSecurityApproved ? 'bg-emerald-950/40 text-emerald-400' : 'bg-rose-950/40 text-rose-400 animate-pulse'}`}>
                {isSecurityApproved ? 'COMPLIANT' : 'EXPOSED'}
              </span>
            </div>

            <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-2">
              <span>Integrity Verification: {isSecurityApproved ? 'Active' : 'Bypassed'}</span>
              <span>HMAC SHA256 Key: {isSecurityApproved ? 'Enabled' : 'Missing'}</span>
            </div>

            {expandedCard === 'webhook' && (
              <div className="border-t border-slate-900 pt-2.5 mt-2 text-[10.5px] font-mono space-y-2 text-slate-400 leading-relaxed">
                <div className="space-y-1">
                  <div className={`flex items-center gap-1.5 ${isSecurityApproved ? 'text-emerald-400' : 'text-rose-400'}`}>
                    <span>{isSecurityApproved ? '✓' : '⚠'}</span> <span>HMAC verification algorithm configured</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${isSecurityApproved ? 'text-emerald-400' : 'text-rose-400'}`}>
                    <span>{isSecurityApproved ? '✓' : '⚠'}</span> <span>Signature verification headers active</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-400">
                    <span>✓</span> <span>Zero bypass occurrences on mock attacks</span>
                  </div>
                </div>
                <div className="text-[9.5px] bg-slate-900/60 p-2 rounded border border-slate-850/40 font-mono text-indigo-300">
                  {isSecurityApproved 
                    ? 'Evidence: Standard-Security-Protocols.txt HMAC validation rule satisfied. Webhook secret verification verified cryptographically in node gateway.' 
                    : 'Prerequisite: Webhook secret must be cryptographically verified against incoming signature headers. Security approval mitigation required.'}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono mt-2">
              <span>Click to {expandedCard === 'webhook' ? 'collapse' : 'expand details'}</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${expandedCard === 'webhook' ? 'rotate-180' : ''}`} />
            </div>
          </div>
        </div>
      </div>

      {/* Production Release Gate Section */}
      <div className="bg-slate-950 p-5 border border-slate-850 rounded-xl space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-900 pb-3 gap-2">
          <div className="space-y-0.5">
            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">Final release verification</span>
            <h3 className="text-sm font-bold text-slate-100 font-sans">Production Release Gate</h3>
          </div>
          
          <div className="flex items-center gap-4 text-xs font-mono">
            <div>
              <span className="text-slate-500 text-[9px] block">OVERALL READINESS</span>
              <span className="text-sm font-black text-indigo-400">{readinessPercentage}%</span>
            </div>
            <div>
              <span className="text-slate-500 text-[9px] block">RELEASE DECISION</span>
              <span className={`text-sm font-black uppercase ${readinessPercentage === 100 ? 'text-emerald-400 font-extrabold' : 'text-amber-400'}`}>
                {readinessPercentage === 100 ? '🟢 APPROVED' : '🟡 IN PROGRESS'}
              </span>
            </div>
          </div>
        </div>

        {/* Visual Release Gate Checklist & Bar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3 font-mono text-[11px] bg-slate-900/40 p-4 rounded-xl border border-slate-850">
            <span className="text-[9px] text-slate-500 uppercase font-black block">Live Release Gate Gauges</span>
            
            <div className="space-y-3">
              {/* Gauge 1: Production Readiness */}
              <div className="space-y-1">
                <div className="flex justify-between text-slate-300 font-bold">
                  <span>Production Readiness</span>
                  <span className="text-indigo-400">{readinessPercentage}%</span>
                </div>
                <div className="text-slate-400 tracking-wider">
                  {barStr}
                </div>
              </div>

              {/* Gauge 2: Rollback Test */}
              <div className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span>Rollback Test</span>
                  <span className={isRollbackDone ? "text-emerald-400 font-bold" : "text-amber-500"}>
                    {isRollbackDone ? "100%" : "82%"}
                  </span>
                </div>
                <div className="tracking-wider">
                  {isRollbackDone ? (
                    <span className="text-emerald-400">██████████</span>
                  ) : (
                    <span className="text-amber-500/80">████████▏<span className="text-slate-800">░</span></span>
                  )}
                </div>
              </div>

              {/* Gauge 3: QA Automation */}
              <div className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span>QA Automation</span>
                  <span className={isQaDone ? "text-emerald-400 font-bold" : "text-slate-500"}>
                    {isQaDone ? "100%" : "0%"}
                  </span>
                </div>
                <div className="tracking-wider">
                  {isQaDone ? (
                    <span className="text-emerald-400">██████████</span>
                  ) : (
                    <span className="text-slate-800">░░░░░░░░░░</span>
                  )}
                </div>
              </div>

              {/* Gauge 4: Executive Approval */}
              <div className="flex justify-between text-slate-300 border-t border-slate-900 pt-2">
                <span>Executive Approval</span>
                <span className={readinessPercentage === 100 ? "text-emerald-400 font-bold" : "text-slate-500"}>
                  {readinessPercentage === 100 ? "Approved" : "Pending"}
                </span>
              </div>
            </div>

            <div className="border-t border-slate-900 pt-2.5 mt-2">
              <span className="text-[9px] text-slate-500 block">OVERALL STATUS</span>
              <span className={`text-[11px] font-black uppercase tracking-wider ${
                blockingItemsCount > 0 
                  ? 'text-rose-400' 
                  : readinessPercentage === 100 
                  ? 'text-emerald-400' 
                  : 'text-amber-400'
              }`}>
                {blockingItemsCount > 0 
                  ? '🔴 Critical Blockers Remaining' 
                  : readinessPercentage === 100 
                  ? '🟢 APPROVED FOR PRODUCTION' 
                  : '🟡 Validation In Progress'}
              </span>
            </div>
          </div>

          {/* Controls and Deploy Button Column */}
          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-2.5 text-xs font-sans">
              <span className="text-[10px] font-mono text-slate-500 uppercase block font-bold">Interactive Verification Checklist</span>
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 bg-slate-900/30 hover:bg-slate-900/60 p-2 rounded border border-slate-900/50 transition-colors">
                  <input 
                    type="checkbox" 
                    id="chk-rollback"
                    checked={isRollbackDone} 
                    onChange={() => toggleMitigation('rollbackScriptImplemented')}
                    className="rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500/20 w-4 h-4 cursor-pointer"
                  />
                  <label htmlFor="chk-rollback" className={`cursor-pointer select-none text-[11px] ${isRollbackDone ? 'text-slate-500 line-through' : 'text-slate-200 font-medium'}`}>
                    Rollback Dry Run Test Verification (+10% Readiness)
                  </label>
                </div>
                
                <div className="flex items-center gap-2.5 bg-slate-900/30 hover:bg-slate-900/60 p-2 rounded border border-slate-900/50 transition-colors">
                  <input 
                    type="checkbox" 
                    id="chk-qa"
                    checked={isQaDone} 
                    onChange={() => toggleMitigation('qaAccelerated')}
                    className="rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500/20 w-4 h-4 cursor-pointer"
                  />
                  <label htmlFor="chk-qa" className={`cursor-pointer select-none text-[11px] ${isQaDone ? 'text-slate-500 line-through' : 'text-slate-200 font-medium'}`}>
                    QA Automation Suite Headless Execution (+6% Readiness)
                  </label>
                </div>

                <div className="flex items-center gap-2.5 bg-slate-900/30 hover:bg-slate-900/60 p-2 rounded border border-slate-900/50 transition-colors">
                  <input 
                    type="checkbox" 
                    id="chk-exec"
                    disabled={blockingItemsCount > 0}
                    checked={readinessPercentage === 100} 
                    onChange={() => {
                      if (!isRollbackDone) toggleMitigation('rollbackScriptImplemented');
                      if (!isQaDone) toggleMitigation('qaAccelerated');
                    }}
                    className="rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500/20 w-4 h-4 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <label htmlFor="chk-exec" className={`cursor-pointer select-none text-[11px] ${(readinessPercentage === 100) ? 'text-slate-400 line-through' : 'text-slate-200 font-medium'} ${blockingItemsCount > 0 ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    Final Executive Engineering Approval Gate
                  </label>
                </div>
              </div>
              
              <p className="text-[10px] font-mono text-slate-500 leading-normal">
                {readinessPercentage === 100 
                  ? '✓ All critical validation milestones have been met. No outstanding deployment blockages remain.'
                  : `Waiting for validation tasks to clear. Check boxes above to simulate.`}
              </p>
            </div>

            {/* Huge dynamic button */}
            <div className="pt-2">
              {readinessPercentage === 100 ? (
                <button 
                  onClick={() => alert("Deployment pipeline initiated! Transmitting migration payloads to Cloud SQL production cluster...")}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 hover:brightness-110 active:scale-98 px-8 py-4 rounded-xl text-xs font-black font-mono tracking-wider uppercase flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 transition-all border border-emerald-400/30"
                >
                  <span>Deploy Now 🚀</span>
                </button>
              ) : (
                <div className="w-full bg-slate-900 border border-slate-800/80 p-4 rounded-xl text-center flex flex-col items-center gap-1 font-mono text-xs text-slate-400 select-none">
                  <span className="font-extrabold text-rose-400 block tracking-wider uppercase text-[10px]">DEPLOYMENT LOCKED</span>
                  <span className="text-[10px] font-medium leading-normal max-w-[240px]">
                    Requires Rollback and QA validations to reach 100% and unlock the Deploy trigger.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
