import { useCallback, useEffect, useState } from 'react';

export type AppRoute = 'landing' | 'dashboard';
export type DashboardTab = 'careplan' | 'timetable' | 'fridge' | 'eval';

export interface RouteState {
  route: AppRoute;
  tab: DashboardTab;
}

const VALID_TABS: DashboardTab[] = ['careplan', 'timetable', 'fridge', 'eval'];

function parseLocation(): RouteState {
  if (typeof window === 'undefined') {
    return { route: 'landing', tab: 'careplan' };
  }
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab') as DashboardTab | null;
  const tab: DashboardTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'careplan';

  if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
    return { route: 'dashboard', tab };
  }
  return { route: 'landing', tab };
}

export function useAppRouter() {
  const [state, setState] = useState<RouteState>(() => parseLocation());

  useEffect(() => {
    const onPopState = () => {
      setState(parseLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((route: AppRoute, tab: DashboardTab = 'careplan') => {
    const targetUrl =
      route === 'landing'
        ? '/'
        : tab === 'careplan'
        ? '/dashboard'
        : `/dashboard?tab=${tab}`;

    if (window.location.pathname + window.location.search !== targetUrl) {
      window.history.pushState({}, '', targetUrl);
    }
    setState({ route, tab });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const setDashboardTab = useCallback((tab: DashboardTab) => {
    const targetUrl = tab === 'careplan' ? '/dashboard' : `/dashboard?tab=${tab}`;
    if (window.location.pathname + window.location.search !== targetUrl) {
      window.history.replaceState({}, '', targetUrl);
    }
    setState((prev) => ({ ...prev, route: 'dashboard', tab }));
  }, []);

  return {
    route: state.route,
    tab: state.tab,
    navigate,
    setDashboardTab,
  };
}
