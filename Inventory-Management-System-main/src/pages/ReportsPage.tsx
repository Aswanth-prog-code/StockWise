import { Download, Printer } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, stockwiseApi } from '../api/stockwiseApi';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import type { Item, PageId, PurchaseLot, StockIssue, ValuationResult } from '../types/inventory';
import { formatDateShort, formatInr, formatQty } from '../utils/format';

interface ReportsPageProps {
  apiBaseUrl: string;
  onNavigate: (page: PageId) => void;
}

type ReportTab = 'inventory' | 'purchases' | 'issues' | 'fifo' | 'lifo';

export function ReportsPage({ apiBaseUrl, onNavigate }: ReportsPageProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('inventory');
  const [items, setItems] = useState<Item[]>([]);
  const [lots, setLots] = useState<PurchaseLot[]>([]);
  const [issues, setIssues] = useState<StockIssue[]>([]);
  const [fifoReports, setFifoReports] = useState<ValuationResult[]>([]);
  const [lifoReports, setLifoReports] = useState<ValuationResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const [fetchedItems, fetchedLots, fetchedIssues] = await Promise.all([
        stockwiseApi.listItems(apiBaseUrl),
        stockwiseApi.listLots(apiBaseUrl),
        stockwiseApi.listIssues(apiBaseUrl),
      ]);
      setItems(fetchedItems);
      setLots(fetchedLots);
      setIssues(fetchedIssues);

      const fifoList: ValuationResult[] = [];
      const lifoList: ValuationResult[] = [];
      for (const item of fetchedItems) {
        const itemLots = fetchedLots.filter((l) => l.itemId === item.itemId);
        const totalPurchased = itemLots.reduce((acc, l) => acc + l.purchasedQuantity, 0);
        const totalRemaining = itemLots.reduce((acc, l) => acc + l.remainingQuantity, 0);
        const issuedQty = Math.max(0, totalPurchased - totalRemaining);

        const [fifoRes, lifoRes] = await Promise.all([
          stockwiseApi.evaluateFifo(apiBaseUrl, item.itemId, issuedQty, false),
          stockwiseApi.evaluateLifo(apiBaseUrl, item.itemId, issuedQty, false),
        ]);
        fifoList.push(fifoRes);
        lifoList.push(lifoRes);
      }
      setFifoReports(fifoList);
      setLifoReports(lifoList);
    } catch (err) {
      setApiError(err instanceof ApiError ? err.message : 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleExportCsv = async () => {
    setExportError(null);
    try {
      await stockwiseApi.downloadReportCsv(apiBaseUrl, activeTab);
    } catch (err) {
      setExportError(err instanceof ApiError ? err.message : 'CSV export failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Reports &amp; Exports</h1>
          <p className="text-sm text-[#475569]">
            Generate inventory summaries, lot ledgers, and FIFO/LIFO audit reports with CSV export
            and print view.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B192C] text-white hover:bg-[#162E4D] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-lg text-xs font-semibold border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {apiError && (
        <div className="no-print">
          <BackendOfflineNotice
            apiBaseUrl={apiBaseUrl}
            errorMessage={apiError}
            onRetry={loadReports}
            onOpenSettings={onNavigate}
          />
        </div>
      )}

      {exportError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 no-print">
          {exportError}
        </div>
      )}

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white border border-[#E2E8F0] p-1.5 rounded-xl no-print">
        {(
          [
            { id: 'inventory', label: 'Inventory Summary' },
            { id: 'purchases', label: 'Purchase Report' },
            { id: 'issues', label: 'Stock Issue Report' },
            { id: 'fifo', label: 'FIFO Valuation Report' },
            { id: 'lifo', label: 'LIFO Valuation Report' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#0B192C] text-white'
                : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Report Table Content */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            {activeTab === 'inventory' && 'Inventory Summary Report'}
            {activeTab === 'purchases' && 'Purchase Lot Report'}
            {activeTab === 'issues' && 'Stock Issue Report'}
            {activeTab === 'fifo' && 'FIFO Valuation Report'}
            {activeTab === 'lifo' && 'LIFO Valuation Report'}
          </h2>
          <span className="text-xs font-mono text-[#64748B]">STOCKWISE REPORT</span>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-12 text-center text-sm text-[#64748B]">
              Generating report from MySQL...
            </div>
          ) : activeTab === 'inventory' ? (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#0B192C] text-white text-xs">
                  <th className="py-3 px-4">Item ID</th>
                  <th className="py-3 px-4">Item Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4 text-right">Available Stock</th>
                  <th className="py-3 px-4 text-right">Reorder Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748B]">
                      No data available.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.itemId}>
                      <td className="py-3 px-4 font-mono text-xs">#{item.itemId}</td>
                      <td className="py-3 px-4 font-medium">{item.itemName}</td>
                      <td className="py-3 px-4 text-xs text-[#475569]">{item.category}</td>
                      <td className="py-3 px-4 text-xs text-[#475569]">{item.unit}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {formatQty(item.availableStock)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatQty(item.reorderLevel)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : activeTab === 'purchases' ? (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#0B192C] text-white text-xs">
                  <th className="py-3 px-4">Lot ID</th>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Purchased Qty</th>
                  <th className="py-3 px-4 text-right">Unit Price</th>
                  <th className="py-3 px-4 text-right">Total Cost</th>
                  <th className="py-3 px-4 text-right">Remaining Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {lots.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#64748B]">
                      No data available.
                    </td>
                  </tr>
                ) : (
                  lots.map((l) => (
                    <tr key={l.lotId}>
                      <td className="py-3 px-4 font-mono text-xs">LOT-{l.lotId}</td>
                      <td className="py-3 px-4 font-medium">{l.itemName}</td>
                      <td className="py-3 px-4 font-mono text-xs">{formatDateShort(l.purchaseDate)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatQty(l.purchasedQuantity)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatInr(l.unitPurchasePrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {formatInr(l.totalPurchaseCost)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatQty(l.remainingQuantity)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : activeTab === 'issues' ? (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#0B192C] text-white text-xs">
                  <th className="py-3 px-4">Issue ID</th>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Issue Qty</th>
                  <th className="py-3 px-4 text-right">Total Issue Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {issues.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748B]">
                      No data available.
                    </td>
                  </tr>
                ) : (
                  issues.map((i) => (
                    <tr key={i.issueId}>
                      <td className="py-3 px-4 font-mono text-xs">ISS-{i.issueId}</td>
                      <td className="py-3 px-4 font-medium">{i.itemName}</td>
                      <td className="py-3 px-4 font-mono text-xs">{formatDateShort(i.issueDate)}</td>
                      <td className="py-3 px-4 text-xs font-semibold text-[#1D4ED8]">{i.issueMethod}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatQty(i.issueQuantity)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {formatInr(i.totalIssueCost)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#0B192C] text-white text-xs">
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Lot ID</th>
                  <th className="py-3 px-4">Purchase Date</th>
                  <th className="py-3 px-4 text-right">Issued</th>
                  <th className="py-3 px-4 text-right">Remaining</th>
                  <th className="py-3 px-4 text-right">Unit Price</th>
                  <th className="py-3 px-4 text-right">Closing Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {(activeTab === 'fifo' ? fifoReports : lifoReports).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#64748B]">
                      No valuation data available.
                    </td>
                  </tr>
                ) : (
                  (activeTab === 'fifo' ? fifoReports : lifoReports).flatMap((rep) =>
                    rep.steps.map((step) => (
                      <tr key={`${rep.itemId}-${step.lotId}`}>
                        <td className="py-3 px-4 font-medium">{rep.itemName}</td>
                        <td className="py-3 px-4 font-mono text-xs">LOT-{step.lotId}</td>
                        <td className="py-3 px-4 font-mono text-xs">
                          {formatDateShort(step.purchaseDate)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatQty(step.issuedQuantity)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatQty(step.remainingQuantity)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatInr(step.unitPrice)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                          {formatInr(step.closingValue)}
                        </td>
                      </tr>
                    ))
                  )
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
