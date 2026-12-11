/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { GlobalFilterDrawer } from './components/GlobalFilterDrawer';
import { Footer } from './components/Footer';
import { SearchOverlay } from './components/SearchOverlay';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { PropertiesPage } from './pages/PropertiesPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { AdvertisePage } from './pages/AdvertisePage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { LegalPage } from './pages/LegalPage';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

const MapsQuotaBanner: React.FC<{ onDismiss: () => void }> = ({ onDismiss }) => (
  <div
    role="status"
    className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/40 bg-amber-950/95 px-4 py-2.5 text-xs text-amber-100 backdrop-blur-md"
  >
    <p>
      Google Maps Platform demo quota reached for this preview key.{' '}
      <a
        href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold underline text-amber-300 hover:text-white"
      >
        Switch to your own Google Cloud API key to continue using interactive maps
      </a>
      .
    </p>
    <button
      type="button"
      onClick={onDismiss}
      className="rounded-full border border-amber-400/40 px-3 py-1 text-[11px] font-semibold hover:bg-amber-900 cursor-pointer"
    >
      Dismiss
    </button>
  </div>
);

const AppRoutes: React.FC = () => {
  const { currentPath, pushToast } = useApp();
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);

    // Media & architecture photograph download protection
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'IMG' || target.closest('img') || target.closest('[data-protected="media"]'))) {
        e.preventDefault();
        pushToast('Property photographs and architecture media are copyright protected by Taqwa Realtor Ltd.', 'info');
      }
    };

    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'IMG') {
        e.preventDefault();
      }
    };

    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('dragstart', handleDragStart);

    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuota);
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('dragstart', handleDragStart);
    };
  }, [pushToast]);

  const pathname = currentPath.split('?')[0] || '/';

  let page: React.ReactNode;
  if (pathname === '/' || pathname === '') {
    page = <HomePage />;
  } else if (pathname === '/properties') {
    page = <PropertiesPage />;
  } else if (pathname.startsWith('/properties/')) {
    const slug = decodeURIComponent(pathname.replace('/properties/', '').replace(/\/$/, ''));
    page = <PropertyDetailPage slug={slug} />;
  } else if (pathname === '/advertise') {
    page = <AdvertisePage />;
  } else if (pathname === '/about') {
    page = <AboutPage />;
  } else if (pathname === '/contact') {
    page = <ContactPage />;
  } else if (pathname === '/account') {
    page = <AccountPage />;
  } else if (pathname.startsWith('/admin')) {
    page = <AdminDashboardPage />;
  } else if (pathname === '/privacy') {
    page = <LegalPage mode="privacy" />;
  } else if (pathname === '/terms') {
    page = <LegalPage mode="terms" />;
  } else {
    page = <HomePage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#18221B] overflow-x-clip">
      {quotaExceeded && <MapsQuotaBanner onDismiss={() => setQuotaExceeded(false)} />}
      <Navbar />
      <GlobalFilterDrawer />
      <main className="flex-1">{page}</main>
      <Footer />
      <SearchOverlay />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  const inner = (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );

  return (
    <ErrorBoundary>
      {MAPS_API_KEY ? (
        <APIProvider
          apiKey={MAPS_API_KEY}
          libraries={['marker']}
          language="en"
          region="BD"
        >
          {inner}
        </APIProvider>
      ) : (
        inner
      )}
    </ErrorBoundary>
  );
}
