import React, { useState } from 'react';
import { Award, Compass, DollarSign, TrendingUp, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useGrowth } from '../context/GrowthContext';
import { formatINR, formatNumber, formatPct, safeDiv, safePct } from '../lib/analytics';
import { ProvenanceBadge } from '../components/ui';

export const AudiencePage: React.FC = () => {
  const { segments, audienceInsights } = useGrowth();
  const [compareMetric, setCompareMetric] = useState<'funnel' | 'cpa'>('funnel');

  const chartData = segments.map((s) => ({
    name: s.name.split('(')[0].trim().slice(0, 22),
    Registrations: s.registrations,
    Attendance: s.attendance,
    CPA: Math.round(safeDiv(s.spend, s.attendance)),
  }));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-neutral-950">Audience Segmentation & Intelligence</h2>
        <p className="text-xs text-neutral-500">
          Calculated insights across Bengaluru college & community segments. Distinguish simulated segment sizing from dataset totals.
        </p>
      </div>

      {/* Calculated Insights Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#E62B1E]">
            <Users className="w-4 h-4" />
            Best-Performing Audience
          </div>
          <div className="text-sm font-semibold text-neutral-950 mt-1.5">
            {audienceInsights.bestPerforming?.name || '—'}
          </div>
          <div className="text-xs text-neutral-500 mt-1">
            {formatNumber(audienceInsights.bestPerforming?.attendance || 0)} attendees •{' '}
            {formatPct(
              safePct(audienceInsights.bestPerforming?.attendance || 0, audienceInsights.bestPerforming?.registrations || 0)
            )}{' '}
            show-up
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-600">
            <Award className="w-4 h-4" />
            Highest Conversion Audience
          </div>
          <div className="text-sm font-semibold text-neutral-950 mt-1.5">
            {audienceInsights.highestConversion?.name || '—'}
          </div>
          <div className="text-xs text-neutral-500 mt-1">
            {formatPct(
              safePct(
                audienceInsights.highestConversion?.attendance || 0,
                audienceInsights.highestConversion?.registrations || 0
              )
            )}{' '}
            reg-to-attendance conversion
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-sky-600">
            <DollarSign className="w-4 h-4" />
            Lowest Acquisition Cost
          </div>
          <div className="text-sm font-semibold text-neutral-950 mt-1.5">
            {audienceInsights.lowestCpa?.name || '—'}
          </div>
          <div className="text-xs text-neutral-500 mt-1">
            {formatINR(
              safeDiv(audienceInsights.lowestCpa?.spend || 0, audienceInsights.lowestCpa?.attendance || 1)
            )}{' '}
            cost per attendee
          </div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-600">
            <Compass className="w-4 h-4" />
            Largest Untapped Opportunity
          </div>
          <div className="text-sm font-semibold text-neutral-950 mt-1.5">
            {audienceInsights.largestUntapped?.name || '—'}
          </div>
          <div className="text-xs text-neutral-500 mt-1">
            {formatNumber(
              (audienceInsights.largestUntapped?.size || 0) - (audienceInsights.largestUntapped?.reach || 0)
            )}{' '}
            unreached students
          </div>
        </div>
      </div>

      {/* Comparison Chart */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-neutral-950">Segment Comparison</h3>
          <div className="inline-flex rounded-lg bg-neutral-100 p-0.5 border border-neutral-200 text-xs">
            <button
              onClick={() => setCompareMetric('funnel')}
              className={`px-2.5 py-1 rounded-md font-medium ${
                compareMetric === 'funnel' ? 'bg-white text-neutral-950 shadow-sm' : 'text-neutral-600'
              }`}
            >
              Registrations vs Attendance
            </button>
            <button
              onClick={() => setCompareMetric('cpa')}
              className={`px-2.5 py-1 rounded-md font-medium ${
                compareMetric === 'cpa' ? 'bg-white text-neutral-950 shadow-sm' : 'text-neutral-600'
              }`}
            >
              Cost per Attendee (₹)
            </button>
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            {compareMetric === 'funnel' ? (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Registrations" fill="#E62B1E" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Attendance" fill="#0A0A0A" radius={[3, 3, 0, 0]} />
              </BarChart>
            ) : (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Bar dataKey="CPA" name="CPA (₹)" fill="#0f172a" radius={[3, 3, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Segment Table */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 font-medium">
                <th className="py-2.5 px-3.5">Audience Segment</th>
                <th className="py-2.5 px-2.5 text-right">Est. Size</th>
                <th className="py-2.5 px-2.5 text-right">Reach</th>
                <th className="py-2.5 px-2.5 text-right">Regs</th>
                <th className="py-2.5 px-2.5 text-right">Attended</th>
                <th className="py-2.5 px-2.5 text-right">Reg→Att %</th>
                <th className="py-2.5 px-2.5 text-right">CPA</th>
                <th className="py-2.5 px-2.5 text-right">Engagement</th>
                <th className="py-2.5 px-3 text-right">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {segments.map((s) => {
                const conv = safePct(s.attendance, s.registrations);
                const cpa = safeDiv(s.spend, s.attendance);
                return (
                  <tr key={s.id} className="hover:bg-neutral-50/70">
                    <td className="py-2.5 px-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-neutral-950">{s.name}</span>
                        <ProvenanceBadge provenance={s.provenance} />
                      </div>
                      <div className="text-[11px] text-neutral-500">{s.description}</div>
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">{formatNumber(s.size)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">{formatNumber(s.reach)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">{formatNumber(s.registrations)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold">{formatNumber(s.attendance)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">{formatPct(conv)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">{formatINR(cpa)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">{s.engagementScore}/100</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      <span className={`inline-flex items-center gap-0.5 ${s.growthTrendPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        <TrendingUp className="w-3 h-3" />
                        {s.growthTrendPct >= 0 ? '+' : ''}
                        {s.growthTrendPct}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
