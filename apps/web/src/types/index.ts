export interface Task {
  task_id: string;
  title: string;
  description: string;
  deadline: string;
  status: 'pending' | 'analyzing' | 'completed' | 'failed';
  created_at: string;
  is_demo?: boolean;
}

export interface Document {
  document_id: string;
  task_id?: string;
  name: string;
  source_type: 'Jira' | 'Gmail' | 'PRD' | 'Architecture' | 'SOP' | 'API Documentation';
  file_path?: string;
  content?: string;
  size?: number;
  created_at: string;
  topic_metadata?: {
    primaryDomain: string;
    subdomain: string;
    businessFunction: string;
    technologyStack: string;
    confidence: number;
    reason: string;
    matchedKeywords: string[];
    domain?: string;
    tags?: string[];
    entities?: string[];
    technologies?: string[];
    business_area?: string;
    primary_topic?: string;
  };
  domain?: string;
  tags?: string[];
  entities?: string[];
  technologies?: string[];
  business_area?: string;
  primary_topic?: string;
}

export interface Subtask {
  id: string;
  title: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  effort: string;
}

export interface DependencyV2 {
  name: string;
  type: string; // 'Technical' | 'Business' | 'Approval' | 'Missing Requirement' | 'External'
  severity: 'High' | 'Medium' | 'Low';
  reason: string;
  resolution: string;
  // Issue 8 additions
  blocked_tasks?: string[];
  affected_requirements?: string[];
  affected_risks?: string[];
  affected_recommendations?: string[];
  affected_timeline?: string;
}

export interface ExecutionReadiness {
  score: number;
  reason: string;
  factors: { name: string; value: number; weight?: number; description?: string }[];
  formula?: string;
  components?: {
    requirementReadiness: number;
    architectureReadiness: number;
    resourceEvidenceReadiness: number;
    complexityReadiness: number;
    temporalDeadlineBuffer: number;
  };
  // Issue 3 additions
  requirements_found?: number;
  requirements_covered?: number;
  requirements_partially_covered?: number;
  requirements_missing?: number;
  coverage_percentage?: number;
  critical_requirement_penalty?: number;
  final_requirement_readiness?: number;
  missing_requirements_drilldown?: string[];
}

export interface EnhancedRisk {
  technical_risk: number;
  technical_reason: string;
  requirement_risk: number;
  requirement_reason: string;
  dependency_risk: number;
  dependency_reason: string;
  deadline_risk: number;
  deadline_reason: string;
}

export interface EffortTask {
  name: string;
  hours: number;
  confidence: number;
  reason: string;
}

export interface EffortEstimation {
  total_effort: string;
  breakdown: { phase: string; hours: number; description: string; reason?: string }[];
  critical_path: string[];
  tasks?: EffortTask[];
  reason?: string;
}

export interface DeliveryFactor {
  name: string;
  impact: string;
  weight?: number;
  score?: number;
  contribution?: number;
}

export interface DeliveryPrediction {
  completion_probability: number;
  reason: string;
  factors: DeliveryFactor[];
  formula?: string;
  // Issue 4 additions
  requirement_score?: number;
  architecture_score?: number;
  dependency_score?: number;
  testing_readiness_score?: number;
  timeline_score?: number;
  resource_score?: number;
  critical_blockers_penalty?: number;
  timeline_risk_penalty?: number;
  scope_creep_penalty?: number;
}

export interface ExecutiveInsights {
  top_risks: string[];
  top_dependencies: string[];
  most_important_source: string;
  recommended_next_action: string;
}

// Issue 12: Evidence Strength Classification
export type EvidenceStrength = 'Strong' | 'Moderate' | 'Weak';

// Issue 7: Evidence Chain Explorer
export interface EvidenceChainNode {
  requirement: string;
  retrieved_chunk: string;
  prd_document: string;
  architecture_document: string;
  dependency: string;
  risk: string;
  recommendation: string;
}

