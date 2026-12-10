import { Play } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, stockwiseApi } from '../api/stockwiseApi';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import type { Item, PageId, ValuationComparison } from '../types/inventory';
import { formatInr, formatQty } from '../utils/format';

interface ComparisonPageProps {
  apiBaseUrl: string;
  onNavigate: (page: PageId) => void;
}

export function ComparisonPage({ apiBaseUrl, onNavigate }: ComparisonPageProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [quantity, setQuantity] = useState('18');
  const [comparison, setComparison] = useState<ValuationComparison | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    setApiError(null);
    try {
      const list = await stockwiseApi.listItems(apiBaseUrl);
      setItems(list);
      if (!selectedItemId && list.length > 0) {
        setSelectedItemId(String(list[0].itemId));
      }
    } catch (err) {
      setItems([]);
      setApiError(err instanceof ApiError ? err.message : 'Failed to load items.');
    }
  }, [apiBaseUrl, selectedItemId]);

  const runComparison = useCallback(async () => {
    if (!selectedItemId) return;
    setLoading(true);
    setApiError(null);
    try {
      const res = await stockwiseApi.compareValuation(
        apiBaseUrl,
        Number.parseInt(selectedItemId, 10),
        Math.max(0, Number.parseInt(quantity || '0', 10) || 0)
      );
      setComparison(res);
    } catch (err) {
      setComparison(null);
      setApiError(err instanceof ApiError ? err.message : 'Comparison failed.');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, selectedItemId, quantity]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    if (selectedItemId) {
      void runComparison();
    }
  }, [selectedItemId, runComparison]);

  const maxBar = comparison
    ? Math.max(
        comparison.fifoResult.totalIssueCost,
        comparison.lifoResult.totalIssueCost,
        comparison.fifoResult.closingStockValue,
        comparison.lifoResult.closingStockValue,
        1
      )
    : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          FIFO vs LIFO Comparison
        </h1>
        <p className="text-sm text-[#475569]">
          Evaluates FIFO (Queue) and LIFO (Stack) independently on the exact same original purchase
          snapshot without modifying inventory.
        </p>
      </div>

      {apiError && (
        <BackendOfflineNotice
          apiBaseUrl={apiBaseUrl}
          errorMessage={apiError}
          onRetry={() => {
            void loadItems();
            void runComparison();
          }}
          onOpenSettings={onNavigate}
        />
      )}

      {/* Controls */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runComparison();
        }}
        className="bg-white border border-[#E2E8F0] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
      >
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-[#334155] mb-1">Item</label>
          <select
            value={selectedItemId}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#1D4ED8]"
          >
            {items.length === 0 ? (
              <option value="">No items loaded</option>
            ) : (
              items.map((item) => (
                <option key={item.itemId} value={item.itemId}>
                  #{item.itemId} — {item.itemName}
                </option>
              ))
            )}
          </select>
        </div>
        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Evaluated Issue Quantity
          </label>
          <input
            type="number"
            min={0}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm font-mono focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>
        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={loading || !selectedItemId}
            className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-[#0B192C] text-white hover:bg-[#162E4D] disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5" />
            {loading ? 'Comparing...' : 'Run Comparison'}
          </button>
        </div>
      </form>

      {comparison && (
        <>
          {/* 5 Comparison Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs text-[#475569]">FIFO Issue Cost</div>
              <div className="font-display text-xl font-bold text-[#1D4ED8] tabular-nums mt-1">
                {formatInr(comparison.fifoResult.totalIssueCost)}
              </div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs text-[#475569]">LIFO Issue Cost</div>
              <div className="font-display text-xl font-bold text-[#0B192C] tabular-nums mt-1">
                {formatInr(comparison.lifoResult.totalIssueCost)}
              </div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs text-[#475569]">FIFO Closing Value</div>
              <div className="font-display text-xl font-bold text-[#1D4ED8] tabular-nums mt-1">
                {formatInr(comparison.fifoResult.closingStockValue)}
              </div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs text-[#475569]">LIFO Closing Value</div>
              <div className="font-display text-xl font-bold text-[#0B192C] tabular-nums mt-1">
                {formatInr(comparison.lifoResult.closingStockValue)}
              </div>
            </div>
            <div className="bg-[#0B192C] text-white rounded-xl p-4">
              <div className="text-xs text-[#94A3B8]">Valuation Difference</div>
              <div className="font-display text-xl font-bold text-white tabular-nums mt-1">
                {formatInr(Math.abs(comparison.closingValueDifference))}
              </div>
              <div className="text-[11px] text-[#93C5FD] mt-0.5">
                FIFO − LIFO Closing Delta
              </div>
            </div>
          </div>

          {/* Comparison Chart */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Issue Cost vs Closing Inventory Value ({formatQty(comparison.evaluatedIssueQuantity)}{' '}
              units issued)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#334155]">Cost of Goods Issued</div>
                {[
                  {
                    label: 'FIFO (Queue)',
                    val: comparison.fifoResult.totalIssueCost,
                    color: 'bg-[#1D4ED8]',
                  },
                  {
                    label: 'LIFO (Stack)',
                    val: comparison.lifoResult.totalIssueCost,
                    color: 'bg-[#0B192C]',
                  },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>{bar.label}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatInr(bar.val)}
                      </span>
                    </div>
                    <div className="w-full h-3 bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${bar.color} rounded-full`}
                        style={{ width: `${Math.max(4, Math.round((bar.val / maxBar) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#334155]">
                  Closing Inventory Valuation
                </div>
                {[
                  {
                    label: 'FIFO (Queue)',
                    val: comparison.fifoResult.closingStockValue,
                    color: 'bg-[#1D4ED8]',
                  },
                  {
                    label: 'LIFO (Stack)',
                    val: comparison.lifoResult.closingStockValue,
                    color: 'bg-[#0B192C]',
                  },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>{bar.label}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatInr(bar.val)}
                      </span>
                    </div>
                    <div className="w-full h-3 bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${bar.color} rounded-full`}
                        style={{ width: `${Math.max(4, Math.round((bar.val / maxBar) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Side-by-Side Calculation Table */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
              <h2 className="font-display text-sm font-bold text-[#0F172A]">
                Detailed Calculation Summary
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#0B192C] text-white text-xs">
                    <th className="py-3 px-4 font-semibold">Metric</th>
                    <th className="py-3 px-4 font-semibold text-right">FIFO (Java Queue)</th>
                    <th className="py-3 px-4 font-semibold text-right">LIFO (Java Stack)</th>
                    <th className="py-3 px-4 font-semibold text-right">Difference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  <tr>
                    <td className="py-3 px-4 font-medium">Original Inventory Snapshot</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatQty(comparison.fifoResult.totalOriginalQuantity)} units (
                      {formatInr(comparison.fifoResult.totalOriginalCost)})
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatQty(comparison.lifoResult.totalOriginalQuantity)} units (
                      {formatInr(comparison.lifoResult.totalOriginalCost)})
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#64748B]">
                      ₹0
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium">Issued Quantity</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatQty(comparison.fifoResult.requestedIssueQuantity)} units
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatQty(comparison.lifoResult.requestedIssueQuantity)} units
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#64748B]">
                      0 units
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium">Total Issue Cost</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#1D4ED8] tabular-nums">
                      {formatInr(comparison.fifoResult.totalIssueCost)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#0B192C] tabular-nums">
                      {formatInr(comparison.lifoResult.totalIssueCost)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatInr(comparison.issueCostDifference)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium">Closing Stock Value</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#1D4ED8] tabular-nums">
                      {formatInr(comparison.fifoResult.closingStockValue)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#0B192C] tabular-nums">
                      {formatInr(comparison.lifoResult.closingStockValue)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                      {formatInr(comparison.closingValueDifference)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
