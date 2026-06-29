import React, { createContext, useContext, useState, useMemo } from 'react';
import { Report, GraphNode, GraphEdge } from '../types';

export interface SimulationState {
  securityApproved: boolean;
  requirementsClarified: boolean;
  dependencyUnblocked: boolean;
  qaAccelerated: boolean;
  rollbackScriptImplemented: boolean;
  infrastructureApproved: boolean;
  unreliableSources: string[]; // List of source names marked as unreliable
}

export interface DownstreamImpact {
  requirements: string[];
  risks: string[];
  executionSteps: string[];
  recommendations: string[];
  kpis: string[];
  documents: string[];
  tasks: string[];
  evidence: string[];
}

interface DecisionIntelligenceContextType {
  originalReport: Report | null;
  simulatedReport: Report | null;
  simulationState: SimulationState;
  setSimulationState: React.Dispatch<React.SetStateAction<SimulationState>>;
  selectedNodeId: string | null;
  setSelectedNodeId: (id: string | null) => void;
  highlightedEntity: string | null;
  setHighlightedEntity: (entity: string | null) => void;
  downstreamImpacts: DownstreamImpact;
  toggleMitigation: (key: keyof Omit<SimulationState, 'unreliableSources'>) => void;
  toggleSourceReliability: (sourceName: string) => void;
  resetSimulation: () => void;
  isImpacted: (id: string, type: 'requirement' | 'risk' | 'executionStep' | 'recommendation' | 'kpi' | 'document' | 'task' | 'evidence') => boolean;
  readinessPercentage: number;
  blockingItemsCount: number;
  pendingItemsCount: number;
  estimatedRemainingMins: number;
}

const DecisionIntelligenceContext = createContext<DecisionIntelligenceContextType | undefined>(undefined);

export function useDecisionIntelligence() {
  const context = useContext(DecisionIntelligenceContext);
  if (!context) {
    throw new Error('useDecisionIntelligence must be used within a DecisionIntelligenceProvider');
  }
  return context;
}

// Deep clone helper
function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

