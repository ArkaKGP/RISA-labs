import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Edit3,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useGrowth } from '../context/GrowthContext';
import { computeCampaignMetrics, formatINR, formatNumber, formatPct } from '../lib/analytics';
import { HealthBadge, Modal, PriorityBadge, ProvenanceBadge } from '../components/ui';
import { Campaign, CampaignStatus, PriorityLevel } from '../types/growth';

const EMPTY_FORM: Omit<Campaign, 'id'> = {
  name: '',
  channel: 'Ambassadors',
  objective: '',
  audienceSegment: 'Tier-1 Engineering Colleges',
  description: '',
  startDate: '2025-04-01',
  endDate: '2025-04-13',
  owner: 'Meera Iyer',
  budget: 15000,
  spend: 0,
  reach: 0,
  impressions: 0,
  clicks: 0,
  visits: 0,
  registrations: 0,
  confirmations: 0,
  attendees: 0,
  status: 'Planned',
  priority: 'Medium',
  provenance: 'manual',
};

export const CampaignsPage: React.FC = () => {
  const {
    campaigns,
    selectedCampaignId,
    setSelectedCampaignId,
    addCampaign,
    updateCampaign,
    deleteCampaign,
    duplicateCampaign,
    tasks,
    addTask,
    setActiveNav,
    setAiContextCampaignId,
    globalSearch,
  } = useGrowth();

  const [statusTab, setStatusTab] = useState<'ALL' | CampaignStatus>('ALL');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Campaign, 'id'>>(EMPTY_FORM);

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) || null,
    [campaigns, selectedCampaignId]
  );

  const filtered = useMemo(() => {
    const q = (search || globalSearch).toLowerCase().trim();
    return campaigns.filter((c) => {
      if (statusTab !== 'ALL' && c.status !== statusTab) return false;
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.channel.toLowerCase().includes(q) ||
          c.owner.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [campaigns, statusTab, search, globalSearch]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c: Campaign) => {
    setEditingId(c.id);
    const { id: _id, ...rest } = c;
    setForm(rest);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editingId) {
      updateCampaign(editingId, form);
    } else {
      addCampaign(form);
    }
    setModalOpen(false);
  };

  if (selectedCampaign) {
    const m = computeCampaignMetrics(selectedCampaign);
    const campaignTasks = tasks.filter((t) => t.campaignId === selectedCampaign.id);
    const funnelData = [
      { stage: 'Reach', count: selectedCampaign.reach },
      { stage: 'Visits', count: selectedCampaign.visits },
      { stage: 'Regs', count: selectedCampaign.registrations },
      { stage: 'Confirmed', count: selectedCampaign.confirmations },
      { stage: 'Attended', count: selectedCampaign.attendees },
    ];

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedCampaignId(null)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-neutral-200 bg-white text-xs font-medium text-neutral-800 hover:bg-neutral-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Campaigns
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-neutral-950">{selectedCampaign.name}</h2>
                <ProvenanceBadge provenance={selectedCampaign.provenance} />
                <HealthBadge health={m.health} />
              </div>
              <p className="text-xs text-neutral-500">
                {selectedCampaign.channel} • Owner: {selectedCampaign.owner} • {selectedCampaign.startDate} → {selectedCampaign.endDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setAiContextCampaignId(selectedCampaign.id);
                setActiveNav('ai');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-900"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E62B1E]" />
              Ask AI About Campaign
            </button>
            <button
              onClick={() => openEdit(selectedCampaign)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 bg-white text-xs font-medium text-neutral-800 hover:bg-neutral-50"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Metrics / Budget
            </button>
            <button
              onClick={() =>
                updateCampaign(selectedCampaign.id, {
                  status: selectedCampaign.status === 'Active' ? 'Paused' : 'Active',
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 bg-white text-xs font-medium text-neutral-800 hover:bg-neutral-50"
            >
              {selectedCampaign.status === 'Active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {selectedCampaign.status === 'Active' ? 'Pause' : 'Activate'}
            </button>
          </div>
        </div>

        {/* Detail KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Registrations', val: formatNumber(selectedCampaign.registrations), sub: `Visit→Reg ${formatPct(m.visitToRegRate)}` },
            { label: 'Actual Attendees', val: formatNumber(selectedCampaign.attendees), sub: `Reg→Att ${formatPct(m.regToAttendRate)}` },
            { label: 'Spend / Budget', val: formatINR(selectedCampaign.spend), sub: `of ${formatINR(selectedCampaign.budget)} (${formatPct(m.budgetUtilization, 0)})` },
            { label: 'Cost per Attendee', val: m.cpa > 0 ? formatINR(m.cpa) : '—', sub: `CPR: ${m.cpr > 0 ? formatINR(m.cpr) : '—'}` },
            { label: 'CTR & Clicks', val: formatPct(m.ctr, 2), sub: `${formatNumber(selectedCampaign.clicks)} clicks` },
          ].map((k) => (
            <div key={k.label} className="bg-white border border-neutral-200 rounded-xl p-3.5">
              <div className="text-[11px] text-neutral-500">{k.label}</div>
              <div className="text-lg font-semibold text-neutral-950 tabular-nums mt-0.5">{k.val}</div>
              <div className="text-[11px] text-neutral-500 mt-0.5">{k.sub}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-neutral-950 mb-3">Campaign Funnel Volume</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                  <Bar dataKey="count" fill="#E62B1E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-neutral-950">Diagnosis & Strategy Context</h3>
            <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 text-xs space-y-1.5">
              <div><strong className="text-neutral-800">Objective:</strong> {selectedCampaign.objective}</div>
              <div><strong className="text-neutral-800">Audience:</strong> {selectedCampaign.audienceSegment}</div>
              <div><strong className="text-neutral-800">Health Assessment:</strong> {m.healthReason}</div>
              {selectedCampaign.notes && <div><strong className="text-neutral-800">Notes:</strong> {selectedCampaign.notes}</div>}
            </div>

            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-neutral-900">Assigned Tasks ({campaignTasks.length})</span>
                <button
                  onClick={() =>
                    addTask({
                      title: `Optimize ${selectedCampaign.name}`,
                      description: m.healthReason,
                      campaignId: selectedCampaign.id,
                      owner: selectedCampaign.owner,
                      priority: 'High',
                      deadline: '2025-04-08',
                      status: 'Todo',
                      provenance: 'manual',
                    })
                  }
                  className="text-[11px] font-medium text-[#E62B1E] hover:text-[#c81e12]"
                >
                  + Quick Add Task
                </button>
              </div>
              {campaignTasks.length === 0 ? (
                <p className="text-xs text-neutral-400">No tasks linked to this campaign yet.</p>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {campaignTasks.map((t) => (
                    <div key={t.id} className="flex items-center justify-between text-xs p-2 rounded bg-neutral-50 border border-neutral-200">
                      <span className="truncate text-neutral-800">{t.title}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-neutral-200 text-neutral-600 shrink-0 ml-2">
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-neutral-950">Campaign Management</h2>
          <p className="text-xs text-neutral-500">
            Create, edit, pause, or duplicate campaigns. Any metric or budget edit updates the Overview dashboard immediately.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#E62B1E] text-white text-xs font-medium hover:bg-[#c81e12] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          New Campaign
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-neutral-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1">
          {(['ALL', 'Active', 'Paused', 'Planned', 'Draft', 'Completed'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusTab(st)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                statusTab === st ? 'bg-neutral-950 text-white' : 'text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, channel, owner..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#E62B1E]/20"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 font-medium">
                <th className="py-2.5 px-3.5">Campaign</th>
                <th className="py-2.5 px-2.5">Status</th>
                <th className="py-2.5 px-2.5">Priority</th>
                <th className="py-2.5 px-2.5 text-right">Budget</th>
                <th className="py-2.5 px-2.5 text-right">Spend</th>
                <th className="py-2.5 px-2.5 text-right">Regs</th>
                <th className="py-2.5 px-2.5 text-right">Attended</th>
                <th className="py-2.5 px-2.5 text-right">CPA</th>
                <th className="py-2.5 px-2.5">Health</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.map((c) => {
                const m = computeCampaignMetrics(c);
                return (
                  <tr key={c.id} className="hover:bg-neutral-50/70">
                    <td
                      onClick={() => setSelectedCampaignId(c.id)}
                      className="py-2.5 px-3.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#E62B1E] hover:underline">{c.name}</span>
                        <ProvenanceBadge provenance={c.provenance} />
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        {c.channel} • {c.owner}
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100 text-neutral-800">
                        {c.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">{formatINR(c.budget)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">{formatINR(c.spend)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">{formatNumber(c.registrations)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold">{formatNumber(c.attendees)}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">{m.cpa > 0 ? formatINR(m.cpa) : '—'}</td>
                    <td className="py-2.5 px-2.5">
                      <HealthBadge health={m.health} title={m.healthReason} />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => updateCampaign(c.id, { status: c.status === 'Active' ? 'Paused' : 'Active' })}
                          title={c.status === 'Active' ? 'Pause' : 'Activate'}
                          className="p-1 rounded hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900"
                        >
                          {c.status === 'Active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => openEdit(c)}
                          title="Edit"
                          className="p-1 rounded hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => duplicateCampaign(c.id)}
                          title="Duplicate"
                          className="p-1 rounded hover:bg-neutral-100 text-neutral-500 hover:text-neutral-900"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteCampaign(c.id)}
                          title="Delete"
                          className="p-1 rounded hover:bg-rose-50 text-neutral-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Campaign' : 'Create New Campaign'}
        subtitle="Changes persist to localStorage and recalculate all dashboard KPIs immediately."
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Campaign Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Channel</label>
              <input
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Owner</label>
              <input
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Audience Segment</label>
              <input
                value={form.audienceSegment}
                onChange={(e) => setForm({ ...form, audienceSegment: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as CampaignStatus })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              >
                {(['Draft', 'Planned', 'Active', 'Paused', 'Completed'] as const).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              >
                {(['Critical', 'High', 'Medium', 'Low'] as const).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-neutral-100">
            {[
              { key: 'budget', label: 'Budget (₹)' },
              { key: 'spend', label: 'Spend (₹)' },
              { key: 'reach', label: 'Reach' },
              { key: 'visits', label: 'LP Visits' },
              { key: 'registrations', label: 'Registrations' },
              { key: 'confirmations', label: 'Confirmations' },
              { key: 'attendees', label: 'Attendees' },
              { key: 'clicks', label: 'Clicks' },
            ].map((f) => (
              <div key={f.key}>
                <label className="block font-medium text-neutral-800 mb-1">{f.label}</label>
                <input
                  type="number"
                  min={0}
                  value={Number(form[f.key as keyof typeof form] || 0)}
                  onChange={(e) => setForm({ ...form, [f.key]: Math.max(0, Number(e.target.value)) })}
                  className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md font-mono"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-3 py-1.5 rounded-md border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-md bg-[#E62B1E] text-white font-medium hover:bg-[#c81e12]"
            >
              {editingId ? 'Save Changes' : 'Create Campaign'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
