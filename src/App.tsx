import React from 'react';
import { GrowthProvider, useGrowth } from './context/GrowthContext';
import { AppShell } from './layouts/AppShell';
import { OverviewPage } from './pages/OverviewPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { AudiencePage } from './pages/AudiencePage';
import { ExperimentsPage } from './pages/ExperimentsPage';
import { TasksPage } from './pages/TasksPage';
import { AIAnalystPage } from './pages/AIAnalystPage';
import { DataSettingsPage } from './pages/DataSettingsPage';
import { ToastContainer } from './components/ui';

const ActiveView: React.FC = () => {
  const { activeNav } = useGrowth();

  switch (activeNav) {
    case 'overview':
      return <OverviewPage />;
    case 'campaigns':
      return <CampaignsPage />;
    case 'audience':
      return <AudiencePage />;
    case 'experiments':
      return <ExperimentsPage />;
    case 'tasks':
      return <TasksPage />;
    case 'ai':
      return <AIAnalystPage />;
    case 'settings':
      return <DataSettingsPage />;
    default:
      return <OverviewPage />;
  }
};

export function App() {
  return (
    <GrowthProvider>
      <AppShell>
        <ActiveView />
      </AppShell>
      <ToastContainer />
    </GrowthProvider>
  );
}

export default App;
