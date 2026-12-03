import React from 'react';
import { MotionConfig } from 'framer-motion';
import { DashboardPage } from './components/DashboardPage';
import { LandingPage } from './components/LandingPage';
import { useAppRouter } from './router';

export const App: React.FC = () => {
  const { route, tab, navigate, setDashboardTab } = useAppRouter();

  return (
    <MotionConfig reducedMotion="user">
      {route === 'landing' ? (
        <LandingPage onOpenDashboard={(targetTab = 'careplan') => navigate('dashboard', targetTab)} />
      ) : (
        <DashboardPage
          activeTab={tab}
          onSelectTab={setDashboardTab}
          onGoHome={() => navigate('landing')}
        />
      )}
    </MotionConfig>
  );
};

export default App;
