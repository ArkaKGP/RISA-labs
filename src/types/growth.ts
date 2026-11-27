export type DataProvenance = 'provided_dataset' | 'simulated' | 'manual' | 'imported';

export type CampaignStatus = 'Draft' | 'Planned' | 'Active' | 'Paused' | 'Completed';
export type PriorityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export interface Campaign {
  id: string;
  name: string;
  channel: string;
  objective: string;
  audienceSegment: string;
  description: string;
  startDate: string;
  endDate: string;
  owner: string;
  budget: number;
  spend: number;
  reach: number;
  impressions: number;
  clicks: number;
  visits: number;
  registrations: number;
  confirmations: number;
  attendees: number;
  status: CampaignStatus;
  priority: PriorityLevel;
  provenance: DataProvenance;
  isCoreDataset?: boolean;
  notes?: string;
}

export interface DailyMetric {
  date: string;
  impressions: number;
  clicks: number;
  reach: number;
  visits: number;
  regStarts: number;
  spend: number;
  registrations: number;
  confirmed: number;
  attended: number;
}

export interface AudienceSegment {
  id: string;
  name: string;
  category: string;
  size: number;
  reach: number;
  registrations: number;
  attendance: number;
  spend: number;
  engagementScore: number; // 0-100
  growthTrendPct: number;
  description: string;
  provenance: DataProvenance;
}

export interface StrategyTrackerRow {
  id: string;
  label: string;
  sublabel: string;
  metric1Label: string;
  metric1Value: string;
  metric2Label: string;
  metric2Value: string;
  metric3Label: string;
  metric3Value: string;
  status: 'Strong' | 'On Track' | 'Needs Attention';
}

export interface GrowthStrategy {
  id: string;
  rank: number;
  name: string;
  shortName: string;
  summary: string;
  whyItWorks: string;
  expectedIncrementalAttendees: number;
  estimatedCost: number;
  resourceRequirement: string;
  timeline: string;
  primaryKpi: string;
  risk: string;
  confidenceLevel: 'High' | 'Medium' | 'Low';
  scaleThreshold: string;
  stopThreshold: string;
  // Prioritization inputs (1-10)
  impactScore: number;
  confidenceScore: number;
  costScore: number; // 10 = very low cost, 1 = very expensive
  effortScore: number; // 10 = very low effort, 1 = very high effort
  linkedChannel: string;
  deprioritizedAlternative?: string;
  trackerTitle: string;
  trackerRows: StrategyTrackerRow[];
}

export type ExperimentStatus = 'Idea' | 'Planned' | 'Running' | 'Successful' | 'Failed' | 'Inconclusive';

export interface Experiment {
  id: string;
  name: string;
  hypothesis: string;
  strategyId: string;
  strategyName: string;
  targetAudience: string;
  primaryKpi: string;
  secondaryKpis: string[];
  budget: number;
  startDate: string;
  endDate: string;
  owner: string;
  status: ExperimentStatus;
  kpiTarget: string;
  currentResult: string;
  scaleThreshold: string;
  stopThreshold: string;
  learnings: string;
  recommendedAction: string;
  provenance: DataProvenance;
}

export type TaskStatus = 'Todo' | 'In Progress' | 'Blocked' | 'Completed';

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  campaignId?: string;
  strategyId?: string;
  owner: string;
  priority: PriorityLevel;
  deadline: string;
  status: TaskStatus;
  createdDate: string;
  provenance: DataProvenance;
}

export interface TargetsAndAssumptions {
  festivalName: string;
  city: string;
  cityRationale: string;
  campaignPeriodLabel: string;
  campaignStartDate: string;
  campaignEndDate: string;
  currentSnapshotDate: string;
  baseRegistrationTarget: number;
  stretchRegistrationTarget: number;
  baseAttendanceTarget: number;
  stretchAttendanceTarget: number;
  venueCapacity: number;
  totalApprovedBudget: number;
  assumedVisitToRegRate: number; // %
  assumedRegToConfirmRate: number; // %
  assumedConfirmToAttendRate: number; // %
  assumedAvgCpa: number; // INR
  dataMode: 'enriched' | 'original_dataset_only';
}

export interface AIActionProposal {
  id: string;
  type: 'reallocate_budget' | 'pause_campaign' | 'scale_campaign' | 'create_tasks' | 'create_experiment';
  title: string;
  description: string;
  calculationSummary: string;
  status: 'pending' | 'applied' | 'dismissed';
  payload: {
    fromCampaignId?: string;
    toCampaignId?: string;
    amount?: number;
    campaignId?: string;
    tasks?: Array<{
      title: string;
      description: string;
      campaignId?: string;
      strategyId?: string;
      owner: string;
      priority: PriorityLevel;
      deadline: string;
    }>;
  };
}

export interface AIStructuredResponse {
  answer: string;
  evidence: string[];
  diagnosis: string;
  recommendation: string;
  expectedImpact: string;
  confidence: 'High' | 'Medium' | 'Low';
  dataClassification: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  timestamp: string;
  content: string;
  structured?: AIStructuredResponse;
  proposals?: AIActionProposal[];
  contextCampaignId?: string;
  mode?: 'local_analytics' | 'llm_api';
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  category: 'campaign' | 'budget' | 'task' | 'experiment' | 'ai_action' | 'settings';
}

export interface RecommendationItem {
  id: string;
  title: string;
  reason: string;
  supportingMetric: string;
  expectedImpact: string;
  priority: PriorityLevel;
  actionLabel: string;
  confidence: 'High' | 'Medium' | 'Low';
  proposal: AIActionProposal;
}

export type NavSection =
  | 'overview'
  | 'campaigns'
  | 'audience'
  | 'experiments'
  | 'tasks'
  | 'ai'
  | 'settings';
