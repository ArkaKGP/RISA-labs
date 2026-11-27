import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivityLogEntry,
  AIActionProposal,
  AIMessage,
  AudienceSegment,
  Campaign,
  DailyMetric,
  Experiment,
  GrowthStrategy,
  NavSection,
  RecommendationItem,
  TargetsAndAssumptions,
  TaskItem,
} from '../types/growth';
import {
  CAMPUSFEST_DAILY,
  DEFAULT_TARGETS,
  INITIAL_ACTIVITY_LOG,
  INITIAL_AUDIENCE_SEGMENTS,
  INITIAL_CAMPAIGNS,
  INITIAL_EXPERIMENTS,
  INITIAL_STRATEGIES,
  INITIAL_TASKS,
  ORIGINAL_DATASET_CAMPAIGNS,
} from '../data/seedData';
import {
  computeAudienceInsights,
  computeOverviewMetrics,
  generateRecommendations,
  OverviewMetrics,
} from '../lib/analytics';

const STORAGE_KEY = 'risa_growthos_state_v1';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'info' | 'warning' | 'error';
}

interface PersistedState {
  campaigns: Campaign[];
  segments: AudienceSegment[];
  strategies: GrowthStrategy[];
  experiments: Experiment[];
  tasks: TaskItem[];
  targets: TargetsAndAssumptions;
  aiMessages: AIMessage[];
  activityLog: ActivityLogEntry[];
  dismissedRecIds: string[];
  geminiApiKey?: string;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.campaigns) && parsed.targets) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    campaigns: INITIAL_CAMPAIGNS,
    segments: INITIAL_AUDIENCE_SEGMENTS,
    strategies: INITIAL_STRATEGIES,
    experiments: INITIAL_EXPERIMENTS,
    tasks: INITIAL_TASKS,
    targets: DEFAULT_TARGETS,
    aiMessages: [],
    activityLog: INITIAL_ACTIVITY_LOG,
    dismissedRecIds: [],
    geminiApiKey: '',
  };
}

interface GrowthContextValue {
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  selectedCampaignId: string | null;
  setSelectedCampaignId: (id: string | null) => void;
  aiContextCampaignId: string | null;
  setAiContextCampaignId: (id: string | null) => void;
  dateRange: 'all' | '30d' | '14d' | '7d';
  setDateRange: (r: 'all' | '30d' | '14d' | '7d') => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;

  campaigns: Campaign[];
  segments: AudienceSegment[];
  strategies: GrowthStrategy[];
  experiments: Experiment[];
  tasks: TaskItem[];
  targets: TargetsAndAssumptions;
  dailySeries: DailyMetric[];
  filteredDailySeries: DailyMetric[];
  overview: OverviewMetrics;
  audienceInsights: ReturnType<typeof computeAudienceInsights>;
  recommendations: RecommendationItem[];
  aiMessages: AIMessage[];
  activityLog: ActivityLogEntry[];
  toasts: ToastMessage[];
  geminiApiKey: string;
  setGeminiApiKey: (key: string) => void;