// Issue 6: Risk Attribution Engine
export interface RiskAttribution {
  risk_name: string;
  score: number;
  why_it_exists: string;
  evidence: string[];
  contributing_requirements: string[];
  supporting_documents: string[];
  confidence: number;
  impact: 'High' | 'Medium' | 'Low';
  contributors: { name: string; score_contribution: number }[];
  evidence_strength?: EvidenceStrength;
}

// Issue 17: Executive KPI Dashboard
export interface ExecutiveKPIDashboard {
  engineering_velocity: number;
  sprint_completion_rate: number;
  compliance_index: number;
  deployment_readiness_score: number;
  rollback_readiness_score: number;
  test_coverage_pct: number;
  evidence_coverage_pct: number;
  documentation_quality_score: number;
  risk_trend: 'Improving' | 'Stable' | 'Worsening';
  confidence_trend: 'Improving' | 'Stable' | 'Worsening';
  overall_program_health_pct: number;
}

export interface Report {
  report_id: string;
  task_id: string;
  summary: string;
  requirements: string[];
  constraints: string[];
  dependencies: string[];
  sources: string[];
  execution_plan: Subtask[];
  risk_score: number;
  completion_probability: number;
  recommended_actions: string[];
  created_at: string;

  // V2 Upgrades
  dependencies_v2?: DependencyV2[];
  blockers?: string[];
  execution_readiness?: ExecutionReadiness;
  enhanced_risk?: EnhancedRisk;
  effort_estimation?: EffortEstimation;
  delivery_prediction?: DeliveryPrediction;
  executive_insights?: ExecutiveInsights;

  // V3 Upgrades
  execution_trace?: AgentTraceStep[];
  confidence_scores?: ConfidenceScores;
  explainable_recommendations?: ExplainableRecommendation[];
  execution_coach?: ExecutionCoach;

  // Retrieval Audit & Chunk Evidence (Diagnostics & Viewer)
  retrieval_audit?: RetrievalAudit;
  chunk_evidence?: ChunkEvidence[];

  // Chief of Staff additions
  requirement_coverage_matrix?: RequirementCoverageItem[];
  executive_decision_dashboard?: ExecutiveDecisionDashboard;
  chief_of_staff_assessment?: ChiefOfStaffAssessment;
  relationship_graph_v2?: RelationshipGraphV2;
  document_coverage_analytics?: DocumentCoverageAnalytics;
  contradiction_conflicts?: ContradictionConflict[];

  // Issue 6 & 17: CoS V5 additions
  risk_attributions?: RiskAttribution[];
  executive_kpis?: ExecutiveKPIDashboard;
}

export interface RetrievalSource {
  name: string;
  score: number;
  reason: string;
  status: 'Retrieved' | 'Rejected';
  document_id?: string;
  chunk_count?: number;
  embedding_created_at?: string;
  metadata?: {
    size: string;
    type: string;
  };
  topic_classification?: string;
  vector_similarity?: number;
  keyword_overlap?: number;
  topic_match?: number;
  filename_match?: number;
  // Issue 14: Expanded Diagnostics
  entity_match?: number;
  authority_weight?: number;
  freshness_score?: number;
  semantic_rank?: number;
  lexical_rank?: number;
  hybrid_score?: number;
  reason_selected?: string;
}

export interface RetrievalAudit {
  sources: RetrievalSource[];
}

export interface ChunkEvidence {
  chunk_text: string;
  source: string;
  score: number;
  used_by: string[];
  consumers?: string[];
  reason?: string;
  derived_facts?: string[];
  linked_sections?: string[];
  confidence_contribution?: number;
}

export interface AgentTraceStep {
  agent: string;
  status: 'Completed' | 'Pending' | 'In Progress' | 'Failed';
  summary: string;
  timestamp: string;
  key_outputs?: string[];
  inputs?: string[];
  retrieved_docs?: string[];
  rejected_docs?: string[];
  derived_facts?: string[];
  confidence?: number;
  output?: string;
  next_agent?: string;
}

export interface RecommendationImpact {
  dependency_risk_reduction: number;
  deadline_risk_reduction: number;
  technical_risk_reduction: number;
  completion_probability_increase: number;
}

