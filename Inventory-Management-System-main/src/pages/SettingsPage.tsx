import { CheckCircle2, Database, RefreshCw, Server, Terminal } from 'lucide-react';
import { useState } from 'react';
import { ApiError, normalizeApiBaseUrl, stockwiseApi } from '../api/stockwiseApi';
import type { HealthResponse } from '../types/inventory';

interface SettingsPageProps {
  apiBaseUrl: string;
  onUpdateApiBaseUrl: (url: string) => void;
}

export function SettingsPage({ apiBaseUrl, onUpdateApiBaseUrl }: SettingsPageProps) {
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError(null);
    setHealth(null);
    setHealthError(null);

    let normalized: string;
    try {
      normalized = normalizeApiBaseUrl(urlInput);
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : 'Invalid URL.');
      return;
    }

    onUpdateApiBaseUrl(normalized);
    setChecking(true);
    try {
      const res = await stockwiseApi.checkHealth(normalized);
      setHealth(res);
    } catch (err) {
      setHealthError(
        err instanceof ApiError
          ? err.message
          : 'Failed to connect to Spring Boot JDBC health endpoint.'
      );
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          Settings &amp; System Architecture
        </h1>
        <p className="text-sm text-[#475569]">
          Configure the Spring Boot REST API endpoint, test live JDBC connectivity, and review local
          MySQL setup commands.
        </p>
      </div>

      {/* API Endpoint & Live JDBC Health Test */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Server className="w-5 h-5 text-[#0B192C]" />
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Java Spring Boot API Connection
          </h2>
        </div>

        <form onSubmit={handleSaveAndTest} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://your-backend.onrender.com/api"
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] font-mono text-sm focus:outline-none focus:border-[#1D4ED8]"
          />
          <button
            type="submit"
            disabled={checking}
            className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#0B192C] text-white hover:bg-[#162E4D] disabled:opacity-60 flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'Testing JDBC...' : 'Save & Test JDBC Connection'}
          </button>
        </form>

        {urlError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
            {urlError}
          </div>
        )}

        {health && (
          <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1.5 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>Connected to MySQL via JDBC ({health.status})</span>
            </div>
            <div className="font-mono">
              Database: {health.databaseProduct} {health.databaseVersion} · Driver:{' '}
              {health.jdbcDriver}
            </div>
          </div>
        )}

        {healthError && (
          <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
            <strong>Connection Status: Offline</strong> — {healthError}
          </div>
        )}
      </div>

      {/* Environment Verification Disclosure */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-[#0B192C]" />
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Environment Runtime Status
            </h2>
          </div>
          <p className="text-xs text-[#475569] leading-relaxed">
            Inspection of this preview sandbox confirmed that <strong>Java (JDK)</strong>,{' '}
            <strong>Apache Maven (mvn)</strong>, and <strong>MySQL Server</strong> are not installed
            in the browser container. To keep database behavior genuine, this frontend does not
            simulate JDBC or MySQL in JavaScript.
          </p>

          <div className="bg-[#0B192C] text-white rounded-lg p-4 font-mono text-xs space-y-2 overflow-x-auto">
            <div className="text-[#93C5FD]"># 1. Initialize MySQL schema &amp; Laptop sample data</div>
            <div>mysql -u root -p &lt; database/schema.sql</div>
            <div>mysql -u root -p &lt; database/sample_data.sql</div>
            <div className="text-[#93C5FD] pt-2"># 2. Run Spring Boot JDBC backend</div>
            <div>cd backend &amp;&amp; DB_PASSWORD=your_pw mvn spring-boot:run</div>
          </div>
        </div>

        {/* Section 14 Sample Data Specification */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#0B192C]" />
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Seeded Sample Data Specification (database/sample_data.sql)
            </h2>
          </div>
          <div className="text-xs text-[#475569] space-y-2 leading-relaxed">
            <div>
              <strong>Item:</strong> Laptop (45 units total · ₹16,25,000 original cost)
            </div>
            <ul className="space-y-1 font-mono text-[#0F172A]">
              <li>Lot 1: 10 units × ₹30,000 = ₹3,00,000</li>
              <li>Lot 2: 15 units × ₹35,000 = ₹5,25,000</li>
              <li>Lot 3: 20 units × ₹40,000 = ₹8,00,000</li>
            </ul>
            <div className="pt-2 border-t border-[#E2E8F0]">
              <strong>18-Unit Issue Expected Outcomes:</strong>
            </div>
            <ul className="space-y-1 text-[#334155]">
              <li>
                <strong>FIFO (Queue):</strong> 10 from Lot 1 + 8 from Lot 2 = ₹5,80,000 issue cost ·
                ₹10,45,000 closing value.
              </li>
              <li>
                <strong>LIFO (Stack):</strong> 18 from Lot 3 = ₹7,20,000 issue cost · ₹9,05,000
                closing value.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
