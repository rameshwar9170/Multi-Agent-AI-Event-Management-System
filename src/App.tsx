import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Layout, NavPageId } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { OverviewDashboard } from './pages/OverviewDashboard';
import { AgentCenter } from './pages/AgentCenter';
import { SharedBoard } from './pages/SharedBoard';
import { AgentWorkflow } from './pages/AgentWorkflow';
import { EventReplay } from './pages/EventReplay';
import { BudgetManagement } from './pages/BudgetManagement';
import { MarketingStudio } from './pages/MarketingStudio';
import { RegistrationManagement } from './pages/RegistrationManagement';
import { EventNight } from './pages/EventNight';
import { AnalyticsComparison } from './pages/AnalyticsComparison';
import { api } from './lib/api';

export function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [autoPlayDemo, setAutoPlayDemo] = useState(false);
  const [activePage, setActivePage] = useState<NavPageId>('overview');
  const [resetKey, setResetKey] = useState(0);

  const handleReset = async () => {
    await api.resetSimulation();
    setResetKey((k) => k + 1);
  };

  if (showLanding) {
    return (
      <LandingPage
        onLaunchDashboard={() => {
          setAutoPlayDemo(false);
          setActivePage('overview');
          setShowLanding(false);
        }}
        onWatchDemo={() => {
          setAutoPlayDemo(true);
          setActivePage('overview');
          setShowLanding(false);
        }}
      />
    );
  }

  return (
    <Layout
      activePage={activePage}
      onNavigate={(p) => {
        setAutoPlayDemo(false);
        setActivePage(p);
      }}
      onReset={handleReset}
      onBackToLanding={() => {
        setAutoPlayDemo(false);
        setShowLanding(true);
      }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={`${activePage}-${resetKey}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {activePage === 'overview' && (
            <OverviewDashboard
              onNavigate={setActivePage}
              autoPlayDemo={autoPlayDemo}
              onDemoStarted={() => setAutoPlayDemo(false)}
            />
          )}
          {activePage === 'agents' && <AgentCenter />}
          {activePage === 'board' && <SharedBoard />}
          {activePage === 'workflow' && <AgentWorkflow />}
          {activePage === 'replay' && <EventReplay />}
          {activePage === 'budget' && <BudgetManagement />}
          {activePage === 'marketing' && <MarketingStudio />}
          {activePage === 'registrations' && <RegistrationManagement />}
          {activePage === 'event-night' && <EventNight />}
          {activePage === 'analytics' && <AnalyticsComparison />}
        </motion.div>
      </AnimatePresence>
    </Layout>
  );
}

export default App;
