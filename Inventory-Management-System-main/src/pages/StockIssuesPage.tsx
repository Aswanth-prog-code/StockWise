import { CheckCircle2, PackageMinus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, stockwiseApi } from '../api/stockwiseApi';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import type { Item, PageId, StockIssue, ValuationMethod } from '../types/inventory';
import { formatDateShort, formatInr, formatQty, getTodayLocalDate } from '../utils/format';

interface StockIssuesPageProps {
  apiBaseUrl: string;
  onNavigate: (page: PageId) => void;
}

export function StockIssuesPage({ apiBaseUrl, onNavigate }: StockIssuesPageProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [issues, setIssues] = useState<StockIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [itemId, setItemId] = useState('');
  const [issueDate, setIssueDate] = useState(getTodayLocalDate);
  const [issueQuantity, setIssueQuantity] = useState('18');
  const [issueMethod, setIssueMethod] = useState<ValuationMethod>('FIFO');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lastCreatedIssue, setLastCreatedIssue] = useState<StockIssue | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const [fetchedItems, fetchedIssues] = await Promise.all([
        stockwiseApi.listItems(apiBaseUrl),
        stockwiseApi.listIssues(apiBaseUrl),
      ]);
      setItems(fetchedItems);
      setIssues(fetchedIssues);
      if (!itemId && fetchedItems.length > 0) {
        setItemId(String(fetchedItems[0].itemId));
      }
    } catch (err) {
      setIssues([]);
      setApiError(err instanceof ApiError ? err.message : 'Failed to load stock issues.');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, itemId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedItem = items.find((i) => String(i.itemId) === itemId);
  const parsedQty = Number.parseInt(issueQuantity || '0', 10) || 0;

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setLastCreatedIssue(null);

    if (!selectedItem) {
      setFormError('Select a valid item.');
      return;
    }
    if (parsedQty <= 0) {
      setFormError('Issue quantity must be greater than zero.');
      return;
    }
    if (parsedQty > selectedItem.availableStock) {
      setFormError(
        `Invalid quantity: requested ${parsedQty}, but only ${selectedItem.availableStock} ${selectedItem.unit} are available.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await stockwiseApi.createIssue(apiBaseUrl, {
        itemId: selectedItem.itemId,
        issueDate,
        issueQuantity: parsedQty,
        issueMethod,
      });
      setLastCreatedIssue(created);
      await loadData();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Stock issue failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Stock Issue Management</h1>
        <p className="text-sm text-[#475569]">
          Issue inventory atomically through JDBC transactions using Java Queue (FIFO) or Stack
          (LIFO).
        </p>
      </div>

      {apiError && (
        <BackendOfflineNotice
          apiBaseUrl={apiBaseUrl}
          errorMessage={apiError}
          onRetry={loadData}
          onOpenSettings={onNavigate}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stock Issue Form */}
        <form
          onSubmit={handleIssueSubmit}
          className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <PackageMinus className="w-4 h-4 text-[#0B192C]" />
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Issue Stock Form
            </h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">Item</label>
            <select
              value={itemId}
              onChange={(e) => {
                setItemId(e.target.value);
                setFormError(null);
              }}
              required
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#1D4ED8]"
            >
              {items.length === 0 ? (
                <option value="">No items loaded</option>
              ) : (
                items.map((item) => (
                  <option key={item.itemId} value={item.itemId}>
                    #{item.itemId} — {item.itemName} (Available: {item.availableStock})
                  </option>
                ))
              )}
            </select>
            {selectedItem && (
              <div className="text-xs text-[#475569] mt-1 tabular-nums">
                Available Stock:{' '}
                <strong className="font-mono text-[#0B192C]">
                  {formatQty(selectedItem.availableStock)} {selectedItem.unit}
                </strong>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">Issue Date</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Issue Quantity
              </label>
              <input
                type="number"
                min={1}
                value={issueQuantity}
                onChange={(e) => {
                  setIssueQuantity(e.target.value);
                  setFormError(null);
                }}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm font-mono focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1.5">
              Issue Method
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['FIFO', 'LIFO'] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setIssueMethod(method)}
                  className={`py-2.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                    issueMethod === method
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {method === 'FIFO' ? 'FIFO (Java Queue)' : 'LIFO (Java Stack)'}
                </button>
              ))}
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !selectedItem}
            className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Executing JDBC Transaction...' : 'Confirm & Save Stock Issue'}
          </button>
        </form>

        {/* Consumed Lots Breakdown Card */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Lot Consumption Breakdown
          </h2>
          {lastCreatedIssue ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-emerald-950">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Issue <strong>ISS-{lastCreatedIssue.issueId}</strong> saved via{' '}
                    <strong>{lastCreatedIssue.issueMethod}</strong>.
                  </span>
                </div>
                <span className="font-mono font-bold text-emerald-900 tabular-nums">
                  Total Cost: {formatInr(lastCreatedIssue.totalIssueCost)}
                </span>
              </div>

              <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                      <th className="py-2.5 px-3 font-semibold">Consumed Lot</th>
                      <th className="py-2.5 px-3 font-semibold">Purchase Date</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Issued Qty</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Unit Price</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Subtotal Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {lastCreatedIssue.details.map((d) => (
                      <tr key={d.detailId}>
                        <td className="py-2.5 px-3 font-mono font-semibold text-[#0B192C]">
                          LOT-{d.lotId}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[#475569]">
                          {formatDateShort(d.lotPurchaseDate)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatQty(d.issuedQuantity)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatInr(d.unitPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                          {formatInr(d.subtotalCost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-[#64748B] border border-dashed border-[#E2E8F0] rounded-lg">
              Submit a stock issue on the left to view the exact purchase lots consumed and total
              issue cost committed to MySQL.
            </div>
          )}
        </div>
      </div>

      {/* Issue History Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-[#0F172A]">Stock Issue History</h2>
          <span className="text-xs text-[#64748B] tabular-nums">{issues.length} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B192C] text-white text-xs">
                <th className="py-3 px-4 font-semibold">Issue ID</th>
                <th className="py-3 px-4 font-semibold">Item</th>
                <th className="py-3 px-4 font-semibold">Issue Date</th>
                <th className="py-3 px-4 font-semibold">Method</th>
                <th className="py-3 px-4 font-semibold text-right">Issue Qty</th>
                <th className="py-3 px-4 font-semibold">Consumed Lots</th>
                <th className="py-3 px-4 font-semibold text-right">Total Issue Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#64748B]">
                    Loading stock issues from MySQL...
                  </td>
                </tr>
              ) : issues.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#64748B]">
                    No stock issues recorded yet.
                  </td>
                </tr>
              ) : (
                issues.map((issue) => (
                  <tr key={issue.issueId} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B192C]">
                      ISS-{issue.issueId}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0F172A]">{issue.itemName}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#475569] tabular-nums">
                      {formatDateShort(issue.issueDate)}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#1D4ED8]">
                      {issue.issueMethod}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatQty(issue.issueQuantity)}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#475569]">
                      {issue.details
                        .map((d) => `LOT-${d.lotId} (${d.issuedQuantity}u)`)
                        .join(', ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#0F172A]">
                      {formatInr(issue.totalIssueCost)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
