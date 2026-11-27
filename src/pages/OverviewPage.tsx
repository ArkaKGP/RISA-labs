import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Filter,
  Info,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGrowth } from '../context/GrowthContext';
import { computeCampaignMetrics, formatINR, formatNumber, formatPct, FunnelStage } from '../lib/analytics';
import { HealthBadge, PriorityBadge, ProvenanceBadge } from '../components/ui';

const Sparkline: React.FC<{ data: number[]; color?: string }> = ({ data, color = '#E62B1E' }) => {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 64;
  const h = 22;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={w} height={h} className="overflow-visible shrink-0">
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
};

export const OverviewPage: React.FC = () => {
  const {
    campaigns,
    overview,
    targets,
    filteredDailySeries,
    recommendations,
    applyAIProposal,
    dismissRecommendation,
    setActiveNav,
    setSelectedCampaignId,
    setAiContextCampaignId,
    globalSearch,
  } = useGrowth();

  const [selectedStage, setSelectedStage] = useState<FunnelStage['key']>('registrations');
  const [chartTab, setChartTab] = useState<'daily' | 'cumulative' | 'spend'>('daily');
  const [sortBy, setSortBy] = useState<'attendees' | 'registrations' | 'spend' | 'cpa' | 'regToAttendRate'>('attendees');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const sparkReg = useMemo(() => filteredDailySeries.slice(-14).map((d) => d.registrations), [filteredDailySeries]);
  const sparkSpend = useMemo(() => filteredDailySeries.slice(-14).map((d) => d.spend), [filteredDailySeries]);
  const sparkVisits = useMemo(() => filteredDailySeries.slice(-14).map((d) => d.visits), [filteredDailySeries]);

  const cumulativeSeries = useMemo(() => {
    let cumRegs = 0;
    const totalDays = Math.max(1, filteredDailySeries.length);
    return filteredDailySeries.map((d, i) => {
      cumRegs += d.registrations;
      const targetPace = Math.round(((i + 1) / totalDays) * targets.baseRegistrationTarget);
      return {
        ...d,
        cumRegs,
        targetPace,
        convRate: d.visits > 0 ? Number(((d.registrations / d.visits) * 100).toFixed(1)) : 0,
      };
    });
  }, [filteredDailySeries, targets.baseRegistrationTarget]);

  const statusBadgeStyle: Record<typeof overview.targetStatus, string> = {
    'Ahead of Target': 'bg-emerald-50 text-emerald-800 border-emerald-200',
    'On Track': 'bg-neutral-900 text-white border-neutral-900',
    'At Risk': 'bg-amber-50 text-amber-800 border-amber-200',
    'Behind Target': 'bg-red-50 text-[#E62B1E] border-red-200',
  };

  const rankedCampaigns = useMemo(() => {
    const q = globalSearch.toLowerCase().trim();
    return campaigns
      .filter((c) => (statusFilter === 'ALL' ? true : c.status === statusFilter))
      .filter((c) =>
        q
          ? c.name.toLowerCase().includes(q) ||
            c.channel.toLowerCase().includes(q) ||
            c.owner.toLowerCase().includes(q)
          : true
      )
      .map((c) => ({ c, m: computeCampaignMetrics(c) }))
      .sort((a, b) => {
        const valA = sortBy === 'cpa' || sortBy === 'regToAttendRate' ? a.m[sortBy] : a.c[sortBy];
        const valB = sortBy === 'cpa' || sortBy === 'regToAttendRate' ? b.m[sortBy] : b.c[sortBy];
        return sortDir === 'desc' ? valB - valA : valA - valB;
      });
  }, [campaigns, statusFilter, globalSearch, sortBy, sortDir]);

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  const activeStageObj = overview.funnel.find((f) => f.key === selectedStage) || overview.funnel[2];

  const stageBreakdownCampaigns = useMemo(() => {
    return [...campaigns]
      .filter((c) => c.status !== 'Draft')
      .sort((a, b) => b[selectedStage] - a[selectedStage])
      .slice(0, 5);
  }, [campaigns, selectedStage]);

  return (
    <div className="space-y-5">
      {/* Editorial Black & Red Strategic Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#0A0A0A] text-white border border-neutral-800 rounded-lg p-4">
        <div className="space-y-1 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#E62B1E]">
              Challenge A • Attendee Growth
            </span>
            <span className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${statusBadgeStyle[overview.targetStatus]}`}>
              {overview.targetStatus}
            </span>
            <span className="text-[11px] text-neutral-400">
              {overview.forecast.daysElapsed}d elapsed • {overview.forecast.daysRemaining}d remaining
            </span>
          </div>
          <p className="text-xs text-neutral-300 leading-relaxed">
            <strong className="text-white">{targets.city} Strategy:</strong> {targets.cityRationale}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setAiContextCampaignId(null);
              setActiveNav('ai');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#E62B1E] text-white text-xs font-semibold hover:bg-[#c81e12] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Ask AI Growth Analyst
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-white border border-neutral-200 rounded-lg p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Total Registrations</span>
            <span className="text-[11px] font-semibold text-[#E62B1E] bg-red-50 px-1.5 py-0.5 rounded">
              {formatPct(overview.regAchievementPct)} of base
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-bold text-neutral-950 tabular-nums">
                {formatNumber(overview.totalRegistrations)}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                Target: {formatNumber(targets.baseRegistrationTarget)} (Stretch: {formatNumber(targets.stretchRegistrationTarget)})
              </div>
            </div>
            <Sparkline data={sparkReg} color="#E62B1E" />
          </div>
          <div className="mt-3 w-full bg-neutral-100 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-[#E62B1E] h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, overview.regAchievementPct)}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-lg p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Actual Attendees (Checked-in)</span>
            <span className="text-[11px] font-semibold text-neutral-900 bg-neutral-100 px-1.5 py-0.5 rounded">
              {formatPct(overview.attendanceAchievementPct)} of base
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-bold text-neutral-950 tabular-nums">
                {formatNumber(overview.totalAttendees)}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                Target: {formatNumber(targets.baseAttendanceTarget)} • Cap: {formatNumber(targets.venueCapacity)}
              </div>
            </div>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-neutral-900">
              <ArrowUpRight className="w-3.5 h-3.5 text-[#E62B1E]" />
              {formatPct(overview.regToAttendPct)} show-up
            </span>
          </div>
          <div className="mt-3 w-full bg-neutral-100 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-[#0A0A0A] h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, overview.attendanceAchievementPct)}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-lg p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Marketing Spend & CPA</span>
            <span className="text-[11px] font-medium text-neutral-700 bg-neutral-100 px-1.5 py-0.5 rounded">
              {formatPct(overview.budgetUtilizationPct)} budget used
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-bold text-neutral-950 tabular-nums">
                {formatINR(overview.totalSpend)}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                CPR: <strong className="text-neutral-900">{formatINR(overview.cpr)}</strong> • CPA:{' '}
                <strong className="text-neutral-900">{formatINR(overview.cpa)}</strong>
              </div>
            </div>
            <Sparkline data={sparkSpend} color="#0A0A0A" />
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-neutral-500">
            <span>Approved: {formatINR(targets.totalApprovedBudget)}</span>
            <span className={overview.cpa <= targets.assumedAvgCpa ? 'text-emerald-700 font-semibold' : 'text-[#E62B1E] font-semibold'}>
              Assumed CPA: {formatINR(targets.assumedAvgCpa)}
            </span>
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-lg p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Forecasted Final Attendance</span>
            <span className="text-[11px] font-semibold text-white bg-[#0A0A0A] px-1.5 py-0.5 rounded">
              {overview.forecast.confidence} conf.
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-bold text-neutral-950 tabular-nums">
                {formatNumber(overview.forecast.baseProjectedAttendance)}
              </div>
              <div className="text-[11px] text-neutral-500 mt-0.5">
                Stretch: <strong className="text-neutral-900">{formatNumber(overview.forecast.stretchProjectedAttendance)}</strong> •{' '}
                {overview.forecast.dailyRegRunRate.toFixed(1)} regs/day
              </div>
            </div>
            <Sparkline data={sparkVisits} color="#525252" />
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-neutral-500">
            <span>Visit→Reg: {formatPct(overview.visitToRegPct)}</span>
            <span>Overall Conv: {formatPct(overview.overallConversionPct, 2)}</span>
          </div>
        </div>
      </div>

      {/* Funnel + Growth Over Time */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 bg-white border border-neutral-200 rounded-lg p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-neutral-950">Attendee Acquisition Funnel</h2>
              <p className="text-[11px] text-neutral-500">Click any stage to inspect campaign contributions</p>
            </div>
            <span className="text-[11px] font-mono text-neutral-600">
              Reg→Attend: {formatPct(overview.regToAttendPct)}
            </span>
          </div>

          <div className="space-y-2">
            {overview.funnel.map((stage, idx) => {
              const isSelected = stage.key === selectedStage;
              const widthPct = Math.max(12, Math.min(100, (stage.count / Math.max(1, overview.totalReach)) * 100));
              return (
                <button
                  key={stage.key}
                  onClick={() => setSelectedStage(stage.key)}
                  className={`w-full text-left p-2.5 rounded border transition-all ${
                    isSelected
                      ? 'border-[#E62B1E] bg-red-50/40 ring-1 ring-[#E62B1E]/20'
                      : 'border-neutral-200 hover:border-neutral-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-5 h-5 rounded font-mono text-[11px] font-bold flex items-center justify-center ${
                          isSelected ? 'bg-[#E62B1E] text-white' : 'bg-neutral-100 text-neutral-700'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-neutral-900">{stage.label}</span>
                    </div>
                    <div className="flex items-center gap-3 tabular-nums">
                      {stage.conversionFromPrevPct !== null && (
                        <span className="text-[11px] text-neutral-500">
                          {formatPct(stage.conversionFromPrevPct)} conv
                          <span className="text-[#E62B1E] font-medium ml-1.5">(-{formatPct(stage.dropOffPct)})</span>
                        </span>
                      )}
                      <span className="font-bold text-neutral-950">{formatNumber(stage.count)}</span>
                    </div>
                  </div>
                  <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isSelected ? 'bg-[#E62B1E]' : 'bg-[#0A0A0A]'}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-neutral-100">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold text-neutral-900">Top Campaigns for "{activeStageObj.label}"</span>
              {activeStageObj.dropOffCount > 0 && (
                <span className="text-[11px] text-[#E62B1E] font-medium flex items-center gap-1">
                  <ArrowDownRight className="w-3 h-3" />
                  {formatNumber(activeStageObj.dropOffCount)} dropped off
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              {stageBreakdownCampaigns.map((c) => (
                <div
                  key={c.id}
                  onClick={() => {
                    setSelectedCampaignId(c.id);
                    setActiveNav('campaigns');
                  }}
                  className="flex items-center justify-between text-xs py-1 px-2 rounded hover:bg-neutral-50 cursor-pointer"
                >
                  <span className="text-neutral-700 truncate">{c.name}</span>
                  <span className="font-mono font-semibold text-neutral-950 tabular-nums">
                    {formatNumber(c[selectedStage])}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Growth Over Time Charts */}
        <div className="xl:col-span-7 bg-white border border-neutral-200 rounded-lg p-4 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-neutral-950">Growth Over Time (CampusFest Daily)</h2>
              <p className="text-[11px] text-neutral-500">
                {filteredDailySeries[0]?.date} to {filteredDailySeries[filteredDailySeries.length - 1]?.date} ({filteredDailySeries.length} days)
              </p>
            </div>
            <div className="inline-flex rounded bg-neutral-100 p-0.5 border border-neutral-200 text-xs">
              {[
                { id: 'daily', label: 'Daily Regs & Attendance' },
                { id: 'cumulative', label: 'Cumulative vs Target' },
                { id: 'spend', label: 'Spend & Conv %' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setChartTab(t.id as typeof chartTab)}
                  className={`px-2.5 py-1 rounded font-medium transition-colors ${
                    chartTab === t.id ? 'bg-[#0A0A0A] text-white' : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartTab === 'daily' ? (
                <BarChart data={filteredDailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#525252' }} tickFormatter={(v) => String(v).slice(5)} />
                  <YAxis tick={{ fontSize: 10, fill: '#525252' }} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#e5e5e5' }} />
                  <Bar dataKey="registrations" name="Registrations" fill="#0A0A0A" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="attended" name="Actual Check-ins" fill="#E62B1E" radius={[2, 2, 0, 0]} />
                </BarChart>
              ) : chartTab === 'cumulative' ? (
                <AreaChart data={cumulativeSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#525252' }} tickFormatter={(v) => String(v).slice(5)} />
                  <YAxis tick={{ fontSize: 10, fill: '#525252' }} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#e5e5e5' }} />
                  <Area
                    type="monotone"
                    dataKey="cumRegs"
                    name="Cumulative Regs"
                    stroke="#E62B1E"
                    fill="#fee2e2"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="targetPace"
                    name="Target Pace"
                    stroke="#0A0A0A"
                    strokeDasharray="4 4"
                    dot={false}
                    strokeWidth={1.75}
                  />
                </AreaChart>
              ) : (
                <ComposedChart data={cumulativeSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#525252' }} tickFormatter={(v) => String(v).slice(5)} />
                  <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#525252' }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: '#525252' }} unit="%" />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#e5e5e5' }} />
                  <Bar yAxisId="left" dataKey="spend" name="Daily Spend (₹)" fill="#0A0A0A" radius={[2, 2, 0, 0]} />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="convRate"
                    name="Visit→Reg %"
                    stroke="#E62B1E"
                    strokeWidth={2}
                    dot={false}
                  />
                </ComposedChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Forecast & Recommendations */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 bg-white border border-neutral-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#E62B1E]" />
              <h2 className="text-sm font-bold text-neutral-950">Explainable Attendance Forecast</h2>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-neutral-900 text-white">
              Estimate
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded bg-neutral-50 border border-neutral-200">
              <div className="text-neutral-500 text-[11px]">Expected Future Regs</div>
              <div className="text-base font-bold text-neutral-950 tabular-nums mt-0.5">
                +{formatNumber(overview.forecast.expectedFutureRegistrations)}
              </div>
            </div>
            <div className="p-2.5 rounded bg-neutral-50 border border-neutral-200">
              <div className="text-neutral-500 text-[11px]">Projected Total Regs</div>
              <div className="text-base font-bold text-neutral-950 tabular-nums mt-0.5">
                {formatNumber(overview.forecast.projectedTotalRegistrations)}
              </div>
            </div>
            <div className="p-2.5 rounded bg-[#0A0A0A] text-white border border-neutral-900">
              <div className="text-neutral-400 text-[11px]">Base Attendance Forecast</div>
              <div className="text-base font-bold text-white tabular-nums mt-0.5">
                {formatNumber(overview.forecast.baseProjectedAttendance)}
              </div>
            </div>
            <div className="p-2.5 rounded bg-red-50/70 border border-red-200">
              <div className="text-[#E62B1E] text-[11px] font-medium">Stretch Forecast</div>
              <div className="text-base font-bold text-neutral-950 tabular-nums mt-0.5">
                {formatNumber(overview.forecast.stretchProjectedAttendance)}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-neutral-100">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-neutral-800 mb-1.5">
              <Info className="w-3.5 h-3.5 text-[#E62B1E]" />
              Model Assumptions (Editable in Data & Settings)
            </div>
            <ul className="space-y-1 text-[11px] text-neutral-600">
              {overview.forecast.assumptions.map((a, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-[#E62B1E] font-bold mt-0.5">•</span>
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="xl:col-span-7 bg-white border border-neutral-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#E62B1E]" />
              <h2 className="text-sm font-bold text-neutral-950">Automated Recommendation Engine</h2>
            </div>
            <span className="text-[11px] text-neutral-500">{recommendations.length} active insights</span>
          </div>

          {recommendations.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500 bg-neutral-50 rounded border border-dashed border-neutral-200">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
              All active recommendations have been addressed or dismissed.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recommendations.map((rec) => (
                <div key={rec.id} className="p-3 rounded border border-neutral-200 bg-neutral-50/50 hover:bg-white transition-colors">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <PriorityBadge priority={rec.priority} />
                        <span className="text-xs font-bold text-neutral-950">{rec.title}</span>
                      </div>
                      <p className="text-xs text-neutral-600">{rec.reason}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-500 pt-0.5">
                        <span>
                          Metric: <strong className="text-neutral-800">{rec.supportingMetric}</strong>
                        </span>
                        <span>•</span>
                        <span className="text-emerald-700 font-semibold">{rec.expectedImpact}</span>
                        <span>•</span>
                        <span>Confidence: {rec.confidence}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => applyAIProposal(rec.proposal)}
                        className="px-2.5 py-1.5 rounded bg-[#E62B1E] text-white text-xs font-semibold hover:bg-[#c81e12] transition-colors"
                      >
                        {rec.actionLabel}
                      </button>
                      <button
                        onClick={() => dismissRecommendation(rec.id)}
                        className="px-2 py-1.5 rounded border border-neutral-200 text-neutral-600 text-xs hover:bg-neutral-100"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Campaign Performance Ranked Table */}
      <div className="bg-white border border-neutral-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-neutral-950">Campaign Performance Ranking</h2>
            <p className="text-[11px] text-neutral-500">Click any campaign row to inspect funnel, pacing, and tasks</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-neutral-500">
              <Filter className="w-3.5 h-3.5" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-neutral-50 border border-neutral-200 rounded px-2 py-1 text-xs text-neutral-800"
              >
                <option value="ALL">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Paused">Paused</option>
                <option value="Planned">Planned</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 font-semibold">
                <th className="py-2.5 px-3.5">Campaign</th>
                <th className="py-2.5 px-2.5">Channel</th>
                <th className="py-2.5 px-2.5 text-right cursor-pointer hover:text-neutral-950" onClick={() => toggleSort('registrations')}>
                  Regs
                </th>
                <th className="py-2.5 px-2.5 text-right">Confirmed</th>
                <th className="py-2.5 px-2.5 text-right cursor-pointer hover:text-neutral-950" onClick={() => toggleSort('attendees')}>
                  Attended
                </th>
                <th className="py-2.5 px-2.5 text-right cursor-pointer hover:text-neutral-950" onClick={() => toggleSort('regToAttendRate')}>
                  Reg→Att %
                </th>
                <th className="py-2.5 px-2.5 text-right cursor-pointer hover:text-neutral-950" onClick={() => toggleSort('spend')}>
                  Spend
                </th>
                <th className="py-2.5 px-2.5 text-right cursor-pointer hover:text-neutral-950" onClick={() => toggleSort('cpa')}>
                  CPA
                </th>
                <th className="py-2.5 px-3">Health</th>
                <th className="py-2.5 px-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rankedCampaigns.map(({ c, m }) => (
                <tr
                  key={c.id}
                  onClick={() => {
                    setSelectedCampaignId(c.id);
                    setActiveNav('campaigns');
                  }}
                  className="hover:bg-neutral-50 cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-neutral-950">{c.name}</span>
                      <ProvenanceBadge provenance={c.provenance} />
                    </div>
                    <div className="text-[11px] text-neutral-500">{c.audienceSegment}</div>
                  </td>
                  <td className="py-2.5 px-2.5 text-neutral-600">{c.channel}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-neutral-800">{formatNumber(c.registrations)}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-neutral-600">{formatNumber(c.confirmations)}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-bold text-neutral-950">{formatNumber(c.attendees)}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-neutral-700">{formatPct(m.regToAttendRate)}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-neutral-700">{formatINR(c.spend)}</td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-neutral-950">
                    {m.cpa > 0 ? formatINR(m.cpa) : '—'}
                  </td>
                  <td className="py-2.5 px-3">
                    <HealthBadge health={m.health} title={m.healthReason} />
                  </td>
                  <td className="py-2.5 px-2 text-neutral-400">
                    <ChevronRight className="w-4 h-4" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