export interface ExplainableRecommendation {
  action: string;
  reason: string;
  evidence: string[];
  business_impact: string;
  technical_impact: string;
  impact_reduction: number;
  urgency: 'High' | 'Medium' | 'Low';
  confidence: number;
  impact_details: RecommendationImpact;
  dependencies?: string[];
  cost?: 'High' | 'Medium' | 'Low';
  risk_reduction_pct?: number;
  priority_score?: number;
  expected_time_saved?: string;
  expected_delivery_gain?: string;
  // Issue 7 & 12: Evidence chain and strength
  evidence_strength?: EvidenceStrength;
  evidence_chain?: EvidenceChainNode;
}

export interface FactorBreakdown {
  name: string;
  value: number;
  weight: number;
  description: string;
}

export interface ConfidenceExplanation {
  name: string;
  score: number;
  reason: string;
  formula?: string;
  factors?: FactorBreakdown[];
  inputs?: string[];
  evidence?: string[];
}

export interface ConfidenceScores {
  dependencies: ConfidenceExplanation[];
  risks: ConfidenceExplanation[];
  recommendations: ConfidenceExplanation[];
  sources: ConfidenceExplanation[];
  retrieval?: number;
}

export interface ExecutionCoach {
  current_risk: string;
  most_important_step: string;
  why: string;
  expected_outcome: string;
  next_recommended_action: string;
  confidence: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: string[];
}

export interface RequirementCoverageItem {
  id: string;
  requirement: string;
  source: string;
  implemented_by: string;
  execution_step: string;
  risk: string;
  recommendation: string;
  status: 'Covered' | 'Partially Covered' | 'Gap';
  // Issue 9: Enhanced RTM trace paths
  evidence?: string;
  dependency?: string;
  implementation?: string;
  testing?: string;
  deployment?: string;
}

export interface ExecutiveDecisionDashboard {
  launch_decision: 'Ready' | 'Not Ready' | 'Go-Live Conditional';
  reason: string;
  blocking_items_count: number;
  medium_risks_count: number;
  critical_risks_count: number;
  recommended_go_live: string;
  current_confidence: number;
  predicted_confidence_after_recs: number;
  deployment_readiness: 'High' | 'Medium' | 'Low' | 'Critical';
  engineering_confidence: number;
  business_confidence: number;
  infrastructure_confidence: number;
}

export interface ChiefOfStaffAssessment {
  overall_program_health: 'Red' | 'Amber' | 'Green';
  launch_confidence: number;
  highest_risk: string;
  biggest_opportunity: string;
  estimated_delay: string;
  required_executive_decisions: string[];
  confidence: number;
  // Issue 5: Detailed Launch Confidence component scores
  architecture_confidence?: number;
  infrastructure_confidence?: number;
  testing_confidence?: number;
  security_confidence?: number;
  compliance_confidence?: number;
  deployment_confidence?: number;
  timeline_confidence?: number;
}

export interface GraphNode {
  id: string;
  label: string;
  type: 'Task' | 'PRD' | 'Architecture' | 'API' | 'Jira' | 'Email' | 'Dependency' | 'Recommendation' | 'Risk' | 'ExecutionPlan';
}

export interface GraphEdge {
  source: string;
  target: string;
  label: 'supports' | 'depends_on' | 'blocks' | 'implements' | 'validates' | 'references' | 'requires' | 'mitigates' | 'confirms' | 'contradicts';
}

export interface RelationshipGraphV2 {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface UnusedDocumentAnalysis {
  name: string;
  reason: string;
  potential_missing_insights: string[];
}

export interface DocumentCoverageAnalytics {
  documents_uploaded: number;
  retrieved: number;
  used: number;
  unused: number;
  coverage_percentage: number;
  unused_details: UnusedDocumentAnalysis[];
}

export interface ContradictionConflict {
  id: string;
  conflicting_statements: { statement: string; source: string; authority_score: number }[];
  recommended_interpretation: string;
  impact_on_delivery_risk: 'High' | 'Medium' | 'Low' | 'None';
}

