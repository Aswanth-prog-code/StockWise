import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  FileSpreadsheet,
  History,
  Layers,
  LayoutDashboard,
  Package,
  PackageMinus,
  PackagePlus,
  Settings,
  X,
} from 'lucide-react';
import type { PageId } from '../types/inventory';

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'items', label: 'Item Management', icon: Boxes },
  { id: 'lots', label: 'Purchase Lot Management', icon: PackagePlus },
  { id: 'issues', label: 'Stock Issue Management', icon: PackageMinus },
  { id: 'fifo', label: 'FIFO Valuation', icon: Layers },
  { id: 'lifo', label: 'LIFO Valuation', icon: BarChart3 },
  { id: 'comparison', label: 'FIFO vs LIFO Comparison', icon: ArrowLeftRight },
  { id: 'transactions', label: 'Transaction History', icon: History },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex flex-col h-full bg-[#0B192C] text-white border-r border-[#1E3A5F]">
      {/* Brand Lockup */}
      <div className="px-5 py-5 border-b border-[#1E3A5F] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#1D4ED8] flex items-center justify-center shrink-0">
            <Package className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-base font-bold tracking-tight text-white truncate">
              STOCKWISE
            </div>
            <div className="text-[11px] text-[#94A3B8] truncate">
              Inventory Valuation System
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-[#CBD5E1] hover:bg-[#162E4D] hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 10 Navigation Items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectPage(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 text-left ${
                isActive
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-[#CBD5E1] hover:bg-[#162E4D] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Architecture Footer */}
      <div className="px-5 py-4 border-t border-[#1E3A5F] text-[11px] text-[#94A3B8] space-y-0.5">
        <div className="font-medium text-[#E2E8F0]">Java Spring Boot · JDBC · MySQL</div>
        <div>FIFO Queue &amp; LIFO Stack Engine</div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 min-h-screen sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{navContent}</aside>
        </div>
      )}
    </>
  );
}
