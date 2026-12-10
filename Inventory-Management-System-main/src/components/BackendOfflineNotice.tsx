import { RefreshCw, ServerOff, Settings } from 'lucide-react';
import type { PageId } from '../types/inventory';

interface BackendOfflineNoticeProps {
  apiBaseUrl: string;
  errorMessage: string;
  onRetry: () => void;
  onOpenSettings: (page: PageId) => void;
}

export function BackendOfflineNotice({
  apiBaseUrl,
  errorMessage,
  onRetry,
  onOpenSettings,
}: BackendOfflineNoticeProps) {
  return (
    <div className="rounded-xl bg-white border border-amber-300 p-5 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
            <ServerOff className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-[#0F172A]">
              Java Spring Boot &amp; MySQL Backend Not Reachable
            </h3>
            <p className="text-xs text-[#475569] mt-1 leading-relaxed">
              {errorMessage}
            </p>
            <p className="text-xs font-mono text-[#0B192C] mt-1.5">
              Configured API Endpoint: {apiBaseUrl}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRetry}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B192C] text-white hover:bg-[#162E4D] transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Connection
          </button>
          <button
            type="button"
            onClick={() => onOpenSettings('settings')}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5" />
            Setup &amp; Settings
          </button>
        </div>
      </div>
    </div>
  );
}
