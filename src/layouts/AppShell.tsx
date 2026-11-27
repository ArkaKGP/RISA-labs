import React, { useState } from 'react';
import {
  LayoutDashboard,
  Megaphone,
  Users,
  FlaskConical,
  CheckSquare,
  Sparkles,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  Calendar,
  MapPin,
  Menu,
  X,
} from 'lucide-react';
import { useGrowth } from '../context/GrowthContext';
import { NavSection } from '../types/growth';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { id: 'audience', label: 'Audience', icon: Users },
  { id: 'experiments', label: 'Experiments & Strategy', icon: FlaskConical },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'ai', label: 'AI Growth Analyst', icon: Sparkles },
  { id: 'settings', label: 'Data & Settings', icon: Database },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeNav,
    setActiveNav,
    targets,
    dateRange,
    setDateRange,
    globalSearch,
    setGlobalSearch,
    recommendations,
    tasks,
    setSelectedCampaignId,
  } = useGrowth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const overdueCount = tasks.filter(
    (t) => t.status !== 'Completed' && t.deadline < targets.currentSnapshotDate
  ).length;
  const alertCount = recommendations.length + overdueCount;

  const handleNav = (id: NavSection) => {
    setActiveNav(id);
    if (id !== 'campaigns') setSelectedCampaignId(null);
    setMobileOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0A0A0A] text-neutral-300 select-none">
      {/* Brand */}
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-neutral-800">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-7 h-7 rounded bg-[#E62B1E] flex items-center justify-center text-white font-black text-xs tracking-tighter shrink-0">
            R×
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold text-white tracking-tight truncate">
                RISA <span className="text-[#E62B1E]">GrowthOS</span>
              </div>
              <div className="text-[10px] text-neutral-400 truncate uppercase tracking-wider">
                Attendee Command
              </div>
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 rounded hover:bg-neutral-800 text-neutral-400"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              title={collapsed ? item.label : undefined}
              className={`relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-[13px] font-medium transition-colors ${
                active
                  ? 'bg-neutral-900 text-white border border-neutral-800'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'
              }`}
            >
              {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#E62B1E]" />}
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E62B1E]' : 'text-neutral-400'}`} />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && item.id === 'ai' && (
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-[#E62B1E]/15 text-[#E62B1E] border border-[#E62B1E]/30 font-semibold">
                  LIVE
                </span>
              )}
              {!collapsed && item.id === 'tasks' && overdueCount > 0 && (
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-[#E62B1E] text-white font-mono font-semibold">
                  {overdueCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer status */}
      {!collapsed && (
        <div className="p-3 border-t border-neutral-800 text-[11px] space-y-1.5">
          <div className="flex items-center justify-between text-neutral-400">
            <span>Data Mode</span>
            <span className="px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-neutral-200 font-medium text-[10px]">
              {targets.dataMode === 'original_dataset_only' ? 'Dataset Only' : 'Dataset + Sim'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-neutral-400">
            <MapPin className="w-3 h-3 text-[#E62B1E] shrink-0" />
            <span className="truncate">{targets.city}, India • Cap {targets.venueCapacity.toLocaleString('en-IN')}</span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f7f7f7]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-neutral-800 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{SidebarContent}</div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-neutral-200 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-neutral-950 tracking-tight truncate">{targets.festivalName}</h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                  <MapPin className="w-3 h-3 text-[#E62B1E]" />
                  {targets.city}
                </span>
              </div>
              <div className="hidden md:flex items-center gap-1.5 text-[11px] text-neutral-500">
                <Calendar className="w-3 h-3" />
                <span>{targets.campaignPeriodLabel}</span>
                <span>•</span>
                <span>Snapshot: {targets.currentSnapshotDate}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Search */}
            <div className="relative hidden md:block w-56">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search campaigns, tasks..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded focus:outline-none focus:ring-2 focus:ring-[#E62B1E]/20 focus:border-[#E62B1E]"
              />
            </div>

            {/* Date Range */}
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
              className="text-xs bg-white border border-neutral-200 rounded px-2.5 py-1.5 text-neutral-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#E62B1E]/20"
            >
              <option value="all">Full Period (86d)</option>
              <option value="30d">Last 30 Days</option>
              <option value="14d">Last 14 Days</option>
              <option value="7d">Last 7 Days</option>
            </select>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-1.5 rounded border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition-colors"
                title="Alerts & Recommendations"
              >
                <Bell className="w-4 h-4" />
                {alertCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E62B1E] text-white text-[10px] font-bold flex items-center justify-center">
                    {alertCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-neutral-200 rounded-lg shadow-xl z-40 p-3 space-y-2">
                  <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                    <span className="text-xs font-bold text-neutral-900">Actionable Alerts</span>
                    <button onClick={() => setNotifOpen(false)} className="text-[11px] text-neutral-400 hover:text-neutral-700">
                      Close
                    </button>
                  </div>
                  {overdueCount > 0 && (
                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        handleNav('tasks');
                      }}
                      className="w-full text-left p-2 rounded bg-red-50 border border-red-200 text-xs hover:bg-red-100/60"
                    >
                      <div className="font-semibold text-[#E62B1E]">{overdueCount} Overdue Execution Tasks</div>
                      <div className="text-red-700 text-[11px]">Click to open Tasks & clear blockers.</div>
                    </button>
                  )}
                  {recommendations.slice(0, 3).map((rec) => (
                    <button
                      key={rec.id}
                      onClick={() => {
                        setNotifOpen(false);
                        handleNav('overview');
                      }}
                      className="w-full text-left p-2 rounded bg-neutral-50 border border-neutral-200 text-xs hover:bg-neutral-100"
                    >
                      <div className="font-medium text-neutral-900">{rec.title}</div>
                      <div className="text-neutral-500 text-[11px] mt-0.5">{rec.supportingMetric}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-neutral-200">
              <div className="w-7 h-7 rounded-full bg-[#0A0A0A] text-white text-[11px] font-bold flex items-center justify-center border border-neutral-800">
                GA
              </div>
              <div className="text-xs leading-tight hidden xl:block">
                <div className="font-semibold text-neutral-900">Growth APM</div>
                <div className="text-[10px] text-neutral-500">Bengaluru Ops</div>
              </div>
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