  addToast: (t: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  logActivity: (actor: string, action: string, details: string, category: ActivityLogEntry['category']) => void;

  // Campaign CRUD
  addCampaign: (c: Omit<Campaign, 'id'>) => Campaign;
  updateCampaign: (id: string, patch: Partial<Campaign>) => void;
  deleteCampaign: (id: string) => void;
  duplicateCampaign: (id: string) => void;

  // Audience
  updateSegment: (id: string, patch: Partial<AudienceSegment>) => void;

  // Strategies
  updateStrategy: (id: string, patch: Partial<GrowthStrategy>) => void;

  // Experiments
  addExperiment: (e: Omit<Experiment, 'id'>) => void;
  updateExperiment: (id: string, patch: Partial<Experiment>) => void;
  deleteExperiment: (id: string) => void;

  // Tasks
  addTask: (t: Omit<TaskItem, 'id' | 'createdDate'>) => void;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  deleteTask: (id: string) => void;

  // Targets & Data
  updateTargets: (patch: Partial<TargetsAndAssumptions>) => void;
  resetDemoData: () => void;
  loadOriginalDatasetOnly: () => void;
  importCampaigns: (rows: Campaign[]) => void;

  // AI & Recommendations
  appendAiMessage: (msg: AIMessage) => void;
  clearAiMessages: () => void;
  applyAIProposal: (proposal: AIActionProposal, messageId?: string) => void;
  dismissAIProposal: (proposalId: string, messageId?: string) => void;
  dismissRecommendation: (recId: string) => void;
}

const GrowthContext = createContext<GrowthContextValue | null>(null);

export const GrowthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [aiContextCampaignId, setAiContextCampaignId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<'all' | '30d' | '14d' | '7d'>('all');
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const addToast = (t: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const logActivity = (
    actor: string,
    action: string,
    details: string,
    category: ActivityLogEntry['category']
  ) => {
    const now = new Date().toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    const entry: ActivityLogEntry = {
      id: `ACT-${Date.now().toString().slice(-5)}`,
      timestamp: `${now} IST`,
      actor,
      action,
      details,
      category,
    };
    setState((prev) => ({
      ...prev,
      activityLog: [entry, ...prev.activityLog].slice(0, 60),
    }));
  };

  const dailySeries = CAMPUSFEST_DAILY;

  const filteredDailySeries = useMemo(() => {
    if (dateRange === 'all') return dailySeries;
    const days = dateRange === '7d' ? 7 : dateRange === '14d' ? 14 : 30;
    return dailySeries.slice(-days);
  }, [dailySeries, dateRange]);

  const overview = useMemo(
    () => computeOverviewMetrics(state.campaigns, state.targets, dailySeries),
    [state.campaigns, state.targets, dailySeries]
  );

  const audienceInsights = useMemo(
    () => computeAudienceInsights(state.segments),
    [state.segments]
  );

  const recommendations = useMemo(
    () =>
      generateRecommendations(state.campaigns, overview).filter(
        (r) => !state.dismissedRecIds.includes(r.id)
      ),
    [state.campaigns, overview, state.dismissedRecIds]
  );

  const addCampaign = (c: Omit<Campaign, 'id'>): Campaign => {
    const nextNum = state.campaigns.length + 1;
    const id = `C${String(nextNum).padStart(2, '0')}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const newCamp: Campaign = { ...c, id };
    setState((prev) => ({ ...prev, campaigns: [newCamp, ...prev.campaigns] }));
    logActivity('Growth Team', `Created campaign ${newCamp.name}`, `Channel: ${newCamp.channel}, Budget: ₹${newCamp.budget}`, 'campaign');
    addToast({ title: 'Campaign created', description: newCamp.name, variant: 'success' });
    return newCamp;
  };

  const updateCampaign = (id: string, patch: Partial<Campaign>) => {
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    const target = state.campaigns.find((c) => c.id === id);
    if (target) {
      logActivity('Growth Team', `Updated campaign ${target.name}`, Object.keys(patch).join(', '), 'campaign');
    }
  };

  const deleteCampaign = (id: string) => {
    const target = state.campaigns.find((c) => c.id === id);
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.filter((c) => c.id !== id),
    }));
    if (selectedCampaignId === id) setSelectedCampaignId(null);
    if (target) {
      logActivity('Growth Team', `Deleted campaign ${target.name}`, `ID: ${id}`, 'campaign');
      addToast({ title: 'Campaign deleted', description: target.name, variant: 'info' });
    }
  };

  const duplicateCampaign = (id: string) => {
    const orig = state.campaigns.find((c) => c.id === id);
    if (!orig) return;
    addCampaign({
      ...orig,
      name: `${orig.name} (Copy)`,
      status: 'Draft',
      provenance: 'manual',
      isCoreDataset: false,
    });
  };

  const updateSegment = (id: string, patch: Partial<AudienceSegment>) => {
    setState((prev) => ({
      ...prev,
      segments: prev.segments.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    logActivity('Growth Team', `Updated audience segment ${id}`, Object.keys(patch).join(', '), 'settings');
  };

  const updateStrategy = (id: string, patch: Partial<GrowthStrategy>) => {
    setState((prev) => ({
      ...prev,
      strategies: prev.strategies.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const addExperiment = (e: Omit<Experiment, 'id'>) => {
    const id = `EXP-${String(state.experiments.length + 1).padStart(2, '0')}`;
    const newExp: Experiment = { ...e, id };
    setState((prev) => ({ ...prev, experiments: [newExp, ...prev.experiments] }));
    logActivity('Growth Team', `Created experiment ${newExp.name}`, `Strategy: ${newExp.strategyName}`, 'experiment');
    addToast({ title: 'Experiment added', description: newExp.name, variant: 'success' });
  };

  const updateExperiment = (id: string, patch: Partial<Experiment>) => {
    setState((prev) => ({
      ...prev,
      experiments: prev.experiments.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
    const target = state.experiments.find((e) => e.id === id);
    if (target) {
      logActivity('Growth Team', `Updated experiment ${target.name}`, `Status: ${patch.status ?? target.status}`, 'experiment');
    }
  };

  const deleteExperiment = (id: string) => {
    setState((prev) => ({
      ...prev,
      experiments: prev.experiments.filter((e) => e.id !== id),
    }));
    addToast({ title: 'Experiment deleted', variant: 'info' });
  };

  const addTask = (t: Omit<TaskItem, 'id' | 'createdDate'>) => {
    const id = `TSK-${String(state.tasks.length + 1).padStart(2, '0')}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`;
    const createdDate = new Date().toISOString().slice(0, 10);
    const newTask: TaskItem = { ...t, id, createdDate };
    setState((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    logActivity('Growth Team', `Created task: ${newTask.title}`, `Owner: ${newTask.owner}, Priority: ${newTask.priority}`, 'task');
    addToast({ title: 'Task created', description: newTask.title, variant: 'success' });
  };

  const updateTask = (id: string, patch: Partial<TaskItem>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
    const target = state.tasks.find((t) => t.id === id);
    if (target && patch.status) {
      logActivity('Growth Team', `Task "${target.title}" → ${patch.status}`, `Owner: ${target.owner}`, 'task');
    }
  };

  const deleteTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    addToast({ title: 'Task deleted', variant: 'info' });
  };

  const updateTargets = (patch: Partial<TargetsAndAssumptions>) => {
    setState((prev) => ({
      ...prev,
      targets: { ...prev.targets, ...patch },
    }));
    logActivity('Growth Team', 'Updated targets & model assumptions', Object.keys(patch).join(', '), 'settings');
    addToast({ title: 'Targets & assumptions updated', variant: 'success' });
  };

  const resetDemoData = () => {
    setState({
      campaigns: INITIAL_CAMPAIGNS,
      segments: INITIAL_AUDIENCE_SEGMENTS,
      strategies: INITIAL_STRATEGIES,
      experiments: INITIAL_EXPERIMENTS,
      tasks: INITIAL_TASKS,
      targets: DEFAULT_TARGETS,
      aiMessages: [],
      activityLog: INITIAL_ACTIVITY_LOG,
      dismissedRecIds: [],
      geminiApiKey: state.geminiApiKey,
    });
    setSelectedCampaignId(null);
    addToast({
      title: 'Demo dataset reset',
      description: 'Restored 7 CampusFest 2025 dataset campaigns + 5 simulated Bengaluru campaigns.',
      variant: 'info',
    });
  };

  const loadOriginalDatasetOnly = () => {
    setState((prev) => ({
      ...prev,
      campaigns: ORIGINAL_DATASET_CAMPAIGNS,
      targets: {
        ...DEFAULT_TARGETS,
        baseRegistrationTarget: 3200,
        baseAttendanceTarget: 2200,
        totalApprovedBudget: 300000,
        dataMode: 'original_dataset_only',
      },
    }));
    logActivity(
      'Growth Team',
      'Switched to Original CampusFest 2025 Dataset Only',
      'Loaded exact 7 campaigns (2,840 regs, 2,540 confirmed, 1,945 campaign-attributed check-ins) from Attendee Dataset.xlsx.',
      'settings'
    );
    addToast({
      title: 'Loaded Original Dataset Only',
      description: 'Showing exact 7 campaigns from Attendee Dataset.xlsx.',
      variant: 'info',
    });
  };

  const importCampaigns = (rows: Campaign[]) => {
    setState((prev) => ({
      ...prev,
      campaigns: [...rows, ...prev.campaigns],
    }));
    logActivity('Growth Team', `Imported ${rows.length} campaigns via CSV`, 'Marked provenance as imported', 'settings');
    addToast({ title: `Imported ${rows.length} campaigns`, variant: 'success' });
  };

  const appendAiMessage = (msg: AIMessage) => {
    setState((prev) => ({
      ...prev,
      aiMessages: [...prev.aiMessages, msg],
    }));
  };

  const clearAiMessages = () => {
    setState((prev) => ({ ...prev, aiMessages: [] }));
  };

  const applyAIProposal = (proposal: AIActionProposal, messageId?: string) => {
    if (proposal.status === 'applied') return;

    setState((prev) => {
      let nextCampaigns = [...prev.campaigns];
      let nextTasks = [...prev.tasks];
      let logTitle = proposal.title;
      let logDetails = proposal.description;

      if (proposal.type === 'reallocate_budget' && proposal.payload.fromCampaignId && proposal.payload.toCampaignId && proposal.payload.amount) {
        const amt = proposal.payload.amount;
        nextCampaigns = nextCampaigns.map((c) => {
          if (c.id === proposal.payload.fromCampaignId) {
            return { ...c, budget: Math.max(0, c.budget - amt) };
          }
          if (c.id === proposal.payload.toCampaignId) {
            return { ...c, budget: c.budget + amt };
          }
          return c;
        });
      } else if (proposal.type === 'pause_campaign' && proposal.payload.campaignId) {
        nextCampaigns = nextCampaigns.map((c) =>
          c.id === proposal.payload.campaignId ? { ...c, status: 'Paused' } : c
        );
      } else if (proposal.type === 'scale_campaign' && proposal.payload.campaignId && proposal.payload.amount) {
        const amt = proposal.payload.amount;
        nextCampaigns = nextCampaigns.map((c) =>
          c.id === proposal.payload.campaignId ? { ...c, budget: c.budget + amt } : c
        );
      } else if (proposal.type === 'create_tasks' && proposal.payload.tasks) {
        const createdDate = new Date().toISOString().slice(0, 10);
        const added: TaskItem[] = proposal.payload.tasks.map((t, idx) => ({
          id: `TSK-AI-${Date.now().toString().slice(-4)}-${idx + 1}`,
          title: t.title,
          description: t.description,
          campaignId: t.campaignId,
          strategyId: t.strategyId,
          owner: t.owner,
          priority: t.priority,
          deadline: t.deadline,
          status: 'Todo',
          createdDate,
          provenance: 'manual',
        }));
        nextTasks = [...added, ...nextTasks];
      }

      const nextAiMessages = messageId
        ? prev.aiMessages.map((m) =>
            m.id === messageId
              ? {
                  ...m,
                  proposals: m.proposals?.map((p) =>
                    p.id === proposal.id ? { ...p, status: 'applied' as const } : p
                  ),
                }
              : m
          )
        : prev.aiMessages;

      const entry: ActivityLogEntry = {
        id: `ACT-${Date.now().toString().slice(-5)}`,
        timestamp: `${new Date().toLocaleString('en-IN')} IST`,
        actor: 'AI Growth Analyst (Approved)',
        action: logTitle,
        details: logDetails,
        category: 'ai_action',
      };

      return {
        ...prev,
        campaigns: nextCampaigns,
        tasks: nextTasks,
        aiMessages: nextAiMessages,
        activityLog: [entry, ...prev.activityLog].slice(0, 60),
      };
    });

    addToast({
      title: 'Action applied & persisted',
      description: proposal.title,
      variant: 'success',
    });
  };

  const dismissAIProposal = (proposalId: string, messageId?: string) => {
    if (!messageId) return;
    setState((prev) => ({
      ...prev,
      aiMessages: prev.aiMessages.map((m) =>
        m.id === messageId
          ? {
              ...m,
              proposals: m.proposals?.map((p) =>
                p.id === proposalId ? { ...p, status: 'dismissed' as const } : p
              ),
            }
          : m
      ),
    }));
  };

  const dismissRecommendation = (recId: string) => {
    setState((prev) => ({
      ...prev,
      dismissedRecIds: [...prev.dismissedRecIds, recId],
    }));
  };

  const setGeminiApiKey = (key: string) => {
    setState((prev) => ({ ...prev, geminiApiKey: key }));
  };

  return (
    <GrowthContext.Provider
      value={{
        activeNav,
        setActiveNav,
        selectedCampaignId,
        setSelectedCampaignId,
        aiContextCampaignId,
        setAiContextCampaignId,
        dateRange,
        setDateRange,
        globalSearch,
        setGlobalSearch,
        campaigns: state.campaigns,
        segments: state.segments,
        strategies: state.strategies,
        experiments: state.experiments,
        tasks: state.tasks,
        targets: state.targets,
        dailySeries,
        filteredDailySeries,
        overview,
        audienceInsights,
        recommendations,
        aiMessages: state.aiMessages,
        activityLog: state.activityLog,
        toasts,
        geminiApiKey: state.geminiApiKey || '',
        setGeminiApiKey,
        addToast,
        dismissToast,
        logActivity,
        addCampaign,
        updateCampaign,
        deleteCampaign,
        duplicateCampaign,
        updateSegment,
        updateStrategy,
        addExperiment,
        updateExperiment,
        deleteExperiment,
        addTask,
        updateTask,
        deleteTask,
        updateTargets,
        resetDemoData,
        loadOriginalDatasetOnly,
        importCampaigns,
        appendAiMessage,
        clearAiMessages,
        applyAIProposal,
        dismissAIProposal,
        dismissRecommendation,
      }}
    >
      {children}
    </GrowthContext.Provider>
  );
};

export function useGrowth() {
  const ctx = useContext(GrowthContext);
  if (!ctx) throw new Error('useGrowth must be used within GrowthProvider');
  return ctx;
}
