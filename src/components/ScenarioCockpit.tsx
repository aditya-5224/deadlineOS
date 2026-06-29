import React from 'react';
import { Sliders, RefreshCw, Sparkles, Database, Shield, Zap, GitCommit, Check, Clock, TrendingUp } from 'lucide-react';
import { useDecisionIntelligence } from '../context/DecisionIntelligenceContext';

export default function ScenarioCockpit() {
  const { originalReport, simulatedReport, simulationState, toggleMitigation, resetSimulation } = useDecisionIntelligence();

  if (!originalReport || !simulatedReport) return null;

  // Derive deltas
  const launchBefore = originalReport.chief_of_staff_assessment?.launch_confidence || 65;
  const launchAfter = simulatedReport.chief_of_staff_assessment?.launch_confidence || 65;
  const launchDelta = launchAfter - launchBefore;

  const deliveryBefore = originalReport.delivery_prediction?.completion_probability || 70;
  const deliveryAfter = simulatedReport.delivery_prediction?.completion_probability || 70;
  const deliveryDelta = deliveryAfter - deliveryBefore;

  const readinessBefore = originalReport.execution_readiness?.score || 72;
  const readinessAfter = simulatedReport.execution_readiness?.score || 72;
  const readinessDelta = readinessAfter - readinessBefore;

  const delayBefore = originalReport.chief_of_staff_assessment?.estimated_delay || "2.5 Weeks";
  const delayAfter = simulatedReport.chief_of_staff_assessment?.estimated_delay || "2.5 Weeks";

  const healthBefore = originalReport.chief_of_staff_assessment?.overall_program_health || "Amber";
  const healthAfter = simulatedReport.chief_of_staff_assessment?.overall_program_health || "Amber";

  const toggles = [
    { key: 'dependencyUnblocked' as const, label: 'Resolve DB Credentials', desc: 'Map postgres staging connection roles', impact: '+12% Probability' },
    { key: 'rollbackScriptImplemented' as const, label: 'Enable Rollback Scripts', desc: 'Automate schema rollback policies', impact: '+5% Confidence' },
    { key: 'infrastructureApproved' as const, label: 'CI/CD Migration', desc: 'Bypass ingress routing firewall blocks', impact: '+8% Probability' },
    { key: 'securityApproved' as const, label: 'Security Approval', desc: 'Formally approve SHA256 webhook keys', impact: '+10% Confidence' },
    { key: 'qaAccelerated' as const, label: 'Backup Validation', desc: 'Automated cluster backup validation suites', impact: '+8% Confidence' },
    { key: 'requirementsClarified' as const, label: 'Retry Queue Spec', desc: 'Clear functional PRD specification gaps', impact: '+15% Confidence' }
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4" id="section-scenario-simulator">
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4.5 h-4.5 text-indigo-400 animate-pulse" />
          <h2 className="text-xs font-black uppercase text-indigo-300 tracking-wider">
            Scenario Cockpit &amp; Interactive Simulator
          </h2>
        </div>
        <button
          onClick={resetSimulation}
          className="text-[10px] bg-slate-950 border border-slate-850 hover:bg-slate-900 text-slate-400 hover:text-slate-200 px-2.5 py-1 rounded-md font-mono flex items-center gap-1.5 transition-all"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Reset Simulation</span>
        </button>
      </div>

      {/* Grid of Interactive Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
        {toggles.map((item) => {
          const isActive = simulationState[item.key as keyof typeof simulationState];
          return (
            <button
              key={item.key}
              onClick={() => toggleMitigation(item.key)}
              className={`p-3.5 rounded-xl border text-left flex flex-col justify-between gap-3 transition-all duration-300 relative group scale-100 hover:scale-[1.02] active:scale-[0.98] ${
                isActive 
                  ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-300 shadow-lg shadow-emerald-500/5' 
                  : 'bg-slate-950 border-slate-850 hover:border-slate-800 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className={`text-[8px] font-mono uppercase font-bold ${isActive ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {isActive ? 'Simulated Active' : 'Proposed'}
                </span>
                <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-all ${
                  isActive 
                    ? 'bg-emerald-500 border-emerald-400 text-slate-950' 
                    : 'border-slate-800 group-hover:border-slate-700 bg-slate-900'
                }`}>
                  {isActive && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
              </div>
              <div>
                <span className={`text-xs font-bold block ${isActive ? 'text-slate-100' : 'text-slate-300 group-hover:text-slate-100 transition-colors'}`}>
                  {item.label}
                </span>
                <p className="text-[10px] text-slate-500 mt-0.5 leading-normal truncate group-hover:text-slate-400 transition-colors">
                  {item.desc}
                </p>
                <span className={`text-[9px] font-mono font-bold mt-1.5 inline-block ${isActive ? 'text-emerald-400' : 'text-indigo-400'}`}>
                  {item.impact}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Delta Comparison Summary Card */}
      <div className="bg-slate-950 p-4.5 rounded-xl border border-slate-850 grid grid-cols-1 md:grid-cols-12 gap-5 text-xs">
        {/* Delta List */}
        <div className="md:col-span-7 space-y-3">
          <span className="text-[9px] font-black text-indigo-400 uppercase tracking-wider block font-mono">Live Recalculation delta</span>
          
          <div className="grid grid-cols-2 gap-3 font-mono text-[11px]">
            {/* Launch Confidence */}
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-850/50 flex justify-between items-center">
              <div>
                <span className="text-slate-500 text-[9px] block">Launch Confidence</span>
                <span className="text-slate-400">{launchBefore}%</span>
                <span className="text-slate-500 mx-1.5">&rarr;</span>
                <span className={`font-bold ${launchDelta > 0 ? 'text-emerald-400' : 'text-slate-200'}`}>{launchAfter}%</span>
              </div>
              {launchDelta > 0 && (
                <span className="bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded text-[10px] font-bold">+{launchDelta}%</span>
              )}
            </div>

            {/* Delivery Probability */}
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-850/50 flex justify-between items-center">
              <div>
                <span className="text-slate-500 text-[9px] block">Delivery Probability</span>
                <span className="text-slate-400">{deliveryBefore}%</span>
                <span className="text-slate-500 mx-1.5">&rarr;</span>
                <span className={`font-bold ${deliveryDelta > 0 ? 'text-emerald-400' : 'text-slate-200'}`}>{deliveryAfter}%</span>
              </div>
              {deliveryDelta > 0 && (
                <span className="bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded text-[10px] font-bold">+{deliveryDelta}%</span>
              )}
            </div>

            {/* Execution Readiness */}
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-850/50 flex justify-between items-center">
              <div>
                <span className="text-slate-500 text-[9px] block">Execution Readiness</span>
                <span className="text-slate-400">{readinessBefore}%</span>
                <span className="text-slate-500 mx-1.5">&rarr;</span>
                <span className={`font-bold ${readinessDelta > 0 ? 'text-emerald-400' : 'text-slate-200'}`}>{readinessAfter}%</span>
              </div>
              {readinessDelta > 0 && (
                <span className="bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded text-[10px] font-bold">+{readinessDelta}%</span>
              )}
            </div>

            {/* Timeline slippage */}
            <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-850/50 flex justify-between items-center">
              <div>
                <span className="text-slate-500 text-[9px] block">Timeline Risk</span>
                <span className="text-rose-400">{delayBefore}</span>
                <span className="text-slate-500 mx-1.5">&rarr;</span>
                <span className={`font-bold ${delayAfter === "On Schedule" ? 'text-emerald-400' : 'text-slate-200'}`}>{delayAfter}</span>
              </div>
              {delayBefore !== delayAfter && (
                <span className="bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded text-[9px] font-bold">Mitigated</span>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic impact explanation */}
        <div className="md:col-span-5 bg-slate-900/40 p-3.5 border border-slate-850 rounded-xl flex flex-col justify-between">
          <div className="space-y-1.5">
            <span className="text-[9px] font-black text-indigo-400 uppercase tracking-wider block font-mono flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Recalculation Reasoning
            </span>
            <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
              {launchDelta > 0 || deliveryDelta > 0 || readinessDelta > 0
                ? `Mitigations applied! Unblocking credentials and firewall specs dynamically resolved ${simulationState.dependencyUnblocked ? 'HZ-01 (Database connection Drops)' : ''} ${simulationState.securityApproved ? 'and HZ-02 (Signature Bypass)' : ''} in the pipeline trace, unblocking critical path tasks.`
                : "Cockpit standing by. Select proposed actions above. The mathematical propagation engine will calculate before vs. after deltas, unblock dependency pathways, and trace grounded reasons reactively."}
            </p>
          </div>

          <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 pt-2 border-t border-slate-850 mt-2">
            <span>Prediction Confidence: <strong className="text-indigo-400">94%</strong></span>
            <span className="text-emerald-400 flex items-center gap-1 font-bold">
              ● {healthAfter} Health
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
