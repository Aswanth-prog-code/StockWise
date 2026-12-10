import { ArrowUpDown, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, stockwiseApi } from '../api/stockwiseApi';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import type { PageId, TransactionRecord } from '../types/inventory';
import { formatDateShort, formatInr, formatQty } from '../utils/format';

interface TransactionsPageProps {
  apiBaseUrl: string;
  onNavigate: (page: PageId) => void;
}

export function TransactionsPage({ apiBaseUrl, onNavigate }: TransactionsPageProps) {
  const [records, setRecords] = useState<TransactionRecord[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [sortDir, setSortDir] = useState<'DESC' | 'ASC'>('DESC');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const list = await stockwiseApi.listTransactions(
        apiBaseUrl,
        search,
        typeFilter,
        methodFilter,
        sortDir
      );
      setRecords(list);
    } catch (err) {
      setRecords([]);
      setApiError(err instanceof ApiError ? err.message : 'Failed to load transaction history.');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, search, typeFilter, methodFilter, sortDir]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Transaction History</h1>
        <p className="text-sm text-[#475569]">
          Unified audit log of all incoming purchase lots and outgoing stock issues from MySQL.
        </p>
      </div>

      {apiError && (
        <BackendOfflineNotice
          apiBaseUrl={apiBaseUrl}
          errorMessage={apiError}
          onRetry={loadTransactions}
          onOpenSettings={onNavigate}
        />
      )}

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transaction ID or item name..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>
        <div className="md:col-span-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by transaction type"
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm"
          >
            <option value="ALL">All Types</option>
            <option value="PURCHASE">Purchases</option>
            <option value="ISSUE">Stock Issues</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            aria-label="Filter by method"
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm"
          >
            <option value="ALL">All Methods</option>
            <option value="FIFO">FIFO</option>
            <option value="LIFO">LIFO</option>
            <option value="N/A">Purchase (N/A)</option>
          </select>
        </div>
        <div className="md:col-span-3">
          <button
            type="button"
            onClick={() => setSortDir((prev) => (prev === 'DESC' ? 'ASC' : 'DESC'))}
            className="w-full py-2 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] flex items-center justify-center gap-1.5"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Date: {sortDir === 'DESC' ? 'Newest First' : 'Oldest First'}
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B192C] text-white text-xs">
                <th className="py-3 px-4 font-semibold">Transaction ID</th>
                <th className="py-3 px-4 font-semibold">Item Name</th>
                <th className="py-3 px-4 font-semibold">Transaction Type</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold text-right">Quantity</th>
                <th className="py-3 px-4 font-semibold">Method</th>
                <th className="py-3 px-4 font-semibold text-right">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#64748B]">
                    Loading transactions from MySQL...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#64748B]">
                    No transactions match the current filter.
                  </td>
                </tr>
              ) : (
                records.map((tx) => (
                  <tr key={tx.transactionId} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B192C]">
                      {tx.transactionId}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0F172A]">{tx.itemName}</td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          tx.transactionType === 'PURCHASE' ? 'text-emerald-700' : 'text-[#1D4ED8]'
                        }
                      >
                        {tx.transactionType}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#475569] tabular-nums">
                      {formatDateShort(tx.transactionDate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatQty(tx.quantity)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#475569]">{tx.method}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#0F172A]">
                      {formatInr(tx.totalCost)}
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