// CENTRALIZED CALCULATIONS & MATHEMATICAL PROPAGATION ENGINE
export function computeSimulatedReport(report: Report, state: SimulationState): Report {
  const sim = deepClone(report);
  if (!sim) return sim;

  // 1. CONFIDENCE PROPAGATION & UNRELIABLE SOURCE PENALTIES (Priority 6)
  const sourcePenalties = state.unreliableSources.length * 12; // -12% Launch Confidence per unreliable source
  const deliveryPenalty = state.unreliableSources.length * 10; // -10% Delivery Probability per unreliable source
  const kpiPenalty = state.unreliableSources.length * 15;      // -15% KPI Health per unreliable source

  // Penalize retrieval audit sources in-place
  if (sim.retrieval_audit?.sources) {
    sim.retrieval_audit.sources = sim.retrieval_audit.sources.map(src => {
      if (state.unreliableSources.includes(src.name)) {
        return {
          ...src,
          score: Math.max(0, src.score - 80),
          vector_similarity: Math.max(0, (src.vector_similarity || 0.9) - 0.5),
          freshness_score: Math.max(0, (src.freshness_score || 90) - 60),
          reason_selected: `${src.reason_selected || ''} [CRITICAL WARNING: Marked as unreliable by executive decision!]`
        };
      }
      return src;
    });
  }

  // 2. CALCULATE MITIGATION BONUSES
  let launchBonus = 0;
  let deliveryBonus = 0;
  let delayWeeksReduced = 0;

  if (state.securityApproved) {
    launchBonus += 10;
    deliveryBonus += 8;
  }
  if (state.requirementsClarified) {
    launchBonus += 15;
    deliveryBonus += 12;
    // Requirements gap disappears
    if (sim.requirement_coverage_matrix) {
      sim.requirement_coverage_matrix = sim.requirement_coverage_matrix.map(item => ({
        ...item,
        status: item.status === 'Gap' ? 'Covered' : item.status,
        evidence: item.status === 'Gap' ? 'Clarified during simulated PRD review' : item.evidence
      }));
    }
    if (sim.execution_readiness) {
      sim.execution_readiness.final_requirement_readiness = 100;
      sim.execution_readiness.requirements_covered = (sim.execution_readiness.requirements_found || 12);
      sim.execution_readiness.requirements_missing = 0;
      sim.execution_readiness.missing_requirements_drilldown = [];
    }
  }
  if (state.dependencyUnblocked) {
    deliveryBonus += 12;
    delayWeeksReduced += 2;
    if (sim.blockers) {
      sim.blockers = []; // Resolve blockers
    }
  }
  if (state.qaAccelerated) {
    launchBonus += 8;
    deliveryBonus += 5;
  }
  if (state.rollbackScriptImplemented) {
    launchBonus += 5;
    deliveryBonus += 5;
  }
  if (state.infrastructureApproved) {
    launchBonus += 6;
    deliveryBonus += 8;
  }

  // Calculate unified readiness percentage
  let readinessPercentage = 48; // Base configuration & compliance
  if (state.dependencyUnblocked) readinessPercentage += 16;
  if (state.securityApproved) readinessPercentage += 12;
  if (state.infrastructureApproved) readinessPercentage += 8;
  if (state.rollbackScriptImplemented) readinessPercentage += 10;
  if (state.qaAccelerated) readinessPercentage += 6;

  // Apply Launch Confidence Updates (Priority 1 & 3)
  if (sim.chief_of_staff_assessment) {
    sim.chief_of_staff_assessment.launch_confidence = readinessPercentage;

    // Update specific sub-confidences
    if (state.securityApproved) sim.chief_of_staff_assessment.security_confidence = 100;
    if (state.requirementsClarified) sim.chief_of_staff_assessment.compliance_confidence = 100;
    if (state.qaAccelerated) sim.chief_of_staff_assessment.testing_confidence = 98;
    if (state.infrastructureApproved) sim.chief_of_staff_assessment.infrastructure_confidence = 96;

    // Adjust estimated delay dynamically
    if (delayWeeksReduced > 0 && sim.chief_of_staff_assessment.estimated_delay) {
      const weeksMatch = sim.chief_of_staff_assessment.estimated_delay.match(/(\d+)\s*weeks?/i);
      if (weeksMatch) {
        const currentWeeks = parseInt(weeksMatch[1], 10);
        const newWeeks = Math.max(0, currentWeeks - delayWeeksReduced);
        sim.chief_of_staff_assessment.estimated_delay = newWeeks === 0 ? "On Schedule" : `${newWeeks} Weeks`;
      }
    }
  }

  // Apply Delivery Prediction Updates
  if (sim.delivery_prediction) {
    sim.delivery_prediction.completion_probability = Math.max(5, readinessPercentage - 2);

    // Adjust factor scores
    sim.delivery_prediction.factors = sim.delivery_prediction.factors.map(factor => {
      let val = factor.score || 0;
      if (state.securityApproved && factor.name.toLowerCase().includes('security')) val = Math.min(100, val + 25);
      if (state.requirementsClarified && factor.name.toLowerCase().includes('requirement')) val = Math.min(100, val + 30);
      if (state.dependencyUnblocked && factor.name.toLowerCase().includes('dependency')) val = Math.min(100, val + 25);
      if (state.qaAccelerated && factor.name.toLowerCase().includes('test')) val = Math.min(100, val + 20);
      return { ...factor, score: val };
    });
  }

  // Apply Execution Readiness Updates
  if (sim.execution_readiness) {
    sim.execution_readiness.score = readinessPercentage;

    sim.execution_readiness.factors = sim.execution_readiness.factors.map(factor => {
      let val = factor.value;
      if (state.requirementsClarified && factor.name.toLowerCase().includes('requirement')) val = 100;
      if (state.infrastructureApproved && factor.name.toLowerCase().includes('infrastructure')) val = 100;
      return { ...factor, value: val };
    });
  }

  // Apply Executive KPIs Updates (Priority 3)
  if (sim.executive_kpis) {
    let kpis = sim.executive_kpis;
    if (state.securityApproved) kpis.compliance_index = Math.min(100, kpis.compliance_index + 15);
    if (state.qaAccelerated) kpis.test_coverage_pct = Math.min(95, Math.max(95, kpis.test_coverage_pct));
    if (state.rollbackScriptImplemented) kpis.rollback_readiness_score = 100;
    if (state.dependencyUnblocked) {
      kpis.sprint_completion_rate = Math.min(100, kpis.sprint_completion_rate + 12);
      kpis.engineering_velocity = Math.min(100, kpis.engineering_velocity + 8);
    }
    kpis.deployment_readiness_score = readinessPercentage;

    // Overall program health recalculation
    const avg = (kpis.engineering_velocity + kpis.sprint_completion_rate + kpis.compliance_index + kpis.deployment_readiness_score + kpis.test_coverage_pct) / 5;
    kpis.overall_program_health_pct = Math.min(Math.max(Math.round(avg - kpiPenalty), 5), 100);
  }

  // Apply Risk Reductions (Priority 5)
  if (sim.risk_attributions) {
    sim.risk_attributions = sim.risk_attributions.map(risk => {
      let score = risk.score;
      if (state.securityApproved && (risk.risk_name.toLowerCase().includes('security') || risk.risk_name.toLowerCase().includes('signature') || risk.risk_name.toLowerCase().includes('webhook'))) {
        score = Math.max(10, Math.round(score * 0.25)); // 75% reduction
      }
      if (state.requirementsClarified && (risk.risk_name.toLowerCase().includes('requirement') || risk.risk_name.toLowerCase().includes('gap') || risk.risk_name.toLowerCase().includes('prd'))) {
        score = Math.max(10, Math.round(score * 0.3)); // 70% reduction
      }
      if (state.dependencyUnblocked && (risk.risk_name.toLowerCase().includes('dependency') || risk.risk_name.toLowerCase().includes('queue') || risk.risk_name.toLowerCase().includes('api'))) {
        score = Math.max(10, Math.round(score * 0.2)); // 80% reduction
      }
      return { ...risk, score };
    });
  }

  // Adjust general risk score
  let baseRiskScore = report.risk_score || 55;
  let riskReduction = 0;
  if (state.securityApproved) riskReduction += 12;
  if (state.requirementsClarified) riskReduction += 15;
  if (state.dependencyUnblocked) riskReduction += 10;
  sim.risk_score = Math.max(10, baseRiskScore - riskReduction + (state.unreliableSources.length * 15));

  // Update recommendations completion state (Priority 2)
  if (sim.explainable_recommendations) {
    sim.explainable_recommendations = sim.explainable_recommendations.map(rec => {
      let isDone = false;
      if (state.securityApproved && rec.action.toLowerCase().includes('security')) isDone = true;
      if (state.requirementsClarified && (rec.action.toLowerCase().includes('prd') || rec.action.toLowerCase().includes('spec') || rec.action.toLowerCase().includes('clarify'))) isDone = true;
      if (state.dependencyUnblocked && (rec.action.toLowerCase().includes('dependency') || rec.action.toLowerCase().includes('unblock') || rec.action.toLowerCase().includes('queue'))) isDone = true;
      if (state.qaAccelerated && rec.action.toLowerCase().includes('test')) isDone = true;
      if (state.rollbackScriptImplemented && rec.action.toLowerCase().includes('rollback')) isDone = true;

      return {
        ...rec,
        urgency: isDone ? 'Low' : rec.urgency,
        priority_score: isDone ? 5 : rec.priority_score,
        // Custom flag to indicate recommendation was simulated complete
        is_simulated_done: isDone
      } as any;
    });
  }

  return sim;
}

