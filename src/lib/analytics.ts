import {
  AudienceSegment,
  Campaign,
  DailyMetric,
  GrowthStrategy,
  PriorityLevel,
  RecommendationItem,
  TargetsAndAssumptions,
} from '../types/growth';

export function safeDiv(numerator: number, denominator: number, fallback = 0): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return fallback;
  }
  return numerator / denominator;
}

export function safePct(numerator: number, denominator: number): number {
  return safeDiv(numerator, denominator, 0) * 100;
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(val));
}

export function formatPct(val: number, decimals = 1): string {
  if (!Number.isFinite(val)) return '0.0%';
  return `${val.toFixed(decimals)}%`;
}

export interface CampaignComputedMetrics {
  ctr: number; // %
  visitRate: number; // visits / clicks %
  visitToRegRate: number; // %
  reachToRegRate: number; // %
  regToConfirmRate: number; // %
  confirmToAttendRate: number; // %
  regToAttendRate: number; // %
  cpr: number; // cost per registration INR
  cpa: number; // cost per attendee INR
  budgetUtilization: number; // %
  regsPer1000Spent: number;
  health: 'Healthy' | 'Watch' | 'At Risk' | 'Insufficient Data';
  healthReason: string;
}

export function computeCampaignMetrics(c: Campaign): CampaignComputedMetrics {
  const ctr = safePct(c.clicks, c.impressions);
  const visitRate = safePct(c.visits, c.clicks);
  const visitToRegRate = safePct(c.registrations, c.visits);
  const reachToRegRate = safePct(c.registrations, c.reach);
  const regToConfirmRate = safePct(c.confirmations, c.registrations);
  const confirmToAttendRate = safePct(c.attendees, c.confirmations);
  const regToAttendRate = safePct(c.attendees, c.registrations);
  const cpr = safeDiv(c.spend, c.registrations, 0);
  const cpa = safeDiv(c.spend, c.attendees, 0);
  const budgetUtilization = safePct(c.spend, c.budget);
  const regsPer1000Spent = safeDiv(c.registrations * 1000, c.spend, 0);

  let health: CampaignComputedMetrics['health'] = 'Healthy';
  let healthReason = 'Efficient CPA and solid funnel progression.';

  if (c.reach < 2000 || c.registrations < 15) {
    health = 'Insufficient Data';
    healthReason = 'Sample size too small (<2,000 reach or <15 registrations) for reliable judgment.';
  } else if (c.budget > 0 && budgetUtilization > 105) {
    health = 'At Risk';
    healthReason = `Budget overspent (${budgetUtilization.toFixed(0)}% of allocated budget).`;
  } else if (cpa > 220 || (c.registrations >= 50 && regToAttendRate < 55)) {
    health = 'At Risk';
    healthReason =
      cpa > 220
        ? `High CPA (${formatINR(cpa)}) with weak attendance conversion (${regToAttendRate.toFixed(1)}%).`
        : `Severe registration-to-attendance drop-off (${regToAttendRate.toFixed(1)}%).`;
  } else if (cpa > 140 || visitToRegRate < 10) {
    health = 'Watch';
    healthReason =
      visitToRegRate < 10
        ? `Low landing-page conversion (${visitToRegRate.toFixed(1)}%) despite traffic.`
        : `Moderate CPA (${formatINR(cpa)}) — monitor efficiency.`;
  }

  return {
    ctr,
    visitRate,
    visitToRegRate,
    reachToRegRate,
    regToConfirmRate,
    confirmToAttendRate,
    regToAttendRate,
    cpr,
    cpa,
    budgetUtilization,
    regsPer1000Spent,
    health,
    healthReason,
  };
}

export interface FunnelStage {
  key: 'reach' | 'visits' | 'registrations' | 'confirmations' | 'attendees';
  label: string;
  count: number;
  conversionFromPrevPct: number | null;
  dropOffCount: number;
  dropOffPct: number;
  cumulativeConversionPct: number;
}

