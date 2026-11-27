import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Kanban, List, Plus, Trash2 } from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';
import { Modal, PriorityBadge, ProvenanceBadge } from '../components/ui';
import { PriorityLevel, TaskItem, TaskStatus } from '../types/growth';

const STATUSES: TaskStatus[] = ['Todo', 'In Progress', 'Blocked', 'Completed'];

export const TasksPage: React.FC = () => {
  const { tasks, campaigns, targets, addTask, updateTask, deleteTask, globalSearch } = useGrowth();
  const [view, setView] = useState<'list' | 'kanban' | 'deadline'>('list');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | PriorityLevel>('ALL');
  const [ownerFilter, setOwnerFilter] = useState<string>('ALL');
  const [campaignFilter, setCampaignFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState<Omit<TaskItem, 'id' | 'createdDate'>>({
    title: '',
    description: '',
    campaignId: 'C01',
    owner: 'Meera Iyer',
    priority: 'High',
    deadline: '2025-04-08',
    status: 'Todo',
    provenance: 'manual',
  });

  const owners = useMemo(() => Array.from(new Set(tasks.map((t) => t.owner))), [tasks]);

  const filtered = useMemo(() => {
    const q = globalSearch.toLowerCase().trim();
    return tasks.filter((t) => {
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (ownerFilter !== 'ALL' && t.owner !== ownerFilter) return false;
      if (campaignFilter !== 'ALL' && t.campaignId !== campaignFilter) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.owner.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tasks, priorityFilter, ownerFilter, campaignFilter, globalSearch]);

  const snap = targets.currentSnapshotDate;
  const overdueCount = tasks.filter((t) => t.status !== 'Completed' && t.deadline < snap).length;
  const dueWeekCount = tasks.filter((t) => t.status !== 'Completed' && t.deadline >= snap && t.deadline <= '2025-04-13').length;
  const blockedCount = tasks.filter((t) => t.status === 'Blocked').length;
  const completedCount = tasks.filter((t) => t.status === 'Completed').length;

  const workloadByOwner = useMemo(() => {
    const map: Record<string, number> = {};
    tasks.filter((t) => t.status !== 'Completed').forEach((t) => {
      map[t.owner] = (map[t.owner] || 0) + 1;
    });
    return Object.entries(map);
  }, [tasks]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    addTask(form);
    setModalOpen(false);
    setForm({ ...form, title: '', description: '' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-neutral-950">Task & Execution Management</h2>
          <p className="text-xs text-neutral-500">
            Track campaign execution, clear blockers, and monitor owner workload ahead of {targets.festivalName}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-neutral-100 p-0.5 border border-neutral-200 text-xs">
            <button
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium ${
                view === 'list' ? 'bg-white text-neutral-950 shadow-sm' : 'text-neutral-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
            <button
              onClick={() => setView('kanban')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium ${
                view === 'kanban' ? 'bg-white text-neutral-950 shadow-sm' : 'text-neutral-600'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              Kanban
            </button>
            <button
              onClick={() => setView('deadline')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium ${
                view === 'deadline' ? 'bg-white text-neutral-950 shadow-sm' : 'text-neutral-600'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Deadlines
            </button>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#E62B1E] text-white text-xs font-medium hover:bg-[#c81e12]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Task
          </button>
        </div>
      </div>

      {/* Task KPIs & Workload */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-rose-200 rounded-xl p-3.5">
          <div className="text-[11px] text-rose-600 font-medium">Overdue Tasks</div>
          <div className="text-2xl font-semibold text-rose-700 mt-0.5 tabular-nums">{overdueCount}</div>
          <div className="text-[11px] text-neutral-500">Before {snap}</div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-3.5">
          <div className="text-[11px] text-neutral-500 font-medium">Due This Week</div>
          <div className="text-2xl font-semibold text-neutral-950 mt-0.5 tabular-nums">{dueWeekCount}</div>
          <div className="text-[11px] text-neutral-500">By Apr 13</div>
        </div>
        <div className="bg-white border border-amber-200 rounded-xl p-3.5">
          <div className="text-[11px] text-amber-700 font-medium">Blocked</div>
          <div className="text-2xl font-semibold text-amber-800 mt-0.5 tabular-nums">{blockedCount}</div>
          <div className="text-[11px] text-neutral-500">Needs escalation</div>
        </div>
        <div className="bg-white border border-emerald-200 rounded-xl p-3.5">
          <div className="text-[11px] text-emerald-700 font-medium">Completed</div>
          <div className="text-2xl font-semibold text-emerald-800 mt-0.5 tabular-nums">{completedCount}</div>
          <div className="text-[11px] text-neutral-500">Of {tasks.length} total</div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-3.5 col-span-2 lg:col-span-1">
          <div className="text-[11px] text-neutral-500 font-medium mb-1">Open Workload</div>
          <div className="space-y-1 text-[11px]">
            {workloadByOwner.map(([owner, count]) => (
              <div key={owner} className="flex justify-between">
                <span className="text-neutral-800 truncate">{owner}</span>
                <span className="font-mono font-semibold text-neutral-950">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 bg-white border border-neutral-200 rounded-xl p-3 text-xs">
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
          className="bg-neutral-50 border border-neutral-200 rounded-md px-2.5 py-1.5"
        >
          <option value="ALL">All Priorities</option>
          {(['Critical', 'High', 'Medium', 'Low'] as const).map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          value={ownerFilter}
          onChange={(e) => setOwnerFilter(e.target.value)}
          className="bg-neutral-50 border border-neutral-200 rounded-md px-2.5 py-1.5"
        >
          <option value="ALL">All Owners</option>
          {owners.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <select
          value={campaignFilter}
          onChange={(e) => setCampaignFilter(e.target.value)}
          className="bg-neutral-50 border border-neutral-200 rounded-md px-2.5 py-1.5"
        >
          <option value="ALL">All Campaigns</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <span className="ml-auto text-neutral-500">{filtered.length} tasks shown</span>
      </div>

      {/* Views */}
      {view === 'list' && (
        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 font-medium">
                  <th className="py-2.5 px-3.5">Task</th>
                  <th className="py-2.5 px-2.5">Owner</th>
                  <th className="py-2.5 px-2.5">Priority</th>
                  <th className="py-2.5 px-2.5">Deadline</th>
                  <th className="py-2.5 px-2.5">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((t) => {
                  const isOverdue = t.status !== 'Completed' && t.deadline < snap;
                  return (
                    <tr key={t.id} className="hover:bg-neutral-50/70">
                      <td className="py-2.5 px-3.5">
                        <div className="flex items-center gap-2">
                          <span className={`font-medium ${t.status === 'Completed' ? 'line-through text-neutral-400' : 'text-neutral-950'}`}>
                            {t.title}
                          </span>
                          <ProvenanceBadge provenance={t.provenance} />
                        </div>
                        <div className="text-[11px] text-neutral-500">{t.description}</div>
                      </td>
                      <td className="py-2.5 px-2.5 text-neutral-800">{t.owner}</td>
                      <td className="py-2.5 px-2.5">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className={`py-2.5 px-2.5 font-mono ${isOverdue ? 'text-rose-600 font-semibold' : 'text-neutral-600'}`}>
                        {t.deadline} {isOverdue && '(Overdue)'}
                      </td>
                      <td className="py-2.5 px-2.5">
                        <select
                          value={t.status}
                          onChange={(e) => updateTask(t.id, { status: e.target.value as TaskStatus })}
                          className="bg-neutral-50 border border-neutral-200 rounded px-2 py-1 text-[11px]"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => deleteTask(t.id)}
                          className="p-1 text-neutral-400 hover:text-rose-600 rounded"
                          title="Delete task"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {STATUSES.map((st) => {
            const colTasks = filtered.filter((t) => t.status === st);
            return (
              <div key={st} className="bg-neutral-100/80 border border-neutral-200 rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-neutral-900">
                  <span>{st}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white border border-neutral-200 font-mono text-[11px]">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {colTasks.map((t) => (
                    <div key={t.id} className="bg-white border border-neutral-200 rounded-lg p-3 space-y-2 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <PriorityBadge priority={t.priority} />
                        <span className="text-[10px] font-mono text-neutral-400">{t.deadline}</span>
                      </div>
                      <div className="text-xs font-medium text-neutral-950">{t.title}</div>
                      <div className="flex items-center justify-between pt-1 border-t border-neutral-100 text-[11px] text-neutral-500">
                        <span>{t.owner}</span>
                        <select
                          value={t.status}
                          onChange={(e) => updateTask(t.id, { status: e.target.value as TaskStatus })}
                          className="bg-neutral-50 border border-neutral-200 rounded px-1.5 py-0.5 text-[10px]"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'deadline' && (
        <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-2.5">
          {[...filtered]
            .sort((a, b) => a.deadline.localeCompare(b.deadline))
            .map((t) => {
              const isOverdue = t.status !== 'Completed' && t.deadline < snap;
              return (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {t.status === 'Completed' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Clock className={`w-4 h-4 shrink-0 ${isOverdue ? 'text-rose-500' : 'text-neutral-400'}`} />
                    )}
                    <div className="min-w-0">
                      <div className="font-medium text-neutral-950 truncate">{t.title}</div>
                      <div className="text-[11px] text-neutral-500">
                        {t.owner} • Due {t.deadline} {isOverdue && <span className="text-rose-600 font-semibold">(Overdue)</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={t.priority} />
                    <select
                      value={t.status}
                      onChange={(e) => updateTask(t.id, { status: e.target.value as TaskStatus })}
                      className="bg-neutral-50 border border-neutral-200 rounded px-2 py-1 text-[11px]"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Execution Task">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-neutral-800 mb-1">Task Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-neutral-800 mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Owner</label>
              <input
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Linked Campaign</label>
              <select
                value={form.campaignId}
                onChange={(e) => setForm({ ...form, campaignId: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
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
            <div>
              <label className="block font-medium text-neutral-800 mb-1">Deadline</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-neutral-200 rounded-md"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded border border-neutral-200">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded bg-[#E62B1E] text-white font-medium">
              Create Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
