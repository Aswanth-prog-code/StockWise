import { ArrowDown, ArrowRight, Play } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, stockwiseApi } from '../api/stockwiseApi';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import type { Item, PageId, ValuationMethod, ValuationResult } from '../types/inventory';
import { formatDateShort, formatInr, formatQty } from '../utils/format';

interface ValuationStructurePageProps {
  mode: ValuationMethod;
  apiBaseUrl: string;
  onNavigate: (page: PageId) => void;
}

export function ValuationStructurePage({
  mode,
  apiBaseUrl,
  onNavigate,
}: ValuationStructurePageProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [issueQty, setIssueQty] = useState<string>('18');
  const [useRemaining, setUseRemaining] = useState(false);

  const [result, setResult] = useState<ValuationResult | null>(null);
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

  const runValuation = useCallback(async () => {
    if (!selectedItemId) return;
    const id = Number.parseInt(selectedItemId, 10);
    const qty = Math.max(0, Number.parseInt(issueQty || '0', 10) || 0);
    setLoading(true);
    setApiError(null);
    try {
      const res =
        mode === 'FIFO'
          ? await stockwiseApi.evaluateFifo(apiBaseUrl, id, qty, useRemaining)
          : await stockwiseApi.evaluateLifo(apiBaseUrl, id, qty, useRemaining);
      setResult(res);
    } catch (err) {
      setResult(null);
      setApiError(err instanceof ApiError ? err.message : `Failed to run ${mode} valuation.`);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, selectedItemId, issueQty, useRemaining, mode]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    if (selectedItemId) {
      void runValuation();
    }
  }, [selectedItemId, runValuation]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          {mode === 'FIFO'
            ? 'FIFO Valuation — Java Queue Data Structure'
            : 'LIFO Valuation — Java Stack Data Structure'}
        </h1>
        <p className="text-sm text-[#475569]">
          {mode === 'FIFO'
            ? 'Arranges purchase lots chronologically in a Java Queue (LinkedList) and dequeues oldest lots first.'
            : 'Pushes purchase lots onto a Java Stack chronologically and pops newest lots from the top first.'}
        </p>
      </div>

      {apiError && (
        <BackendOfflineNotice
          apiBaseUrl={apiBaseUrl}
          errorMessage={apiError}
          onRetry={() => {
            void loadItems();
            void runValuation();
          }}
          onOpenSettings={onNavigate}
        />
      )}

      {/* Control Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runValuation();
        }}
        className="bg-white border border-[#E2E8F0] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
      >
        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-[#334155] mb-1">Select Item</label>
          <select
            value={selectedItemId}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#1D4ED8]"
          >
            {items.length === 0 ? (
              <option value="">No items available</option>
            ) : (
              items.map((item) => (
                <option key={item.itemId} value={item.itemId}>
                  #{item.itemId} — {item.itemName}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Issue Quantity to Evaluate
          </label>
          <input
            type="number"
            min={0}
            value={issueQty}
            onChange={(e) => setIssueQty(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm font-mono focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-medium text-[#334155] mb-1">Snapshot Mode</label>
          <select
            value={useRemaining ? 'REMAINING' : 'ORIGINAL'}
            onChange={(e) => setUseRemaining(e.target.value === 'REMAINING')}
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#1D4ED8]"
          >
            <option value="ORIGINAL">Original Purchase Snapshot</option>
            <option value="REMAINING">Current Remaining Stock</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={loading || !selectedItemId}
            className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-[#0B192C] text-white hover:bg-[#162E4D] disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5" />
            {loading ? 'Running...' : 'Evaluate'}
          </button>
        </div>
      </form>

      {/* Summary Metrics */}
      {result && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs text-[#475569]">Data Structure</div>
              <div className="font-mono text-sm font-bold text-[#0B192C] mt-1">
                {result.dataStructure}
              </div>
              <div className="text-xs text-[#64748B] mt-1">
                {formatQty(result.totalOriginalQuantity)} total units evaluated
              </div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs text-[#475569]">Issued Quantity</div>
              <div className="font-display text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
                {formatQty(result.requestedIssueQuantity)}
              </div>
              <div className="text-xs text-[#64748B] mt-1">Independent valuation run</div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs text-[#475569]">Total Issue Cost ({mode})</div>
              <div className="font-display text-2xl font-bold text-[#1D4ED8] tabular-nums mt-1">
                {formatInr(result.totalIssueCost)}
              </div>
              <div className="text-xs text-[#64748B] mt-1">Cost of goods issued</div>
            </div>
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs text-[#475569]">Closing Inventory Value</div>
              <div className="font-display text-2xl font-bold text-[#0B192C] tabular-nums mt-1">
                {formatInr(result.closingStockValue)}
              </div>
              <div className="text-xs text-[#64748B] mt-1 tabular-nums">
                {formatQty(result.closingStockQuantity)} units remaining
              </div>
            </div>
          </div>

          {/* Visual Queue / Stack Demonstration */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  {mode === 'FIFO'
                    ? 'Visual Java Queue Demonstration (First-In, First-Out)'
                    : 'Visual Java Stack Demonstration (Last-In, First-Out)'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {mode === 'FIFO'
                    ? 'Elements enter at REAR and are dequeued from FRONT (Oldest Purchase Lot first).'
                    : 'Elements are pushed sequentially and popped from TOP (Newest Purchase Lot first).'}
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#1D4ED8]">
                {mode === 'FIFO' ? 'FRONT (Dequeue) → REAR' : 'TOP (Pop) ↓ BOTTOM'}
              </span>
            </div>

            {mode === 'FIFO' ? (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {result.steps.map((step, idx) => (
                  <div key={step.lotId} className="flex items-center gap-3">
                    <div
                      className={`p-3.5 rounded-xl border min-w-[200px] ${
                        step.issuedQuantity > 0
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-[#F8FAFC] text-[#0F172A] border-[#CBD5E1]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono opacity-80">
                        <span>{idx === 0 ? 'HEAD · LOT-' + step.lotId : 'LOT-' + step.lotId}</span>
                        <span>{formatDateShort(step.purchaseDate)}</span>
                      </div>
                      <div className="font-mono text-sm font-bold mt-1 tabular-nums">
                        {formatInr(step.unitPrice)} / unit
                      </div>
                      <div className="text-xs mt-2 space-y-0.5 tabular-nums">
                        <div>Available: {formatQty(step.availableBeforeIssue)}</div>
                        <div>Issued: {formatQty(step.issuedQuantity)}</div>
                        <div className="font-semibold">
                          Remaining: {formatQty(step.remainingQuantity)}
                        </div>
                      </div>
                    </div>
                    {idx < result.steps.length - 1 && (
                      <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="max-w-md space-y-2.5 pt-2">
                {result.steps.map((step, idx) => (
                  <div key={step.lotId} className="space-y-2">
                    <div
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-4 ${
                        step.issuedQuantity > 0
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-[#F8FAFC] text-[#0F172A] border-[#CBD5E1]'
                      }`}
                    >
                      <div>
                        <div className="text-[11px] font-mono opacity-80">
                          {idx === 0
                            ? `TOP OF STACK · LOT-${step.lotId}`
                            : idx === result.steps.length - 1
                            ? `BOTTOM · LOT-${step.lotId}`
                            : `LOT-${step.lotId}`}
                        </div>
                        <div className="font-mono text-sm font-bold mt-0.5 tabular-nums">
                          {formatInr(step.unitPrice)} / unit · {formatDateShort(step.purchaseDate)}
                        </div>
                      </div>
                      <div className="text-right text-xs tabular-nums">
                        <div>Issued: {formatQty(step.issuedQuantity)}</div>
                        <div className="font-semibold">
                          Rem: {formatQty(step.remainingQuantity)}
                        </div>
                      </div>
                    </div>
                    {idx < result.steps.length - 1 && (
                      <div className="flex justify-center">
                        <ArrowDown className="w-4 h-4 text-[#64748B]" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Lot Step Calculation Table */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
              <h2 className="font-display text-sm font-bold text-[#0F172A]">
                {mode === 'FIFO' ? 'Queue Processing Order' : 'Stack Pop Order'} &amp; Valuation
                Breakdown
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0B192C] text-white text-xs">
                    <th className="py-3 px-4 font-semibold">Order</th>
                    <th className="py-3 px-4 font-semibold">Lot ID</th>
                    <th className="py-3 px-4 font-semibold">Purchase Date</th>
                    <th className="py-3 px-4 font-semibold text-right">Available</th>
                    <th className="py-3 px-4 font-semibold text-right">Issued Qty</th>
                    <th className="py-3 px-4 font-semibold text-right">Remaining Qty</th>
                    <th className="py-3 px-4 font-semibold text-right">Unit Price</th>
                    <th className="py-3 px-4 font-semibold text-right">Issue Cost</th>
                    <th className="py-3 px-4 font-semibold text-right">Closing Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {result.steps.map((step) => (
                    <tr key={step.lotId} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono text-xs">#{step.orderIndex}</td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B192C]">
                        LOT-{step.lotId}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#475569] tabular-nums">
                        {formatDateShort(step.purchaseDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatQty(step.availableBeforeIssue)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1D4ED8] font-semibold">
                        {formatQty(step.issuedQuantity)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {formatQty(step.remainingQuantity)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatInr(step.unitPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatInr(step.stepIssueCost)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0B192C]">
                        {formatInr(step.closingValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Execution Trace */}
          <div className="bg-[#0B192C] text-white rounded-xl p-5 space-y-2">
            <div className="text-xs font-semibold text-[#93C5FD]">
              Java {mode === 'FIFO' ? 'Queue' : 'Stack'} Execution Trace
            </div>
            <ul className="space-y-1 font-mono text-xs text-[#E2E8F0]">
              {result.algorithmTrace.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