export interface OverviewMetrics {
  totalReach: number;
  totalImpressions: number;
  totalClicks: number;
  totalVisits: number;
  totalRegistrations: number;
  totalConfirmations: number;
  totalAttendees: number;
  totalSpend: number;
  totalBudget: number;
  regTarget: number;
  attendanceTarget: number;
  regAchievementPct: number;
  attendanceAchievementPct: number;
  cpr: number;
  cpa: number;
  overallConversionPct: number; // reach to attendance
  visitToRegPct: number;
  regToConfirmPct: number;
  confirmToAttendPct: number;
  regToAttendPct: number;
  budgetUtilizationPct: number;
  funnel: FunnelStage[];
  targetStatus: 'Ahead of Target' | 'On Track' | 'At Risk' | 'Behind Target';
  forecast: {
    currentRegistrations: number;
    expectedFutureRegistrations: number;
    projectedTotalRegistrations: number;
    baseProjectedAttendance: number;
    stretchProjectedAttendance: number;
    confidence: 'High' | 'Medium' | 'Low';
    daysElapsed: number;
    daysRemaining: number;
    dailyRegRunRate: number;
    assumptions: string[];
  };
}

export function computeOverviewMetrics(
  campaigns: Campaign[],
  targets: TargetsAndAssumptions,
  dailySeries: DailyMetric[]
): OverviewMetrics {
  const activeOrCompleted = campaigns.filter((c) => c.status !== 'Draft');
  const totalReach = activeOrCompleted.reduce((s, c) => s + Math.max(0, c.reach), 0);
  const totalImpressions = activeOrCompleted.reduce((s, c) => s + Math.max(0, c.impressions), 0);
  const totalClicks = activeOrCompleted.reduce((s, c) => s + Math.max(0, c.clicks), 0);
  const totalVisits = activeOrCompleted.reduce((s, c) => s + Math.max(0, c.visits), 0);
  const totalRegistrations = activeOrCompleted.reduce((s, c) => s + Math.max(0, c.registrations), 0);
  const totalConfirmations = activeOrCompleted.reduce((s, c) => s + Math.max(0, c.confirmations), 0);
  const totalAttendees = activeOrCompleted.reduce((s, c) => s + Math.max(0, c.attendees), 0);
  const totalSpend = activeOrCompleted.reduce((s, c) => s + Math.max(0, c.spend), 0);
  const totalBudget = activeOrCompleted.reduce((s, c) => s + Math.max(0, c.budget), 0);

  const regTarget = targets.baseRegistrationTarget;
  const attendanceTarget = targets.baseAttendanceTarget;
  const regAchievementPct = safePct(totalRegistrations, regTarget);
  const attendanceAchievementPct = safePct(totalAttendees, attendanceTarget);

  const cpr = safeDiv(totalSpend, totalRegistrations, 0);
  const cpa = safeDiv(totalSpend, totalAttendees, 0);
  const overallConversionPct = safePct(totalAttendees, totalReach);
  const visitToRegPct = safePct(totalRegistrations, totalVisits);
  const regToConfirmPct = safePct(totalConfirmations, totalRegistrations);
  const confirmToAttendPct = safePct(totalAttendees, totalConfirmations);
  const regToAttendPct = safePct(totalAttendees, totalRegistrations);
  const budgetUtilizationPct = safePct(totalSpend, targets.totalApprovedBudget || totalBudget);

  const stagesRaw: Array<{ key: FunnelStage['key']; label: string; count: number }> = [
    { key: 'reach', label: 'Reach', count: totalReach },
    { key: 'visits', label: 'Landing Page Visits', count: totalVisits },
    { key: 'registrations', label: 'Registrations', count: totalRegistrations },
    { key: 'confirmations', label: 'Confirmations', count: totalConfirmations },
    { key: 'attendees', label: 'Actual Attendance', count: totalAttendees },
  ];

  const funnel: FunnelStage[] = stagesRaw.map((st, idx) => {
    const prevCount = idx === 0 ? st.count : stagesRaw[idx - 1].count;
    const conv = idx === 0 ? null : safePct(st.count, prevCount);
    const dropOffCount = idx === 0 ? 0 : Math.max(0, prevCount - st.count);
    const dropOffPct = idx === 0 ? 0 : Math.max(0, 100 - (conv ?? 100));
    const cumulativeConversionPct = safePct(st.count, totalReach);
    return {
      key: st.key,
      label: st.label,
      count: st.count,
      conversionFromPrevPct: conv,
      dropOffCount,
      dropOffPct,
      cumulativeConversionPct,
    };
  });

  // Forecasting logic (explainable run-rate + conversion projection)
  const startMs = new Date(targets.campaignStartDate).getTime();
  const endMs = new Date(targets.campaignEndDate).getTime();
  const snapMs = new Date(targets.currentSnapshotDate).getTime();
  const totalDays = Math.max(1, Math.round((endMs - startMs) / 86400000));
  const daysElapsed = Math.max(1, Math.min(totalDays, Math.round((snapMs - startMs) / 86400000)));
  const daysRemaining = Math.max(0, totalDays - daysElapsed);

  // Recent 14-day run rate if available
  const recent14 = dailySeries.slice(-14);
  const recentRegAvg =
    recent14.length > 0
      ? recent14.reduce((s, d) => s + d.registrations, 0) / recent14.length
      : totalRegistrations / daysElapsed;
  const overallRegAvg = totalRegistrations / daysElapsed;
  // Blend 60% recent velocity + 40% cumulative velocity
  const dailyRegRunRate = recentRegAvg * 0.6 + overallRegAvg * 0.4;

  // Remaining days factor (late-stage festival surge typically +15% if active campaigns exist)
  const activeCount = campaigns.filter((c) => c.status === 'Active').length;
  const velocityMultiplier = activeCount >= 4 ? 1.12 : activeCount >= 2 ? 1.0 : 0.75;
  const expectedFutureRegistrations = Math.round(dailyRegRunRate * daysRemaining * velocityMultiplier);
  const projectedTotalRegistrations = totalRegistrations + expectedFutureRegistrations;

  // Base attendance uses actual observed reg-to-attend rate blended with target assumptions
  const observedRegToAttend = regToAttendPct > 0 ? regToAttendPct / 100 : (targets.assumedRegToConfirmRate / 100) * (targets.assumedConfirmToAttendRate / 100);
  const baseProjectedAttendance = Math.min(
    targets.venueCapacity,
    Math.round(totalAttendees + expectedFutureRegistrations * observedRegToAttend)
  );
  // Stretch assumes optimizing bottom-funnel confirmation-to-attendance by +8pp
  const stretchRate = Math.min(0.92, observedRegToAttend + 0.08);
  const stretchProjectedAttendance = Math.min(
    targets.venueCapacity,
    Math.round(totalAttendees + expectedFutureRegistrations * stretchRate + (totalRegistrations - totalAttendees) * 0.12)
  );

  let targetStatus: OverviewMetrics['targetStatus'] = 'On Track';
  const expectedPacePct = (daysElapsed / totalDays) * 100;
  if (regAchievementPct >= expectedPacePct + 5 || baseProjectedAttendance >= attendanceTarget * 1.05) {
    targetStatus = 'Ahead of Target';
  } else if (regAchievementPct >= expectedPacePct - 8 && baseProjectedAttendance >= attendanceTarget * 0.95) {
    targetStatus = 'On Track';
  } else if (baseProjectedAttendance >= attendanceTarget * 0.82) {
    targetStatus = 'At Risk';
  } else {
    targetStatus = 'Behind Target';
  }

  const forecastConfidence: 'High' | 'Medium' | 'Low' =
    dailySeries.length >= 30 && totalRegistrations >= 500 ? 'High' : dailySeries.length >= 10 ? 'Medium' : 'Low';

  const assumptions = [
    `Blended daily registration velocity: ${dailyRegRunRate.toFixed(1)} regs/day (60% recent 14-day + 40% cumulative).`,
    `Active campaign momentum multiplier: ${velocityMultiplier.toFixed(2)}x (${activeCount} active campaigns).`,
    `Observed registration-to-attendance conversion: ${(observedRegToAttend * 100).toFixed(1)}% (Base) vs ${(stretchRate * 100).toFixed(1)}% (Stretch).`,
    `Hard venue capacity cap: ${formatNumber(targets.venueCapacity)} attendees.`,
  ];

  return {
    totalReach,
    totalImpressions,
    totalClicks,
    totalVisits,
    totalRegistrations,
    totalConfirmations,
    totalAttendees,
    totalSpend,
    totalBudget,
    regTarget,
    attendanceTarget,
    regAchievementPct,
    attendanceAchievementPct,
    cpr,
    cpa,
    overallConversionPct,
    visitToRegPct,
    regToConfirmPct,
    confirmToAttendPct,
    regToAttendPct,
    budgetUtilizationPct,
    funnel,
    targetStatus,
    forecast: {
      currentRegistrations: totalRegistrations,
      expectedFutureRegistrations,
      projectedTotalRegistrations,
      baseProjectedAttendance,
      stretchProjectedAttendance,
      confidence: forecastConfidence,
      daysElapsed,
      daysRemaining,
      dailyRegRunRate,
      assumptions,
    },
  };
}

