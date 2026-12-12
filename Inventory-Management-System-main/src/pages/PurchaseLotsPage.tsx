import { Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, stockwiseApi } from '../api/stockwiseApi';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import type { Item, PageId, PurchaseLot } from '../types/inventory';
import { formatDateShort, formatInr, formatQty, getTodayLocalDate } from '../utils/format';

interface PurchaseLotsPageProps {
  apiBaseUrl: string;
  onNavigate: (page: PageId) => void;
}

export function PurchaseLotsPage({ apiBaseUrl, onNavigate }: PurchaseLotsPageProps) {
  const [lots, setLots] = useState<PurchaseLot[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [formItemId, setFormItemId] = useState<string>('');
  const [purchaseDate, setPurchaseDate] = useState(getTodayLocalDate);
  const [purchasedQuantity, setPurchasedQuantity] = useState('10');
  const [unitPrice, setUnitPrice] = useState('30000');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const itemIdFilter =
        selectedItemId !== 'ALL' ? Number.parseInt(selectedItemId, 10) : undefined;
      const [fetchedLots, fetchedItems] = await Promise.all([
        stockwiseApi.listLots(apiBaseUrl, itemIdFilter, search),
        stockwiseApi.listItems(apiBaseUrl),
      ]);
      setLots(fetchedLots);
      setItems(fetchedItems);
      if (!formItemId && fetchedItems.length > 0) {
        setFormItemId(String(fetchedItems[0].itemId));
      }
    } catch (err) {
      setLots([]);
      setApiError(err instanceof ApiError ? err.message : 'Failed to load purchase lots.');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, selectedItemId, search, formItemId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const parsedQty = Math.max(0, Number.parseInt(purchasedQuantity || '0', 10) || 0);
  const parsedPrice = Math.max(0, Number.parseFloat(unitPrice || '0') || 0);
  const computedTotalCost = parsedQty * parsedPrice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formItemId) {
      setFormError('Select an inventory item.');
      return;
    }
    if (parsedQty <= 0) {
      setFormError('Purchased quantity must be at least 1.');
      return;
    }
    setSubmitting(true);
    try {
      await stockwiseApi.createLot(apiBaseUrl, {
        itemId: Number.parseInt(formItemId, 10),
        purchaseDate,
        purchasedQuantity: parsedQty,
        unitPurchasePrice: parsedPrice,
      });
      setShowForm(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to record purchase lot.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            Purchase Lot Management
          </h1>
          <p className="text-sm text-[#475569]">
            Record incoming stock batches with unit cost and remaining quantity tracking.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0B192C] text-white hover:bg-[#162E4D] transition-colors flex items-center gap-1.5 self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Hide Lot Form' : 'Record Purchase Lot'}
        </button>
      </div>

      {apiError && (
        <BackendOfflineNotice
          apiBaseUrl={apiBaseUrl}
          errorMessage={apiError}
          onRetry={loadData}
          onOpenSettings={onNavigate}
        />
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#CBD5E1] rounded-xl p-5 space-y-4"
        >
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            New Purchase Lot Entry
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">Item</label>
              <select
                value={formItemId}
                onChange={(e) => setFormItemId(e.target.value)}
                required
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
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Purchase Date
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Purchased Quantity
              </label>
              <input
                type="number"
                min={1}
                value={purchasedQuantity}
                onChange={(e) => setPurchasedQuantity(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm font-mono focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Unit Purchase Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm font-mono focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
            <div className="text-xs text-[#475569]">
              Total Cost Formula:{' '}
              <span className="font-mono text-[#0F172A] font-semibold">
                {formatQty(parsedQty)} × {formatInr(parsedPrice)} = {formatInr(computedTotalCost)}
              </span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#0B192C] text-white hover:bg-[#162E4D] disabled:opacity-60 self-end sm:self-auto"
            >
              {submitting ? 'Recording...' : 'Save Purchase Lot'}
            </button>
          </div>
          {formError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
              {formError}
            </div>
          )}
        </form>
      )}

      {/* Search & Item Filter */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by lot ID or item name..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>
        <select
          value={selectedItemId}
          onChange={(e) => setSelectedItemId(e.target.value)}
          aria-label="Filter lots by item"
          className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#1D4ED8]"
        >
          <option value="ALL">All Items</option>
          {items.map((item) => (
            <option key={item.itemId} value={item.itemId}>
              {item.itemName}
            </option>
          ))}
        </select>
      </div>

      {/* Lots Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B192C] text-white text-xs">
                <th className="py-3 px-4 font-semibold">Lot ID</th>
                <th className="py-3 px-4 font-semibold">Item ID</th>
                <th className="py-3 px-4 font-semibold">Item Name</th>
                <th className="py-3 px-4 font-semibold">Purchase Date</th>
                <th className="py-3 px-4 font-semibold text-right">Purchased Qty</th>
                <th className="py-3 px-4 font-semibold text-right">Unit Price</th>
                <th className="py-3 px-4 font-semibold text-right">Total Purchase Cost</th>
                <th className="py-3 px-4 font-semibold text-right">Remaining Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[#64748B]">
                    Loading purchase lots from MySQL...
                  </td>
                </tr>
              ) : lots.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[#64748B]">
                    No purchase lots found.
                  </td>
                </tr>
              ) : (
                lots.map((lot) => (
                  <tr key={lot.lotId} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B192C]">
                      LOT-{lot.lotId}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#64748B]">
                      #{lot.itemId}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0F172A]">{lot.itemName}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#475569] tabular-nums">
                      {formatDateShort(lot.purchaseDate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F172A]">
                      {formatQty(lot.purchasedQuantity)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#475569]">
                      {formatInr(lot.unitPurchasePrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                      {formatInr(lot.totalPurchaseCost)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#1D4ED8]">
                      {formatQty(lot.remainingQuantity)}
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
