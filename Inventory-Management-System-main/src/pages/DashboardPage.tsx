import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Layers,
  PackageCheck,
  PackageMinus,
  PackagePlus,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, stockwiseApi } from '../api/stockwiseApi';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import type { DashboardSummary, PageId } from '../types/inventory';
import { formatDateShort, formatInr, formatQty } from '../utils/format';

interface DashboardPageProps {
  apiBaseUrl: string;
  onNavigate: (page: PageId) => void;
}

export function DashboardPage({ apiBaseUrl, onNavigate }: DashboardPageProps) {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await stockwiseApi.getDashboard(apiBaseUrl);
      setData(summary);
    } catch (err) {
      setData(null);
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const maxDistQty = data
    ? Math.max(...data.itemDistribution.map((d) => d.availableQuantity), 1)
    : 1;

  const maxValAmount = data
    ? Math.max(
        ...data.itemValuations.flatMap((v) => [v.fifoValue, v.lifoValue]),
        1
      )
    : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Dashboard Overview</h1>
          <p className="text-sm text-[#475569]">
            Live inventory totals, valuation metrics, and warehouse activity from MySQL via JDBC.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('lots')}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B192C] text-white hover:bg-[#162E4D] transition-colors whitespace-nowrap"
          >
            + Add Purchase Lot
          </button>
          <button
            type="button"
            onClick={() => onNavigate('issues')}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap"
          >
            Issue Stock
          </button>
        </div>
      </div>

      {error && (
        <BackendOfflineNotice
          apiBaseUrl={apiBaseUrl}
          errorMessage={error}
          onRetry={loadDashboard}
          onOpenSettings={onNavigate}
        />
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {[
          {
            label: 'Total Inventory Items',
            value: data ? formatQty(data.totalItems) : loading ? '...' : '—',
            sub: 'Active catalog SKUs',
            icon: Boxes,
          },
          {
            label: 'Total Available Stock',
            value: data ? formatQty(data.totalAvailableStock) : loading ? '...' : '—',
            sub: 'Remaining units across lots',
            icon: PackageCheck,
          },
          {
            label: 'Total Purchase Lots',
            value: data ? formatQty(data.totalPurchaseLots) : loading ? '...' : '—',
            sub: 'Recorded incoming batches',
            icon: PackagePlus,
          },
          {
            label: 'Total Stock Issues',
            value: data ? formatQty(data.totalStockIssues) : loading ? '...' : '—',
            sub: 'Executed FIFO/LIFO issues',
            icon: PackageMinus,
          },
          {
            label: 'FIFO Closing Stock Value',
            value: data ? formatInr(data.fifoClosingStockValue) : loading ? '...' : '—',
            sub: 'Queue-based asset valuation',
            icon: Layers,
          },
          {
            label: 'LIFO Closing Stock Value',
            value: data ? formatInr(data.lifoClosingStockValue) : loading ? '...' : '—',
            sub: 'Stack-based asset valuation',
            icon: ArrowUpRight,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-start justify-between gap-4"
            >
              <div>
                <div className="text-xs font-medium text-[#475569]">{kpi.label}</div>
                <div className="font-display text-2xl font-bold text-[#0F172A] tabular-nums mt-1.5">
                  {kpi.value}
                </div>
                <div className="text-xs text-[#64748B] mt-1">{kpi.sub}</div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#0B192C]/5 border border-[#E2E8F0] text-[#0B192C] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inventory Distribution Chart */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Inventory Distribution by Item
            </h2>
            <p className="text-xs text-[#64748B]">Available unit quantity per tracked item</p>
          </div>
          {!data || data.itemDistribution.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#64748B] border border-dashed border-[#E2E8F0] rounded-lg">
              {loading
                ? 'Loading distribution from MySQL...'
                : 'No inventory distribution available until backend is connected.'}
            </div>
          ) : (
            <div className="space-y-3">
              {data.itemDistribution.map((item) => {
                const pct = Math.max(4, Math.round((item.availableQuantity / maxDistQty) * 100));
                return (
                  <div key={item.itemId} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#0F172A]">
                        {item.itemName}{' '}
                        <span className="text-[#64748B]">· {item.category}</span>
                      </span>
                      <span className="font-mono font-semibold text-[#0B192C] tabular-nums">
                        {formatQty(item.availableQuantity)} units
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0B192C] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* FIFO vs LIFO Valuation Comparison Chart */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                FIFO vs LIFO Valuation Comparison
              </h2>
              <p className="text-xs text-[#64748B]">Closing stock value by methodology</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-[#0F172A]">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1D4ED8] inline-block" /> FIFO
              </span>
              <span className="flex items-center gap-1.5 text-[#0F172A]">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0B192C] inline-block" /> LIFO
              </span>
            </div>
          </div>

          {!data || data.itemValuations.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#64748B] border border-dashed border-[#E2E8F0] rounded-lg">
              {loading
                ? 'Loading valuation comparison from MySQL...'
                : 'No valuation comparison available until backend is connected.'}
            </div>
          ) : (
            <div className="space-y-4">
              {data.itemValuations.map((row) => {
                const fifoPct = Math.max(4, Math.round((row.fifoValue / maxValAmount) * 100));
                const lifoPct = Math.max(4, Math.round((row.lifoValue / maxValAmount) * 100));
                return (
                  <div key={row.itemId} className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#0F172A]">{row.itemName}</div>
                    <div className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-2 text-[#475569]">FIFO</span>
                      <div className="col-span-7 h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1D4ED8] rounded-full"
                          style={{ width: `${fifoPct}%` }}
                        />
                      </div>
                      <span className="col-span-3 text-right font-mono tabular-nums text-[#0F172A]">
                        {formatInr(row.fifoValue)}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-2 text-[#475569]">LIFO</span>
                      <div className="col-span-7 h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0B192C] rounded-full"
                          style={{ width: `${lifoPct}%` }}
                        />
                      </div>
                      <span className="col-span-3 text-right font-mono tabular-nums text-[#0F172A]">
                        {formatInr(row.lifoValue)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Recent Activity & Low-Stock Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Purchase Activity */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">
              Recent Purchase Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('lots')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              View All
            </button>
          </div>
          {!data || data.recentPurchases.length === 0 ? (
            <p className="text-xs text-[#64748B] py-6 text-center">
              No recent purchase lots recorded.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {data.recentPurchases.map((lot) => (
                <div key={lot.lotId} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <div className="truncate">
                      <span className="font-semibold text-[#0F172A]">{lot.itemName}</span>
                      <span className="text-[#64748B]"> · Lot #{lot.lotId}</span>
                      <div className="text-[11px] text-[#64748B]">
                        {formatDateShort(lot.purchaseDate)} · {formatQty(lot.purchasedQuantity)} units
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-semibold text-[#0F172A] tabular-nums shrink-0">
                    {formatInr(lot.totalPurchaseCost)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Stock Issue Activity */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">
              Recent Stock Issue Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('issues')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              View All
            </button>
          </div>
          {!data || data.recentIssues.length === 0 ? (
            <p className="text-xs text-[#64748B] py-6 text-center">
              No recent stock issues recorded.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {data.recentIssues.map((issue) => (
                <div key={issue.issueId} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    <div className="truncate">
                      <span className="font-semibold text-[#0F172A]">{issue.itemName}</span>
                      <span className="text-[#64748B]"> · {issue.issueMethod}</span>
                      <div className="text-[11px] text-[#64748B]">
                        {formatDateShort(issue.issueDate)} · {formatQty(issue.issueQuantity)} units
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-semibold text-[#0F172A] tabular-nums shrink-0">
                    {formatInr(issue.totalIssueCost)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low-Stock Alerts */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">Low-Stock Alerts</h2>
            <button
              type="button"
              onClick={() => onNavigate('items')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Manage Items
            </button>
          </div>
          {!data ? (
            <p className="text-xs text-[#64748B] py-6 text-center">
              Alerts load when connected to MySQL.
            </p>
          ) : data.lowStockAlerts.length === 0 ? (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              All inventory items are above their configured reorder threshold.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.lowStockAlerts.map((item) => (
                <div
                  key={item.itemId}
                  className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                    <div>
                      <div className="font-semibold text-red-950">{item.itemName}</div>
                      <div className="text-red-800">
                        Reorder level: {formatQty(item.reorderLevel)} {item.unit}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-red-900 tabular-nums">
                    {formatQty(item.availableStock)} left
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