export function computeStrategyScore(s: GrowthStrategy): number {
  // Weighted ICCE Framework: Impact (35%), Confidence (25%), Cost Efficiency (20%), Ease/Effort (20%)
  return Number(
    (s.impactScore * 0.35 + s.confidenceScore * 0.25 + s.costScore * 0.2 + s.effortScore * 0.2).toFixed(2)
  );
}

export interface AudienceInsights {
  bestPerforming: AudienceSegment | null;
  highestConversion: AudienceSegment | null;
  lowestCpa: AudienceSegment | null;
  largestUntapped: AudienceSegment | null;
}

export function computeAudienceInsights(segments: AudienceSegment[]): AudienceInsights {
  if (segments.length === 0) {
    return { bestPerforming: null, highestConversion: null, lowestCpa: null, largestUntapped: null };
  }
  const bestPerforming = [...segments].sort((a, b) => b.attendance - a.attendance)[0];
  const highestConversion = [...segments].sort(
    (a, b) => safePct(b.attendance, b.registrations) - safePct(a.attendance, a.registrations)
  )[0];
  const withSpend = segments.filter((s) => s.spend > 0 && s.attendance > 0);
  const lowestCpa =
    withSpend.length > 0
      ? [...withSpend].sort((a, b) => safeDiv(a.spend, a.attendance) - safeDiv(b.spend, b.attendance))[0]
      : null;
  const largestUntapped = [...segments].sort((a, b) => (b.size - b.reach) - (a.size - a.reach))[0];

  return { bestPerforming, highestConversion, lowestCpa, largestUntapped };
}

