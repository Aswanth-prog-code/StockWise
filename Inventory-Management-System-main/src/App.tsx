/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { Menu, Settings } from 'lucide-react';
import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ComparisonPage } from './pages/ComparisonPage';
import { DashboardPage } from './pages/DashboardPage';
import { ItemsPage } from './pages/ItemsPage';
import { PurchaseLotsPage } from './pages/PurchaseLotsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StockIssuesPage } from './pages/StockIssuesPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { ValuationStructurePage } from './pages/ValuationStructurePage';
import type { PageId } from './types/inventory';

const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() ||
  (import.meta.env.DEV ? 'http://localhost:8080/api' : '');

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  items: 'Item Management',
  lots: 'Purchase Lot Management',
  issues: 'Stock Issue Management',
  fifo: 'FIFO Valuation',
  lifo: 'LIFO Valuation',
  comparison: 'FIFO vs LIFO Comparison',
  transactions: 'Transaction History',
  reports: 'Reports',
  settings: 'Settings',
};

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(DEFAULT_API_BASE_URL);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Enterprise Top Header */}
        <header className="bg-white border-b border-[#E2E8F0] px-4 sm:px-6 py-3.5 sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation sidebar"
              className="lg:hidden p-2 rounded-lg text-[#0B192C] hover:bg-[#F1F5F9]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-[#64748B] truncate">
                STOCKWISE · Smart Inventory Valuation &amp; Stock Management
              </div>
              <div className="font-display text-sm font-bold text-[#0B192C] truncate">
                {PAGE_TITLES[activePage]}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5 text-[#0B192C]" />
            <span>API Config</span>
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage apiBaseUrl={apiBaseUrl} onNavigate={setActivePage} />
          )}
          {activePage === 'items' && (
            <ItemsPage apiBaseUrl={apiBaseUrl} onNavigate={setActivePage} />
          )}
          {activePage === 'lots' && (
            <PurchaseLotsPage apiBaseUrl={apiBaseUrl} onNavigate={setActivePage} />
          )}
          {activePage === 'issues' && (
            <StockIssuesPage apiBaseUrl={apiBaseUrl} onNavigate={setActivePage} />
          )}
          {activePage === 'fifo' && (
            <ValuationStructurePage
              mode="FIFO"
              apiBaseUrl={apiBaseUrl}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'lifo' && (
            <ValuationStructurePage
              mode="LIFO"
              apiBaseUrl={apiBaseUrl}
              onNavigate={setActivePage}
            />
          )}
          {activePage === 'comparison' && (
            <ComparisonPage apiBaseUrl={apiBaseUrl} onNavigate={setActivePage} />
          )}
          {activePage === 'transactions' && (
            <TransactionsPage apiBaseUrl={apiBaseUrl} onNavigate={setActivePage} />
          )}
          {activePage === 'reports' && (
            <ReportsPage apiBaseUrl={apiBaseUrl} onNavigate={setActivePage} />
          )}
          {activePage === 'settings' && (
            <SettingsPage
              apiBaseUrl={apiBaseUrl}
              onUpdateApiBaseUrl={(url) => setApiBaseUrl(url)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