// DOWNSTREAM IMPACT GRAPH TRAVERSAL ENGINE (Priority 4)
function traverseDownstream(selectedNodeId: string, edges: GraphEdge[], nodes: GraphNode[]): Set<string> {
  const visited = new Set<string>();
  const queue: string[] = [selectedNodeId];
  visited.add(selectedNodeId);

  // Traverse downstream
  while (queue.length > 0) {
    const current = queue.shift()!;
    // Find all edges where current blocks, supports, or is dependencies
    // For general illumination, we consider both directions as long as there is a conceptual flow
    const outgoing = edges.filter(e => e.source === current || e.target === current);
    
    for (const edge of outgoing) {
      const neighbor = edge.source === current ? edge.target : edge.source;
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }

  return visited;
}

export function DecisionIntelligenceProvider({ children, report }: { children: React.ReactNode; report: Report | null }) {
  const [simulationState, setSimulationState] = useState<SimulationState>({
    securityApproved: true,
    requirementsClarified: false,
    dependencyUnblocked: true,
    qaAccelerated: false,
    rollbackScriptImplemented: false,
    infrastructureApproved: true,
    unreliableSources: []
  });

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [highlightedEntity, setHighlightedEntity] = useState<string | null>(null);

  const simulatedReport = useMemo(() => {
    if (!report) return null;
    return computeSimulatedReport(report, simulationState);
  }, [report, simulationState]);

  const toggleMitigation = (key: keyof Omit<SimulationState, 'unreliableSources'>) => {
    setSimulationState(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const toggleSourceReliability = (sourceName: string) => {
    setSimulationState(prev => {
      const isUnreliable = prev.unreliableSources.includes(sourceName);
      const unreliableSources = isUnreliable
        ? prev.unreliableSources.filter(name => name !== sourceName)
        : [...prev.unreliableSources, sourceName];
      return { ...prev, unreliableSources };
    });
  };

  const resetSimulation = () => {
    setSimulationState({
      securityApproved: true,
      requirementsClarified: false,
      dependencyUnblocked: true,
      qaAccelerated: false,
      rollbackScriptImplemented: false,
      infrastructureApproved: true,
      unreliableSources: []
    });
    setSelectedNodeId(null);
  };

  // Computes which entities are highlighted based on selected node in graph
  const downstreamImpacts = useMemo<DownstreamImpact>(() => {
    const impacts: DownstreamImpact = {
      requirements: [],
      risks: [],
      executionSteps: [],
      recommendations: [],
      kpis: [],
      documents: [],
      tasks: [],
      evidence: []
    };

    if (!selectedNodeId || !report) return impacts;

    const nodes = report.relationship_graph_v2?.nodes || [];
    const edges = report.relationship_graph_v2?.edges || [];

    const affectedNodeIds = traverseDownstream(selectedNodeId, edges, nodes);

    // Map affected node labels and IDs to categories
    affectedNodeIds.forEach(id => {
      const node = nodes.find(n => n.id === id);
      if (!node) return;

      const labelLower = node.label.toLowerCase();

      // Categorize
      if (node.type === 'Task') {
        impacts.tasks.push(node.label);
      } else if (node.type === 'PRD' || node.type === 'Architecture' || node.type === 'Email' || node.type === 'Jira') {
        impacts.documents.push(node.label);
      } else if (node.type === 'Dependency') {
        impacts.tasks.push(node.label);
        impacts.requirements.push(node.label);
      } else if (node.type === 'Recommendation') {
        impacts.recommendations.push(node.label);
      } else if (node.type === 'Risk') {
        impacts.risks.push(node.label);
      } else if (node.type === 'ExecutionPlan') {
        impacts.executionSteps.push(node.label);
      }

      // Semantic inferences to align with other tables
      if (labelLower.includes('fr') || labelLower.includes('req') || labelLower.includes('requirement')) {
        impacts.requirements.push(node.label);
        // Extract requirement ID like FR2
        const match = labelLower.match(/fr\d+/);
        if (match) impacts.requirements.push(match[0].toUpperCase());
      }
    });

    // Traverse risks and add semantically linked ones
    if (impacts.risks.length > 0) {
      impacts.kpis.push('Risk Vector Trend');
    }

    // Always illuminate core scores if dependencies are selected
    impacts.kpis.push('Deployment Readiness', 'Overall Program Health');
    impacts.evidence.push(selectedNodeId);

    return impacts;
  }, [selectedNodeId, report]);

  // Helper function to check if an item is impacted by the graph selection
  const isImpacted = (id: string, type: 'requirement' | 'risk' | 'executionStep' | 'recommendation' | 'kpi' | 'document' | 'task' | 'evidence'): boolean => {
    if (!selectedNodeId) return false;
    const idLower = id.toLowerCase();
    
    switch (type) {
      case 'requirement':
        return downstreamImpacts.requirements.some(r => idLower.includes(r.toLowerCase()) || r.toLowerCase().includes(idLower));
      case 'risk':
        return downstreamImpacts.risks.some(r => idLower.includes(r.toLowerCase()) || r.toLowerCase().includes(idLower));
      case 'executionStep':
        return downstreamImpacts.executionSteps.some(s => idLower.includes(s.toLowerCase()) || s.toLowerCase().includes(idLower));
      case 'recommendation':
        return downstreamImpacts.recommendations.some(rec => idLower.includes(rec.toLowerCase()) || rec.toLowerCase().includes(idLower));
      case 'kpi':
        return downstreamImpacts.kpis.some(k => idLower.includes(k.toLowerCase()) || k.toLowerCase().includes(idLower));
      case 'document':
        return downstreamImpacts.documents.some(d => idLower.includes(d.toLowerCase()) || d.toLowerCase().includes(idLower));
      case 'task':
        return downstreamImpacts.tasks.some(t => idLower.includes(t.toLowerCase()) || t.toLowerCase().includes(idLower));
      case 'evidence':
        return downstreamImpacts.evidence.some(e => idLower.includes(e.toLowerCase()) || e.toLowerCase().includes(idLower));
      default:
        return false;
    }
  };

  const readinessPercentage = useMemo(() => {
    let score = 48; // Base configuration & compliance
    if (simulationState.dependencyUnblocked) score += 16;
    if (simulationState.securityApproved) score += 12;
    if (simulationState.infrastructureApproved) score += 8;
    if (simulationState.rollbackScriptImplemented) score += 10;
    if (simulationState.qaAccelerated) score += 6;
    return score;
  }, [simulationState]);

  const blockingItemsCount = useMemo(() => {
    return (!simulationState.securityApproved ? 1 : 0) + 
           (!simulationState.dependencyUnblocked ? 1 : 0);
  }, [simulationState]);

  const pendingItemsCount = useMemo(() => {
    let count = 0;
    if (!simulationState.rollbackScriptImplemented) count += 1;
    if (!simulationState.qaAccelerated) count += 1;
    return count;
  }, [simulationState]);

  const estimatedRemainingMins = useMemo(() => {
    return (!simulationState.dependencyUnblocked ? 120 : 0) + 
           (!simulationState.securityApproved ? 30 : 0) + 
           (!simulationState.rollbackScriptImplemented ? 18 : 0) + 
           (!simulationState.qaAccelerated ? 30 : 0);
  }, [simulationState]);

  const value = {
    originalReport: report,
    simulatedReport,
    simulationState,
    setSimulationState,
    selectedNodeId,
    setSelectedNodeId,
    highlightedEntity,
    setHighlightedEntity,
    downstreamImpacts,
    toggleMitigation,
    toggleSourceReliability,
    resetSimulation,
    isImpacted,
    readinessPercentage,
    blockingItemsCount,
    pendingItemsCount,
    estimatedRemainingMins
  };

  return (
    <DecisionIntelligenceContext.Provider value={value}>
      {children}
    </DecisionIntelligenceContext.Provider>
  );
}
