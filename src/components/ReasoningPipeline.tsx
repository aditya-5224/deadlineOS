import React, { useState, useMemo } from 'react';
import { Cpu, Terminal, Clock, ShieldCheck, CornerDownRight, CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';
import { useDecisionIntelligence } from '../context/DecisionIntelligenceContext';

interface PipelineStage {
  step: string;
  name: string;
  agent: string;
  objective: string;
  time: string;
  confidence: number;
  prompt: string;
  input: string;
  output: string;
  logs: string[];
}

export default function ReasoningPipeline() {
  const [selectedStageIdx, setSelectedStageIdx] = useState<number>(0);
  const { simulationState, simulatedReport, highlightedEntity } = useDecisionIntelligence();
  const [isReasoning, setIsReasoning] = useState<boolean>(false);
  const [animationStep, setAnimationStep] = useState<number>(10); // Default to completed

  const startReasoningCascade = React.useCallback(() => {
    setAnimationStep(0);
    setSelectedStageIdx(0);
    setIsReasoning(true);
  }, []);

  React.useEffect(() => {
    if (!isReasoning) return;
    
    const interval = setInterval(() => {
      setAnimationStep(prev => {
        if (prev >= 10) {
          setIsReasoning(false);
          clearInterval(interval);
          return 10;
        }
        const next = prev + 1;
        setSelectedStageIdx(next);
        return next;
      });
    }, 450);

    return () => clearInterval(interval);
  }, [isReasoning]);

  React.useEffect(() => {
    // Run cascade once on mount with a minor delay
    const timer = setTimeout(() => {
      startReasoningCascade();
    }, 850);
    return () => clearTimeout(timer);
  }, [startReasoningCascade]);

  const numCriticalBlockers = useMemo(() => {
    return (!simulationState.securityApproved ? 1 : 0) + 
           (!simulationState.dependencyUnblocked ? 1 : 0);
  }, [simulationState]);

  const numCompletedMitigations = useMemo(() => {
    return (simulationState.securityApproved ? 1 : 0) + 
           (simulationState.dependencyUnblocked ? 1 : 0) + 
           (simulationState.infrastructureApproved ? 1 : 0) + 
           (simulationState.rollbackScriptImplemented ? 1 : 0) + 
           (simulationState.qaAccelerated ? 1 : 0);
  }, [simulationState]);

  const resolvedDependencyChains = useMemo(() => {
    return (simulationState.securityApproved ? 1 : 0) + 
           (simulationState.dependencyUnblocked ? 1 : 0);
  }, [simulationState]);

  const recommendationText = useMemo(() => {
    if (!simulationState.securityApproved && !simulationState.dependencyUnblocked) {
      return "Resolve critical IAM DB credentials and secure Webhook HMAC verification.";
    } else if (!simulationState.securityApproved) {
      return "Authorize Webhook HMAC verification to eliminate payload bypass exposure.";
    } else if (!simulationState.dependencyUnblocked) {
      return "Authorize Kubernetes staging credentials inside Cloud SQL instance settings.";
    } else if (!simulationState.rollbackScriptImplemented || !simulationState.qaAccelerated) {
      return "Proceed with production rollout after executing rollback test and QA validation.";
    } else {
      return "Release certified. Proceed with final automated staging to production deployment.";
    }
  }, [simulationState]);

  const stages: PipelineStage[] = useMemo(() => {
    const launchConf = simulatedReport?.chief_of_staff_assessment?.launch_confidence ?? 68;
    const deliveryProb = simulatedReport?.delivery_prediction?.completion_probability ?? 70;

    return [
      {
        step: '01',
        name: 'Task Understanding',
        agent: 'ContextDiscoveryAgent',
        objective: 'Parse and extract semantic intent from developer tickets',
        time: '124ms',
        confidence: 99,
        prompt: 'Identify core system boundaries, target database parameters, security tokens, and compliance dependencies from ticket: "Setup Stripe intents and secure HMACS on staging database".',
        input: '{ ticket: "Setup Stripe intents...", env: "staging", priority: "High" }',
        output: '{ system_context: "Stripe Payment Gateway", db: "PostgreSQL", auth: "HMAC-SHA256" }',
        logs: [
          'DiscoveryAgent: Initializing ticket token scanner...',
          'DiscoveryAgent: Identified keywords: [Stripe, HMAC, staging, database]',
          'DiscoveryAgent: Categorized as Full-Stack Payment Route Ingestion.'
        ]
      },
      {
        step: '02',
        name: 'Retrieval RAG Engine',
        agent: 'KnowledgeSynthesisAgent',
        objective: 'Query local vector store for matching specifications and code snippets',
        time: '342ms',
        confidence: 96,
        prompt: 'Query "Stripe secure signature postgres" across local index. Retrieve top 5 matching chunks with similarity thresholds > 0.8.',
        input: '{ query: "Stripe credentials PostgreSQL", topK: 5 }',
        output: '{ chunks_found: 4, files: ["database_schema_v3.ddl", "security_policies_v1.md", "prd_documentation_v2.md"] }',
        logs: [
          'KnowledgeSynthesisAgent: querying local Pinecone database vector space...',
          'KnowledgeSynthesisAgent: Found 4 high-affinity vector chunks.',
          'KnowledgeSynthesisAgent: Grounding citations mapped successfully.'
        ]
      },
      {
        step: '03',
        name: 'Evidence Ranking',
        agent: 'RerankerModel',
        objective: 'Rerank chunks based on cross-attention semantic scores',
        time: '95ms',
        confidence: 98,
        prompt: 'Sort retrieved documents based on absolute functional relevance to payment webhook integration guidelines.',
        input: '{ raw_chunks: 4, rerank_model: "CrossEncoder-V2" }',
        output: '{ reranked_chunks: 4, top_score: 0.97, file_leader: "security_policies_v1.md" }',
        logs: [
          'RerankerModel: scoring chunk overlap...',
          'RerankerModel: security_policies_v1.md [Line 112] scored 0.97 (Primary Ingress Signature Validation)',
          'RerankerModel: database_schema_v3.ddl [Line 45] scored 0.94 (Connection pool timeouts)'
        ]
      },
      {
        step: '04',
        name: 'Knowledge Extraction',
        agent: 'SynthesisAgent',
        objective: 'Extract structured constraints and parameter specifications',
        time: '210ms',
        confidence: 94,
        prompt: 'Isolate exact DB connection variables, port targets, signature hash standards, and backup frequencies.',
        input: '{ chunks: 4, schema: "StripeWebhookDBConfig" }',
        output: '{ db_timeout_max: "5000ms", signature_hash: "SHA256", backup_frequency: "Daily" }',
        logs: [
          'SynthesisAgent: Scanning chunk tokens for specific numeric thresholds...',
          'SynthesisAgent: Found database connection pool limit constraint = 5000ms timeout.',
          'SynthesisAgent: Found HMAC secret signature standard = SHA256 hashes.'
        ]
      },
      {
        step: '05',
        name: 'Requirement Mapping',
        agent: 'RTMOrchestrator',
        objective: 'Synthesize the Requirement Traceability Matrix (RTM)',
        time: '180ms',
        confidence: 95,
        prompt: 'Align extracted specs to formal system requirements FR1 to FR12. Highlight gaps.',
        input: `{ specs: ["db_timeout_max", "signature_hash"], rtm: "ActiveRTM" }`,
        output: simulationState.requirementsClarified
          ? '{ mapped_requirements: 12, gaps_identified: 0, gap_label: "None" }'
          : '{ mapped_requirements: 11, gaps_identified: 1, gap_label: "FR11: Backup Restore Schema" }',
        logs: simulationState.requirementsClarified
          ? [
              'RTMOrchestrator: Matching constraints to functional items...',
              'RTMOrchestrator: Mapped FR5 to DB Connection Pool limit.',
              'RTMOrchestrator: Mapped FR7 to Webhook Signature validation.',
              'RTMOrchestrator: Resolved! All 12 requirements mapped with clear, compliant specs.'
            ]
          : [
              'RTMOrchestrator: Matching constraints to functional items...',
              'RTMOrchestrator: Mapped FR5 to DB Connection Pool limit.',
              'RTMOrchestrator: Mapped FR7 to Webhook Signature validation.',
              'RTMOrchestrator: Gap Alert! No documentation matches Backup Restore schema trigger.'
            ]
      },
      {
        step: '06',
        name: 'Dependency Analysis',
        agent: 'DependencyPredictor',
        objective: 'Model topological dependency graph and isolate critical path delays',
        time: '280ms',
        confidence: 93,
        prompt: 'Generate execution cascades. Highlight blocking chains and timeline slippage multipliers.',
        input: `{ requirements: 11, task_queue: "StagingQueue" }`,
        output: simulationState.dependencyUnblocked
          ? '{ total_dependencies: 8, critical_blocking_nodes: [], delay_est: "On Schedule" }'
          : '{ total_dependencies: 8, critical_blocking_nodes: ["PostgreSQL IAM Credential"], delay_est: "2.5 Weeks" }',
        logs: simulationState.dependencyUnblocked
          ? [
              'DependencyPredictor: Mapping topological sequence graph...',
              'DependencyPredictor: Resolved! No active blocking nodes detected in staging environment sequence.',
              'DependencyPredictor: Total critical path delay computes to On Schedule.'
            ]
          : [
              'DependencyPredictor: Mapping topological sequence graph...',
              'DependencyPredictor: Found blocking chain: [PostgreSQL IAM Credentials] -> blocks [FR5 Retry Queue] -> blocks [Step 1: Stripe Integration]',
              'DependencyPredictor: Total critical path blockage computes to +2.5 Weeks slippage.'
            ]
      },
      {
        step: '07',
        name: 'Conflict Resolution',
        agent: 'ConflictResolverAgent',
        objective: 'Isolate conflicting guidelines in documents',
        time: '150ms',
        confidence: 97,
        prompt: 'Cross-check database pooling policies against firewall ingress routing policies for overlaps.',
        input: '{ policies: ["db_pooling", "ingress_firewall"] }',
        output: '{ conflicts: 0, warnings: 1, warning_desc: "IAM proxy routing might bypass local port bounds" }',
        logs: [
          'ConflictResolverAgent: Auditing rule conditions...',
          'ConflictResolverAgent: 0 guide contradictions found.',
          'ConflictResolverAgent: Triggered warning: IAM proxy routing bypasses local staging firewall.'
        ]
      },
      {
        step: '08',
        name: 'Risk Prediction',
        agent: 'RiskEngine',
        objective: 'Assess probability and severity of operational hazards',
        time: '190ms',
        confidence: 91,
        prompt: 'Trace system states. Flag connection timeouts, unverified payloads, and configuration slip vulnerabilities.',
        input: '{ systems: ["Staging SQL", "Webhook endpoint"] }',
        output: JSON.stringify({
          hazards: (!simulationState.dependencyUnblocked ? 1 : 0) + (!simulationState.securityApproved ? 1 : 0),
          hazard_labels: [
            !simulationState.dependencyUnblocked && "HZ-01: Connection Timeout",
            !simulationState.securityApproved && "HZ-02: Bypass Risk"
          ].filter(Boolean)
        }),
        logs: [
          'RiskEngine: Modeling operational state machines...',
          !simulationState.dependencyUnblocked && 'RiskEngine: Flagged HZ-01: PostgreSQL connection timeout (Probability: High, Severity: Major)',
          !simulationState.securityApproved && 'RiskEngine: Flagged HZ-02: Webhook signature bypass (Probability: Medium, Severity: Critical)',
          (simulationState.dependencyUnblocked && simulationState.securityApproved) && 'RiskEngine: Clear! All priority hazards have been successfully resolved by active simulations.'
        ].filter((x): x is string => typeof x === 'string')
      },
      {
        step: '09',
        name: 'Planning',
        agent: 'ExecutionPlanner',
        objective: 'Synthesize optimal, sequential task runbooks',
        time: '310ms',
        confidence: 96,
        prompt: 'Synthesize a step-by-step implementation guide with verification, owner, and rollback steps.',
        input: '{ tasks: ["Stripe intents", "Webhook security", "Staging SQL migration"] }',
        output: JSON.stringify({
          total_steps: 3,
          owner_map: ["Lead Dev", "InfoSec", "DevOps"],
          blocked_steps: (!simulationState.dependencyUnblocked ? 1 : 0) + (!simulationState.securityApproved ? 1 : 0)
        }),
        logs: [
          'ExecutionPlanner: Sequencing operations based on dependency cascades...',
          `ExecutionPlanner: Created Step 1 (Stripe Intent, Owner: Lead Dev, status: ${simulationState.dependencyUnblocked ? 'Completed' : 'Blocked'})`,
          `ExecutionPlanner: Created Step 2 (Webhook HMAC validation, Owner: InfoSec, status: ${simulationState.securityApproved ? 'Completed' : 'Blocked'})`,
          'ExecutionPlanner: Created Step 3 (Staging Cloud SQL migration, Owner: DevOps, status: Active)'
        ]
      },
      {
        step: '10',
        name: 'Recommendation',
        agent: 'AdvisorAgent',
        objective: 'Formulate actionable, grounded executive recommendations',
        time: '140ms',
        confidence: 94,
        prompt: 'Convert active risk hazards and blocking chains into command recommendation cards.',
        input: JSON.stringify({
          hazards: [!simulationState.dependencyUnblocked && "HZ-01", !simulationState.securityApproved && "HZ-02"].filter(Boolean),
          blockages: [!simulationState.dependencyUnblocked && "IAM postgres credentials"].filter(Boolean)
        }),
        output: JSON.stringify({
          recommendations: 2 + (!simulationState.dependencyUnblocked ? 1 : 0) + (!simulationState.securityApproved ? 1 : 0),
          leader: simulationState.dependencyUnblocked ? "Configure Webhook HMAC Verification" : "Authorize DB Credentials"
        }),
        logs: [
          'AdvisorAgent: Formulating recommendations with business & tech alignments...',
          !simulationState.dependencyUnblocked && 'AdvisorAgent: Added Recommendation: Authorize Production DB Credentials',
          !simulationState.securityApproved && 'AdvisorAgent: Added Recommendation: Configure Webhook HMAC Verification',
          'AdvisorAgent: Added Recommendation: Integrate DDL Rollbacks',
          'AdvisorAgent: Added Recommendation: Ingress staging migration'
        ].filter((x): x is string => typeof x === 'string')
      },
      {
        step: '11',
        name: 'Final Decision',
        agent: 'ExecutiveOrchestrator',
        objective: 'Synthesize final executive summary report with launch confidence metrics',
        time: '110ms',
        confidence: 97,
        prompt: 'Consolidate all agent outputs into final Executive Report with launch confidence scoring.',
        input: '{ all_agent_outputs: true }',
        output: `{ launch_confidence: ${launchConf}, delivery_probability: ${deliveryProb}, summary: "Completed" }`,
        logs: [
          'ExecutiveOrchestrator: Aggregating Launch scores...',
          `ExecutiveOrchestrator: Compiled Final Executive Report with ${launchConf}% Launch Confidence and ${deliveryProb}% Delivery Probability.`,
          'ExecutiveOrchestrator: Standing by for interactive scenario simulations.'
        ]
      }
    ];
  }, [simulationState, simulatedReport]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4" id="section-ai-reasoning">
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-4.5 h-4.5 text-indigo-400" />
          <h2 className="text-xs font-black uppercase text-indigo-300 tracking-wider">
            AI Reasoning Explorer &amp; Tracing Debugger
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={startReasoningCascade}
            disabled={isReasoning}
            className={`px-3 py-1 rounded text-[10px] font-mono font-bold uppercase tracking-wider transition-all border ${
              isReasoning
                ? 'bg-indigo-950/20 border-indigo-500/20 text-indigo-500 cursor-not-allowed animate-pulse'
                : 'bg-indigo-950 hover:bg-indigo-900 border-indigo-500/30 text-indigo-300 hover:border-indigo-500'
            }`}
          >
            {isReasoning ? '⚡ Executing Cascade...' : '▶ Run Reasoning Cascade'}
          </button>
          <span className="text-[10px] text-slate-500 font-mono">11-Stage Reasoning Pipeline</span>
        </div>
      </div>

      {/* Dynamic Reasoning Summary Panel */}
      <div className="bg-slate-950/60 border border-slate-850 rounded-xl p-4 font-mono text-xs space-y-3">
        <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider block">AI Reasoning State Summary</span>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 leading-relaxed">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="h-4 w-4 rounded-full bg-emerald-950/50 border border-emerald-500/30 flex items-center justify-center text-[10px] font-black font-sans text-emerald-400">✓</span>
              <span>Parsed 6 engineering documents</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="h-4 w-4 rounded-full bg-emerald-950/50 border border-emerald-500/30 flex items-center justify-center text-[10px] font-black font-sans text-emerald-400">✓</span>
              <span>Identified 12 functional requirements</span>
            </div>
          </div>
          
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-slate-300">
              {numCriticalBlockers > 0 ? (
                <>
                  <span className="h-4 w-4 rounded-full bg-rose-950/50 border border-rose-500/30 flex items-center justify-center text-[10px] font-black font-sans text-rose-400">!</span>
                  <span className="text-rose-400 font-bold">Detected {numCriticalBlockers} critical deployment risk{numCriticalBlockers > 1 ? 's' : ''}</span>
                </>
              ) : (
                <>
                  <span className="h-4 w-4 rounded-full bg-emerald-950/50 border border-emerald-500/30 flex items-center justify-center text-[10px] font-black font-sans text-emerald-400">✓</span>
                  <span className="text-emerald-400 font-bold">All critical deployment risks resolved</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="h-4 w-4 rounded-full bg-emerald-950/50 border border-emerald-500/30 flex items-center justify-center text-[10px] font-black font-sans text-emerald-400">✓</span>
              <span>Simulated {numCompletedMitigations} mitigation scenario{numCompletedMitigations !== 1 ? 's' : ''}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="h-4 w-4 rounded-full bg-emerald-950/50 border border-emerald-500/30 flex items-center justify-center text-[10px] font-black font-sans text-emerald-400">✓</span>
              <span>Resolved {resolvedDependencyChains} / 2 critical dependency chain{resolvedDependencyChains !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex items-center gap-1.5 text-indigo-300 shrink-0 min-w-0">
              <span className="text-indigo-400 font-black">→</span>
              <div className="truncate">
                <span className="text-slate-500 font-sans text-[9px] uppercase tracking-wider block leading-none">Recommendation</span>
                <span className="text-xs font-bold leading-normal truncate block">{recommendationText}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[340px] items-start">
        {/* Horizontal/Vertical Pipeline Nav */}
        <div className="lg:col-span-4 h-full overflow-y-auto border border-slate-850/60 bg-slate-950/40 rounded-xl p-2.5 space-y-1 scrollbar-thin">
          {stages.map((stage, idx) => {
            const isSelected = selectedStageIdx === idx;
            const isCompleted = idx < animationStep || (!isReasoning && animationStep === 10);
            const isActive = isReasoning && idx === animationStep;
            const isPending = isReasoning && idx > animationStep;

            const isHighlighted = highlightedEntity?.toLowerCase().includes(`stage-${stage.name.toLowerCase().replace(' ', '-')}`) || 
              (highlightedEntity?.toLowerCase().includes('retrieval') && idx === 1) ||
              (highlightedEntity?.toLowerCase().includes('synthesis') && idx === 2);

            return (
              <button
                key={stage.step}
                onClick={() => {
                  if (!isPending) {
                    setSelectedStageIdx(idx);
                  }
                }}
                className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-all ${
                  isSelected 
                    ? 'bg-indigo-950/50 text-indigo-200 border border-indigo-500/30' 
                    : isHighlighted
                      ? 'border border-indigo-500/50 bg-slate-950 text-indigo-300 animate-pulse'
                      : isPending
                        ? 'opacity-30 cursor-not-allowed bg-slate-950/10 border border-transparent'
                        : 'bg-slate-950/30 border border-transparent hover:bg-slate-900 text-slate-400'
                }`}
              >
                <span className={`text-[10px] font-mono font-bold w-5 text-right transition-all duration-300 ${
                  isActive 
                    ? 'text-indigo-400 font-black animate-bounce' 
                    : isCompleted 
                      ? 'text-emerald-400 font-black' 
                      : 'text-slate-700'
                }`}>
                  {isCompleted ? '✓' : (isActive ? '▶' : stage.step)}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-semibold block truncate leading-tight flex items-center gap-1.5">
                    {stage.name}
                    {isActive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-ping inline-block"></span>
                    )}
                  </span>
                  <span className="text-[9px] text-slate-500 block truncate font-mono">{stage.agent}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Debug Trace Output Card */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-850 rounded-xl p-4.5 flex flex-col justify-between h-full font-mono text-[11px] text-slate-300 relative overflow-hidden">
          {/* Header */}
          <div className="space-y-3.5 flex-1 overflow-y-auto pr-1">
            <div className="flex items-center justify-between border-b border-slate-900 pb-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-xs font-bold text-slate-100">{stages[selectedStageIdx].name} Trace Logs</span>
              </div>
              <div className="flex items-center gap-3 text-[9px] text-slate-500">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {stages[selectedStageIdx].time}</span>
                <span>•</span>
                <span className="text-emerald-400 font-bold">Conf: {stages[selectedStageIdx].confidence}%</span>
              </div>
            </div>

            {/* Tracing parameters */}
            <div className="space-y-3 font-sans">
              <div>
                <span className="text-slate-500 font-mono text-[8.5px] uppercase block tracking-wider">Agent Role &amp; Objective</span>
                <div className="text-slate-200 mt-0.5 flex items-start gap-1">
                  <CornerDownRight className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                  <span><strong>{stages[selectedStageIdx].agent}</strong>: {stages[selectedStageIdx].objective}</span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-mono text-[8.5px] uppercase block tracking-wider">Prompt Payload Context</span>
                <p className="text-slate-400 mt-0.5 italic text-[10.5px] bg-slate-900/40 p-2 border border-slate-850/50 rounded-md">
                  "{stages[selectedStageIdx].prompt}"
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-slate-500 font-mono text-[8.5px] uppercase block tracking-wider">Structured Input ({stages[selectedStageIdx].agent})</span>
                  <pre className="bg-slate-900 p-2 rounded text-[10px] text-indigo-300 overflow-x-auto border border-slate-850/30 font-mono">
                    {stages[selectedStageIdx].input}
                  </pre>
                </div>
                <div>
                  <span className="text-slate-500 font-mono text-[8.5px] uppercase block tracking-wider">Structured Output ({stages[selectedStageIdx].agent})</span>
                  <pre className="bg-slate-900 p-2 rounded text-[10px] text-emerald-400 overflow-x-auto border border-slate-850/30 font-mono">
                    {stages[selectedStageIdx].output}
                  </pre>
                </div>
              </div>

              {/* Logs */}
              <div>
                <span className="text-slate-500 font-mono text-[8.5px] uppercase block tracking-wider">Trace console stdout</span>
                <div className="bg-slate-900 p-2.5 rounded-md border border-slate-850/60 font-mono text-[9.5px] text-slate-400 space-y-1">
                  {stages[selectedStageIdx].logs.map((log, lIdx) => (
                    <div key={lIdx} className="flex gap-1.5 items-start">
                      <span className="text-slate-600 shrink-0 select-none">[{lIdx + 1}]</span>
                      <span className="leading-normal">{log}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