export function generateRecommendations(
  campaigns: Campaign[],
  overview: OverviewMetrics
): RecommendationItem[] {
  const recs: RecommendationItem[] = [];
  const active = campaigns.filter((c) => c.status === 'Active' || c.status === 'Completed');

  const withMetrics = active.map((c) => ({ c, m: computeCampaignMetrics(c) }));

  // Find worst high-spend CPA campaign and best low-CPA scalable campaign
  const highCpa = withMetrics
    .filter((x) => x.c.spend >= 15000 && x.m.cpa > 200 && x.c.status === 'Active')
    .sort((a, b) => b.m.cpa - a.m.cpa)[0];

  const bestLowCpa = withMetrics
    .filter((x) => x.c.registrations >= 100 && x.m.cpa > 0 && x.m.cpa < 120)
    .sort((a, b) => a.m.cpa - b.m.cpa)[0];

  if (highCpa && bestLowCpa && highCpa.c.id !== bestLowCpa.c.id) {
    const moveAmount = Math.min(15000, Math.round(highCpa.c.budget * 0.2));
    const estExtraAttendees = Math.round(moveAmount / bestLowCpa.m.cpa - moveAmount / highCpa.m.cpa);
    recs.push({
      id: `rec-realloc-${highCpa.c.id}-${bestLowCpa.c.id}`,
      title: `Reallocate ${formatINR(moveAmount)} from ${highCpa.c.name} to ${bestLowCpa.c.name}`,
      reason: `${highCpa.c.name} has a high CPA of ${formatINR(highCpa.m.cpa)} and ${highCpa.m.regToAttendRate.toFixed(1)}% reg-to-attendance, whereas ${bestLowCpa.c.name} acquires attendees at ${formatINR(bestLowCpa.m.cpa)}.`,
      supportingMetric: `CPA ${formatINR(highCpa.m.cpa)} vs ${formatINR(bestLowCpa.m.cpa)}`,
      expectedImpact: `+${Math.max(10, estExtraAttendees)} net incremental attendees for the same spend`,
      priority: 'Critical',
      actionLabel: 'Apply Budget Shift',
      confidence: 'High',
      proposal: {
        id: `prop-realloc-${highCpa.c.id}`,
        type: 'reallocate_budget',
        title: `Shift ${formatINR(moveAmount)} from ${highCpa.c.name} to ${bestLowCpa.c.name}`,
        description: `Reduces ${highCpa.c.name} budget by ${formatINR(moveAmount)} and increases ${bestLowCpa.c.name} budget by ${formatINR(moveAmount)}.`,
        calculationSummary: `${formatINR(moveAmount)} / ${formatINR(bestLowCpa.m.cpa)} CPA = ~${Math.round(moveAmount / bestLowCpa.m.cpa)} attendees vs ~${Math.round(moveAmount / highCpa.m.cpa)} attendees.`,
        status: 'pending',
        payload: {
          fromCampaignId: highCpa.c.id,
          toCampaignId: bestLowCpa.c.id,
          amount: moveAmount,
        },
      },
    });
  }

  // High reach, low conversion campaign -> pause or fix LP
  const lowLpConv = withMetrics.find(
    (x) => x.c.visits >= 1000 && x.m.visitToRegRate < 10 && x.c.status === 'Active'
  );
  if (lowLpConv) {
    recs.push({
      id: `rec-lp-${lowLpConv.c.id}`,
      title: `Audit Landing Page & Creative for ${lowLpConv.c.name}`,
      reason: `${lowLpConv.c.name} drove ${formatNumber(lowLpConv.c.visits)} visits but only ${lowLpConv.m.visitToRegRate.toFixed(1)}% converted to registrations.`,
      supportingMetric: `${lowLpConv.m.visitToRegRate.toFixed(1)}% Visit-to-Reg (Benchmark: 15%+)`,
      expectedImpact: `Lifting conversion to 14% adds +${Math.round(lowLpConv.c.visits * 0.14 - lowLpConv.c.registrations)} registrations`,
      priority: 'High',
      actionLabel: 'Create Optimization Task',
      confidence: 'High',
      proposal: {
        id: `prop-lp-${lowLpConv.c.id}`,
        type: 'create_tasks',
        title: `Create Landing Page & Creative Audit Task for ${lowLpConv.c.name}`,
        description: `Assigns a high-priority optimization task to ${lowLpConv.c.owner}.`,
        calculationSummary: `Current ${lowLpConv.c.registrations} regs on ${lowLpConv.c.visits} visits (${lowLpConv.m.visitToRegRate.toFixed(1)}%).`,
        status: 'pending',
        payload: {
          tasks: [
            {
              title: `Fix ${lowLpConv.c.name} landing page drop-off`,
              description: `Audit mobile form friction and creative-to-LP message match. Current Visit→Reg is ${lowLpConv.m.visitToRegRate.toFixed(1)}%.`,
              campaignId: lowLpConv.c.id,
              owner: lowLpConv.c.owner,
              priority: 'High',
              deadline: '2025-04-05',
            },
          ],
        },
      },
    });
  }

  // High registration but low attendance drop-off
  if (overview.regToAttendPct < 78) {
    recs.push({
      id: `rec-attend-dropoff`,
      title: `Launch Automated WhatsApp + QR Check-in Reminders`,
      reason: `Overall Registration-to-Attendance is ${overview.regToAttendPct.toFixed(1)}% (${formatNumber(overview.totalRegistrations - overview.totalAttendees)} registered users did not attend).`,
      supportingMetric: `${formatNumber(overview.totalConfirmations - overview.totalAttendees)} confirmed no-shows`,
      expectedImpact: `Recovering 15% of no-shows adds +${Math.round((overview.totalRegistrations - overview.totalAttendees) * 0.15)} attendees`,
      priority: 'High',
      actionLabel: 'Create Reminder Task',
      confidence: 'Medium',
      proposal: {
        id: 'prop-wa-reminders',
        type: 'create_tasks',
        title: 'Launch 48h & 6h WhatsApp QR Pass Reminders',
        description: 'Creates execution tasks for confirmation follow-up.',
        calculationSummary: `${formatNumber(overview.totalRegistrations - overview.totalAttendees)} un-attended registrations.`,
        status: 'pending',
        payload: {
          tasks: [
            {
              title: 'Send 48h WhatsApp QR Pass & Metro Route Guide',
              description: 'Target all confirmed registrants with personalized QR pass and Namma Metro shuttle details to lift show-up rate.',
              owner: 'Dev Malhotra',
              priority: 'Critical',
              deadline: '2025-04-10',
            },
          ],
        },
      },
    });
  }

  return recs;
}
