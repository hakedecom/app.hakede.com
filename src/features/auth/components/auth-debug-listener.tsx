'use client';

import { useAuth } from '@clerk/nextjs';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

type LifecycleEvent =
  | 'mount'
  | 'pagehide'
  | 'beforeunload'
  | 'error'
  | 'unhandledrejection'
  | 'location-reload'
  | 'history-navigation';

function reportLifecycleEvent(
  event: LifecycleEvent,
  navigationType: string,
  isPersisted = false,
  errorName?: string
) {
  if (process.env.NODE_ENV !== 'development') return;

  void fetch('/api/debug/auth-navigation', {
    method: 'POST',
    keepalive: true,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ event, navigationType, isPersisted, errorName })
  });
}

/** Development-only state trace for diagnosing Clerk navigation loops. */
export function AuthDebugListener() {
  const pathname = usePathname();
  const { isLoaded: isAuthLoaded, isSignedIn, orgId } = useAuth();

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    console.warn('[AuthDebug] client state', {
      pathname,
      isAuthLoaded,
      isSignedIn: Boolean(isSignedIn),
      hasActiveOrganization: Boolean(orgId)
    });
  }, [isAuthLoaded, isSignedIn, orgId, pathname]);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const navigationType = navigation?.type ?? 'navigate';
    const onPageHide = (event: PageTransitionEvent) =>
      reportLifecycleEvent('pagehide', navigationType, event.persisted);
    const onBeforeUnload = () => reportLifecycleEvent('beforeunload', navigationType);
    const onError = (event: ErrorEvent) =>
      reportLifecycleEvent('error', navigationType, false, event.error?.name ?? 'Error');
    const onUnhandledRejection = (event: PromiseRejectionEvent) =>
      reportLifecycleEvent(
        'unhandledrejection',
        navigationType,
        false,
        event.reason instanceof Error ? event.reason.name : 'UnknownRejection'
      );
    const history = window.history;
    const originalGo = history.go.bind(history);
    const originalBack = history.back.bind(history);
    const originalForward = history.forward.bind(history);

    history.go = (...args) => {
      reportLifecycleEvent('history-navigation', navigationType, false, 'go');
      return originalGo(...args);
    };
    history.back = () => {
      reportLifecycleEvent('history-navigation', navigationType, false, 'back');
      return originalBack();
    };
    history.forward = () => {
      reportLifecycleEvent('history-navigation', navigationType, false, 'forward');
      return originalForward();
    };

    const locationPrototype = Object.getPrototypeOf(window.location) as Location;
    const originalReload = locationPrototype.reload;

    try {
      locationPrototype.reload = function reload() {
        reportLifecycleEvent('location-reload', navigationType);
        return originalReload.call(this);
      };
    } catch {
      // Some browsers prevent replacing Location methods.
    }

    reportLifecycleEvent('mount', navigationType);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    return () => {
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      history.go = originalGo;
      history.back = originalBack;
      history.forward = originalForward;
      try {
        locationPrototype.reload = originalReload;
      } catch {
        // See the corresponding assignment above.
      }
    };
  }, []);

  return null;
}
