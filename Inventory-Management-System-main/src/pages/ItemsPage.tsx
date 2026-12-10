import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, stockwiseApi } from '../api/stockwiseApi';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import type { Item, ItemRequest, PageId } from '../types/inventory';
import { formatDateShort, formatQty } from '../utils/format';

interface ItemsPageProps {
  apiBaseUrl: string;
  onNavigate: (page: PageId) => void;
}

const EMPTY_FORM: ItemRequest = {
  itemName: '',
  category: '',
  description: '',
  unit: 'Units',
  reorderLevel: 10,
};

export function ItemsPage({ apiBaseUrl, onNavigate }: ItemsPageProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ItemRequest>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [viewingItem, setViewingItem] = useState<Item | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const [fetchedItems, fetchedCategories] = await Promise.all([
        stockwiseApi.listItems(apiBaseUrl, search, categoryFilter),
        stockwiseApi.listCategories(apiBaseUrl),
      ]);
      setItems(fetchedItems);
      setCategories(fetchedCategories);
    } catch (err) {
      setItems([]);
      setApiError(err instanceof ApiError ? err.message : 'Failed to load items.');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, search, categoryFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setActionError(null);
    setModalMode('create');
  };

  const openEditModal = (item: Item) => {
    setForm({
      itemName: item.itemName,
      category: item.category,
      description: item.description ?? '',
      unit: item.unit,
      reorderLevel: item.reorderLevel ?? 10,
    });
    setEditingId(item.itemId);
    setActionError(null);
    setModalMode('edit');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setActionError(null);
    try {
      if (modalMode === 'edit' && editingId !== null) {
        await stockwiseApi.updateItem(apiBaseUrl, editingId, form);
      } else {
        await stockwiseApi.createItem(apiBaseUrl, form);
      }
      setModalMode(null);
      await loadData();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: Item) => {
    setActionError(null);
    try {
      await stockwiseApi.deleteItem(apiBaseUrl, item.itemId);
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'Cannot delete item because purchase lots or issues reference it.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Item Management</h1>
          <p className="text-sm text-[#475569]">
            Create, edit, search, and categorize inventory master records stored in MySQL.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0B192C] text-white hover:bg-[#162E4D] transition-colors flex items-center gap-1.5 self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add New Item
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

      {actionError && !modalMode && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
          {actionError}
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by item name, category, or description..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
        >
          <option value="ALL">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Items Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B192C] text-white text-xs">
                <th className="py-3 px-4 font-semibold">Item ID</th>
                <th className="py-3 px-4 font-semibold">Item Name</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Unit</th>
                <th className="py-3 px-4 font-semibold text-right">Available Stock</th>
                <th className="py-3 px-4 font-semibold">Created Date</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#64748B]">
                    Loading items from MySQL...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#64748B]">
                    No inventory items found.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.itemId} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-[#475569]">
                      #{item.itemId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#0F172A]">{item.itemName}</div>
                      {item.description && (
                        <div className="text-xs text-[#64748B] truncate max-w-xs">
                          {item.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#475569]">{item.category}</td>
                    <td className="py-3 px-4 text-xs text-[#475569]">{item.unit}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#0F172A] tabular-nums">
                      {formatQty(item.availableStock)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#475569] tabular-nums">
                      {formatDateShort(item.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingItem(item)}
                          title="View Details"
                          className="p-1.5 rounded-md text-[#475569] hover:text-[#0B192C] hover:bg-[#F1F5F9]"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Edit Item"
                          className="p-1.5 rounded-md text-[#1D4ED8] hover:bg-blue-50"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          title="Delete Item"
                          className="p-1.5 rounded-md text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                {modalMode === 'edit' ? 'Edit Inventory Item' : 'Add New Item'}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  value={form.itemName}
                  onChange={(e) => setForm((f) => ({ ...f, itemName: e.target.value }))}
                  placeholder="e.g. Laptop"
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    required
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    placeholder="Computing Hardware"
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Unit</label>
                  <input
                    type="text"
                    required
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="Units"
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Reorder Alert Threshold
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.reorderLevel}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      reorderLevel: Math.max(0, Number.parseInt(e.target.value || '0', 10)),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm font-mono focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Optional technical specification..."
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              {actionError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
                  {actionError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B192C] text-white hover:bg-[#162E4D] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : modalMode === 'edit' ? 'Update Item' : 'Save Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Item Details Modal */}
      {viewingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <div className="text-xs font-mono text-[#64748B]">Item #{viewingItem.itemId}</div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  {viewingItem.itemName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#64748B]">Category</dt>
                <dd className="font-semibold text-[#0F172A] mt-0.5">{viewingItem.category}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Unit</dt>
                <dd className="font-semibold text-[#0F172A] mt-0.5">{viewingItem.unit}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Available Stock</dt>
                <dd className="font-mono font-bold text-[#0B192C] mt-0.5 tabular-nums">
                  {formatQty(viewingItem.availableStock)} {viewingItem.unit}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Created Date</dt>
                <dd className="font-mono text-[#0F172A] mt-0.5 tabular-nums">
                  {formatDateShort(viewingItem.createdAt)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#64748B]">Description</dt>
                <dd className="text-[#334155] mt-0.5 leading-relaxed">
                  {viewingItem.description || 'No description provided.'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
