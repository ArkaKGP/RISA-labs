import React, { useRef, useState } from 'react';
import { Download, Key, RotateCcw, Save, Upload } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';
import { formatINR } from '../lib/analytics';
import { ProvenanceBadge } from '../components/ui';
import { Campaign } from '../types/growth';

export const DataSettingsPage: React.FC = () => {
  const {
    campaigns,
    updateCampaign,
    targets,
    updateTargets,
    resetDemoData,
    loadOriginalDatasetOnly,
    importCampaigns,
    activityLog,
    geminiApiKey,
    setGeminiApiKey,
    addToast,
  } = useGrowth();

  const [targetForm, setTargetForm] = useState(targets);
  const [apiKeyInput, setApiKeyInput] = useState(geminiApiKey);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    updateTargets(targetForm);
  };

  const handleExportCsv = () => {
    const headers = [
      'id',
      'name',
      'channel',
      'status',
      'owner',
      'budget',
      'spend',
      'reach',
      'impressions',
      'clicks',
      'visits',
      'registrations',
      'confirmations',
      'attendees',
      'provenance',
    ];
    const rows = campaigns.map((c) =>
      headers.map((h) => JSON.stringify(c[h as keyof Campaign] ?? '')).join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `risa-growthos-campaigns-${targets.currentSnapshotDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'Exported campaigns CSV', variant: 'success' });
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) return;
      const imported: Campaign[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((s) => s.replace(/^"|"$/g, '').trim());
        if (!cols[1]) continue;
        imported.push({
          id: `IMP-${Date.now().toString().slice(-4)}-${i}`,
          name: cols[1],
          channel: cols[2] || 'Imported',
          objective: 'Imported CSV campaign',
          audienceSegment: 'General',
          description: 'Imported from CSV',
          startDate: targets.campaignStartDate,
          endDate: targets.campaignEndDate,
          owner: cols[4] || 'Growth Team',
          budget: Number(cols[5]) || 10000,
          spend: Number(cols[6]) || 0,
          reach: Number(cols[7]) || 0,
          impressions: Number(cols[8]) || 0,
          clicks: Number(cols[9]) || 0,
          visits: Number(cols[10]) || 0,
          registrations: Number(cols[11]) || 0,
          confirmations: Number(cols[12]) || 0,
          attendees: Number(cols[13]) || 0,
          status: 'Active',
          priority: 'Medium',
          provenance: 'imported',
        });
      }
      if (imported.length > 0) importCampaigns(imported);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-neutral-950">Data Management, Assumptions & Settings</h2>
          <p className="text-xs text-neutral-500">
            Edit targets, capacity constraints, raw campaign metrics, export/import CSVs, or switch between Enriched and Original Dataset modes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={loadOriginalDatasetOnly}
            className="px-3 py-1.5 rounded-md border border-neutral-200 bg-white text-xs font-medium text-neutral-800 hover:bg-neutral-50"
          >
            Load Original CampusFest 2025 Only
          </button>
          <button
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-xs font-medium text-amber-800 hover:bg-amber-100"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Full Demo Data
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-900"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 bg-white text-xs font-medium text-neutral-800 hover:bg-neutral-50"
          >
            <Upload className="w-3.5 h-3.5" />
            Import CSV
          </button>
          <input ref={fileInputRef} type="file" accept=".csv" onChange={handleImportCsv} className="hidden" />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Targets & Assumptions */}
        <form onSubmit={handleSaveTargets} className="xl:col-span-7 bg-white border border-neutral-200 rounded-xl p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
            <h3 className="text-sm font-semibold text-neutral-950">Targets, Capacity & Funnel Assumptions</h3>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-[#E62B1E] text-white font-medium hover:bg-[#c81e12]"
            >
              <Save className="w-3.5 h-3.5" />
              Save Targets
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-600 mb-1">Base Reg Target</label>
              <input
                type="number"
                value={targetForm.baseRegistrationTarget}
                onChange={(e) => setTargetForm({ ...targetForm, baseRegistrationTarget: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded font-mono"
              />
            </div>
            <div>
              <label className="block text-neutral-600 mb-1">Stretch Reg Target</label>
              <input
                type="number"
                value={targetForm.stretchRegistrationTarget}
                onChange={(e) => setTargetForm({ ...targetForm, stretchRegistrationTarget: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded font-mono"
              />
            </div>
            <div>
              <label className="block text-neutral-600 mb-1">Base Attendance Target</label>
              <input
                type="number"
                value={targetForm.baseAttendanceTarget}
                onChange={(e) => setTargetForm({ ...targetForm, baseAttendanceTarget: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded font-mono"
              />
            </div>
            <div>
              <label className="block text-neutral-600 mb-1">Stretch Attendance Target</label>
              <input
                type="number"
                value={targetForm.stretchAttendanceTarget}
                onChange={(e) => setTargetForm({ ...targetForm, stretchAttendanceTarget: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded font-mono"
              />
            </div>
            <div>
              <label className="block text-neutral-600 mb-1">Venue Capacity Cap</label>
              <input
                type="number"
                value={targetForm.venueCapacity}
                onChange={(e) => setTargetForm({ ...targetForm, venueCapacity: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded font-mono"
              />
            </div>
            <div>
              <label className="block text-neutral-600 mb-1">Approved Budget (₹)</label>
              <input
                type="number"
                value={targetForm.totalApprovedBudget}
                onChange={(e) => setTargetForm({ ...targetForm, totalApprovedBudget: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded font-mono"
              />
            </div>
            <div>
              <label className="block text-neutral-600 mb-1">Assumed Avg CPA (₹)</label>
              <input
                type="number"
                value={targetForm.assumedAvgCpa}
                onChange={(e) => setTargetForm({ ...targetForm, assumedAvgCpa: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded font-mono"
              />
            </div>
            <div>
              <label className="block text-neutral-600 mb-1">Snapshot Date</label>
              <input
                type="date"
                value={targetForm.currentSnapshotDate}
                onChange={(e) => setTargetForm({ ...targetForm, currentSnapshotDate: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded font-mono"
              />
            </div>
            <div>
              <label className="block text-neutral-600 mb-1">City</label>
              <input
                value={targetForm.city}
                onChange={(e) => setTargetForm({ ...targetForm, city: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded"
              />
            </div>
          </div>
        </form>

        {/* Optional AI Key & Activity Log */}
        <div className="xl:col-span-5 space-y-4">
          <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-neutral-950">
              <Key className="w-4 h-4 text-[#E62B1E]" />
              Optional Gemini API Key
            </div>
            <p className="text-[11px] text-neutral-500">
              By default, RISA GrowthOS runs a zero-dependency Local Analytics Engine grounded in live data. Optionally add a Gemini API key in browser storage to enable LLM synthesis.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIza..."
                className="flex-1 px-2.5 py-1.5 border border-neutral-200 rounded font-mono"
              />
              <button
                onClick={() => {
                  setGeminiApiKey(apiKeyInput);
                  addToast({ title: apiKeyInput ? 'Gemini key saved' : 'Gemini key cleared', variant: 'info' });
                }}
                className="px-3 py-1.5 rounded bg-neutral-950 text-white font-medium"
              >
                Save
              </button>
            </div>
          </div>

          <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-2 text-xs">
            <h3 className="font-semibold text-neutral-950">Activity Log ({activityLog.length})</h3>
            <div className="max-h-48 overflow-y-auto space-y-1.5">
              {activityLog.map((log) => (
                <div key={log.id} className="p-2 rounded bg-neutral-50 border border-neutral-100">
                  <div className="flex justify-between text-[10px] text-neutral-400">
                    <span>{log.actor}</span>
                    <span>{log.timestamp}</span>
                  </div>
                  <div className="font-medium text-neutral-900">{log.action}</div>
                  <div className="text-[11px] text-neutral-500">{log.details}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Inline Raw Campaign Editor */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-neutral-200">
          <h3 className="text-sm font-semibold text-neutral-950">Raw Campaign Data Inspector (Inline Editable)</h3>
          <p className="text-[11px] text-neutral-500">
            Modify Budget, Spend, Registrations, or Attendees directly to test KPI recalculation and AI responses.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 font-medium">
                <th className="py-2 px-3">ID</th>
                <th className="py-2 px-3">Campaign</th>
                <th className="py-2 px-3">Provenance</th>
                <th className="py-2 px-3">Budget (₹)</th>
                <th className="py-2 px-3">Spend (₹)</th>
                <th className="py-2 px-3">Registrations</th>
                <th className="py-2 px-3">Attendees</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-neutral-50">
                  <td className="py-2 px-3 font-mono text-neutral-500">{c.id}</td>
                  <td className="py-2 px-3 font-medium text-neutral-950">{c.name}</td>
                  <td className="py-2 px-3">
                    <ProvenanceBadge provenance={c.provenance} />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      value={c.budget}
                      onChange={(e) => updateCampaign(c.id, { budget: Math.max(0, Number(e.target.value)) })}
                      className="w-24 px-2 py-1 border border-neutral-200 rounded font-mono"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      value={c.spend}
                      onChange={(e) => updateCampaign(c.id, { spend: Math.max(0, Number(e.target.value)) })}
                      className="w-24 px-2 py-1 border border-neutral-200 rounded font-mono"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      value={c.registrations}
                      onChange={(e) => updateCampaign(c.id, { registrations: Math.max(0, Number(e.target.value)) })}
                      className="w-20 px-2 py-1 border border-neutral-200 rounded font-mono"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      value={c.attendees}
                      onChange={(e) => updateCampaign(c.id, { attendees: Math.max(0, Number(e.target.value)) })}
                      className="w-20 px-2 py-1 border border-neutral-200 rounded font-mono"
                    />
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
