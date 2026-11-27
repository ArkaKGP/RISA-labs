import React, { useMemo, useState } from 'react';
import { FlaskConical, Layers, Plus, Sliders, Trash2 } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';
import { computeStrategyScore, formatINR, formatNumber } from '../lib/analytics';
import { Modal, ProvenanceBadge } from '../components/ui';
import { Experiment, ExperimentStatus } from '../types/growth';

const STATUS_STYLE: Record<ExperimentStatus, string> = {
  Idea: 'bg-neutral-100 text-neutral-800 border-neutral-200',
  Planned: 'bg-sky-50 text-sky-700 border-sky-200',
  Running: 'bg-red-50 text-[#E62B1E] border-red-200',
  Successful: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Failed: 'bg-rose-50 text-rose-700 border-rose-200',
  Inconclusive: 'bg-amber-50 text-amber-700 border-amber-200',
};

export const ExperimentsPage: React.FC = () => {
  const { experiments, addExperiment, updateExperiment, deleteExperiment, strategies, updateStrategy } = useGrowth();
  const [tab, setTab] = useState<'experiments' | 'strategies'>('experiments');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ExperimentStatus>('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [newExp, setNewExp] = useState<Omit<Experiment, 'id'>>({
    name: '',
    hypothesis: '',
    strategyId: 'STR-1',
    strategyName: 'Campus Ambassador Network',
    targetAudience: 'Tier-1 Engineering Colleges',
    primaryKpi: 'Reg-to-Attendance %',
    secondaryKpis: ['CPA'],
    budget: 8000,
    startDate: '2025-04-06',
    endDate: '2025-04-12',
    owner: 'Meera Iyer',
    status: 'Planned',
    kpiTarget: '>= 80% attendance',
    currentResult: 'Not started yet',
    scaleThreshold: 'CPA < ₹100',
    stopThreshold: 'CPA > ₹200',
    learnings: '',
    recommendedAction: 'Monitor after 48 hours',
    provenance: 'manual',
  });

  const rankedStrategies = useMemo(() => {
    return [...strategies]
      .map((s) => ({ ...s, computedScore: computeStrategyScore(s) }))
      .sort((a, b) => b.computedScore - a.computedScore);
  }, [strategies]);

  const filteredExperiments = useMemo(() => {
    return experiments.filter((e) => (statusFilter === 'ALL' ? true : e.status === statusFilter));
  }, [experiments, statusFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExp.name.trim()) return;
    addExperiment(newExp);
    setModalOpen(false);
    setNewExp({ ...newExp, name: '', hypothesis: '' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-neutral-950">Experiments & 5 Ranked Growth Strategies</h2>
          <p className="text-xs text-neutral-500">
            Manage growth hypotheses, scale/stop thresholds, and recalculate ICCE strategy rankings in real time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-neutral-100 p-0.5 border border-neutral-200 text-xs">
            <button
              onClick={() => setTab('experiments')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium ${
                tab === 'experiments' ? 'bg-white text-neutral-950 shadow-sm' : 'text-neutral-600'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              Experiments ({experiments.length})
            </button>
            <button
              onClick={() => setTab('strategies')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium ${
                tab === 'strategies' ? 'bg-white text-neutral-950 shadow-sm' : 'text-neutral-600'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              5 Growth Strategies (ICCE)
            </button>
          </div>
          {tab === 'experiments' && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#E62B1E] text-white text-xs font-medium hover:bg-[#c81e12]"
            >
              <Plus className="w-3.5 h-3.5" />
              New Experiment
            </button>
          )}
        </div>
      </div>

      {tab === 'experiments' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 bg-white border border-neutral-200 rounded-xl p-2.5">
            {(['ALL', 'Running', 'Planned', 'Successful', 'Failed', 'Inconclusive', 'Idea'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                  statusFilter === st ? 'bg-neutral-950 text-white' : 'text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredExperiments.map((exp) => (
              <div key={exp.id} className="bg-white border border-neutral-200 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-mono text-neutral-400">{exp.id}</span>
                      <span className={`px-2 py-0.5 text-[11px] font-medium rounded-full border ${STATUS_STYLE[exp.status]}`}>
                        {exp.status}
                      </span>
                      <ProvenanceBadge provenance={exp.provenance} />
                    </div>
                    <h3 className="text-sm font-semibold text-neutral-950 mt-1">{exp.name}</h3>
                    <div className="text-[11px] text-neutral-500">
                      {exp.strategyName} • Owner: {exp.owner} • Budget: {formatINR(exp.budget)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={exp.status}
                      onChange={(e) => updateExperiment(exp.id, { status: e.target.value as ExperimentStatus })}
                      className="text-[11px] bg-neutral-50 border border-neutral-200 rounded px-2 py-1"
                    >
                      {(['Idea', 'Planned', 'Running', 'Successful', 'Failed', 'Inconclusive'] as const).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => deleteExperiment(exp.id)}
                      className="p-1 text-neutral-400 hover:text-rose-600 rounded"
                      title="Delete experiment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-neutral-800 bg-neutral-50 border border-neutral-200 rounded-lg p-2.5">
                  <strong className="text-neutral-950">Hypothesis:</strong> {exp.hypothesis}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded border border-neutral-200">
                    <div className="text-[10px] text-neutral-500 uppercase">KPI Target ({exp.primaryKpi})</div>
                    <div className="font-medium text-neutral-950 mt-0.5">{exp.kpiTarget}</div>
                  </div>
                  <div className="p-2 rounded border border-neutral-200">
                    <div className="text-[10px] text-neutral-500 uppercase">Current Result</div>
                    <input
                      value={exp.currentResult}
                      onChange={(e) => updateExperiment(exp.id, { currentResult: e.target.value })}
                      className="w-full font-medium text-neutral-950 mt-0.5 bg-transparent focus:outline-none focus:underline"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="text-emerald-700 bg-emerald-50/70 border border-emerald-200 rounded p-2">
                    <strong>Scale:</strong> {exp.scaleThreshold}
                  </div>
                  <div className="text-rose-700 bg-rose-50/70 border border-rose-200 rounded p-2">
                    <strong>Stop:</strong> {exp.stopThreshold}
                  </div>
                </div>

                <div className="text-xs text-neutral-600 pt-1 border-t border-neutral-100">
                  <strong className="text-neutral-900">Recommended Action:</strong> {exp.recommendedAction}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-neutral-800">
              <Sliders className="w-4 h-4 text-[#E62B1E]" />
              <span>
                <strong>ICCE Prioritization Formula:</strong> Score = 35% Impact + 25% Confidence + 20% Cost Efficiency + 20% Ease (Low Effort). Adjust sliders below to re-rank live.
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {rankedStrategies.map((st, idx) => (
              <div key={st.id} className="bg-white border border-neutral-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-neutral-950 text-white font-mono text-xs font-semibold">
                        Rank #{idx + 1}
                      </span>
                      <h3 className="text-sm font-semibold text-neutral-950">{st.name}</h3>
                      <span className="px-2 py-0.5 rounded-full bg-red-50 text-[#E62B1E] border border-red-200 text-[11px] font-medium">
                        ICCE Score: {st.computedScore.toFixed(2)} / 10
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600">{st.summary}</p>
                    <p className="text-[11px] text-neutral-500">
                      <strong className="text-neutral-800">Why it works:</strong> {st.whyItWorks}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs shrink-0">
                    <div className="p-2 rounded-lg bg-neutral-50 border border-neutral-200 text-center">
                      <div className="text-[10px] text-neutral-500">Exp. Attendees</div>
                      <div className="font-semibold text-neutral-950">+{formatNumber(st.expectedIncrementalAttendees)}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-neutral-50 border border-neutral-200 text-center">
                      <div className="text-[10px] text-neutral-500">Est. Cost</div>
                      <div className="font-semibold text-neutral-950">{formatINR(st.estimatedCost)}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-neutral-50 border border-neutral-200 text-center">
                      <div className="text-[10px] text-neutral-500">Confidence</div>
                      <div className="font-semibold text-neutral-950">{st.confidenceLevel}</div>
                    </div>
                  </div>
                </div>

                {/* Live ICCE Sliders */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-lg bg-neutral-50 border border-neutral-200 text-xs">
                  {(
                    [
                      { key: 'impactScore', label: 'Impact' },
                      { key: 'confidenceScore', label: 'Confidence' },
                      { key: 'costScore', label: 'Cost Efficiency' },
                      { key: 'effortScore', label: 'Ease (10=Easy)' },
                    ] as const
                  ).map((slider) => (
                    <label key={slider.key} className="block">
                      <div className="flex justify-between text-[11px] text-neutral-600 mb-1">
                        <span>{slider.label}</span>
                        <span className="font-mono font-semibold text-neutral-950">{st[slider.key]}</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={st[slider.key]}
                        onChange={(e) => updateStrategy(st.id, { [slider.key]: Number(e.target.value) })}
                        className="w-full accent-[#E62B1E]"
                      />
                    </label>
                  ))}
                </div>

                {/* Thresholds & Tracker */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1.5 p-3 rounded-lg border border-neutral-200">
                    <div><strong>KPI:</strong> {st.primaryKpi}</div>
                    <div><strong>Resources & Timeline:</strong> {st.resourceRequirement} • {st.timeline}</div>
                    <div><strong>Key Risk:</strong> {st.risk}</div>
                    <div className="text-emerald-700"><strong>Scale Threshold:</strong> {st.scaleThreshold}</div>
                    <div className="text-rose-700"><strong>Stop Threshold:</strong> {st.stopThreshold}</div>
                    {st.deprioritizedAlternative && (
                      <div className="text-neutral-500"><strong>Deprioritized Alternative:</strong> {st.deprioritizedAlternative}</div>
                    )}
                  </div>

                  <div className="p-3 rounded-lg border border-neutral-200">
                    <div className="font-semibold text-neutral-900 mb-2">{st.trackerTitle}</div>
                    <div className="space-y-1.5">
                      {st.trackerRows.map((row) => (
                        <div key={row.id} className="flex items-center justify-between p-2 rounded bg-neutral-50 border border-neutral-100">
                          <div className="min-w-0">
                            <div className="font-medium text-neutral-900 truncate">{row.label}</div>
                            <div className="text-[10px] text-neutral-500">{row.sublabel}</div>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] shrink-0 ml-2 tabular-nums">
                            <span>{row.metric1Label}: <strong>{row.metric1Value}</strong></span>
                            <span>{row.metric2Label}: <strong>{row.metric2Value}</strong></span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                                row.status === 'Strong'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : row.status === 'On Track'
                                    ? 'bg-sky-50 text-sky-700'
                                    : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {row.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Experiment Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Growth Experiment">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-neutral-800 mb-1">Experiment Name *</label>
            <input
              required
              value={newExp.name}
              onChange={(e) => setNewExp({ ...newExp, name: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              placeholder="e.g., Campus Shuttle Free Pass Incentive"
            />
          </div>
          <div>
            <label className="block font-medium text-neutral-800 mb-1">Hypothesis *</label>
            <textarea
              required
              rows={2}
              value={newExp.hypothesis}
              onChange={(e) => setNewExp({ ...newExp, hypothesis: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Strategy</label>
              <select
                value={newExp.strategyId}
                onChange={(e) => {
                  const found = strategies.find((s) => s.id === e.target.value);
                  setNewExp({ ...newExp, strategyId: e.target.value, strategyName: found?.name || '' });
                }}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              >
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Owner</label>
              <input
                value={newExp.owner}
                onChange={(e) => setNewExp({ ...newExp, owner: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-800 mb-1">KPI Target</label>
              <input
                value={newExp.kpiTarget}
                onChange={(e) => setNewExp({ ...newExp, kpiTarget: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Budget (₹)</label>
              <input
                type="number"
                value={newExp.budget}
                onChange={(e) => setNewExp({ ...newExp, budget: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded border border-neutral-200">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded bg-[#E62B1E] text-white font-medium">
              Create Experiment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
