import React, { useState, useCallback } from 'react';

const NewMrp: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [apiStatus, setApiStatus] = useState<'idle' | 'ok' | 'error'>('idle');
  const [retryCount, setRetryCount] = useState(0);

  const fetchWithTimeout = async (url: string, timeout = 10000): Promise<Response> => {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(id);
      return response;
    } catch (err: any) {
      clearTimeout(id);
      if (err.name === 'AbortError') throw new Error('Request timed out. Please try again.');
      throw err;
    }
  };

  const handleSearch = useCallback(async (e?: React.FormEvent, overrideTerm?: string) => {
    if (e) e.preventDefault();
    const term = overrideTerm ?? searchTerm;
    if (!term.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setApiStatus('idle');

    try {
      const response = await fetchWithTimeout(
        `/api/proxy/design-mrp?designNumber=${encodeURIComponent(term.trim())}`
      );

      if (response.status === 404) {
        throw new Error(`Design "${term.trim()}" not found. Please check the design number.`);
      }

      if (response.status === 401 || response.status === 403) {
        throw new Error('API authentication failed. Please contact your administrator.');
      }

      if (response.status === 503 || response.status === 502) {
        throw new Error('Technoboost API is currently unavailable. Please try again later.');
      }

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (!data || typeof data.currentMrp === 'undefined') {
        throw new Error('Invalid response from API. Missing price data.');
      }

      setResult({ ...data, designNumber: data.designNumber ?? term.trim() });
      setApiStatus('ok');
      setRetryCount(0);
    } catch (err: any) {
      setError(err.message ?? 'An unexpected error occurred.');
      setApiStatus('error');
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  const handleRetry = () => {
    setRetryCount((c) => c + 1);
    handleSearch(undefined, searchTerm);
  };

  const priceChanged = result && result.currentMrp !== result.oldMrp;

  return (
    <div className="flex flex-col h-full gap-4 text-black animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center bg-[#FFCC4D] p-4 neo-border neo-shadow text-black gap-4">
        <div>
          <h1 className="text-xl font-black uppercase tracking-tighter leading-none">New MRP Lookup</h1>
          <p className="font-bold text-[10px] opacity-70">Live Price Verification</p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-wrap gap-3 items-center">
          <div className="bg-white neo-border p-1.5 flex items-center gap-2 w-[300px]">
            <i className="fas fa-search text-[10px] opacity-40 ml-1"></i>
            <input
              type="text"
              placeholder="ENTER DESIGN NO..."
              className="bg-transparent border-none outline-none font-black text-[10px] uppercase w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              disabled={loading}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => { setSearchTerm(''); setResult(null); setError(null); setApiStatus('idle'); }}
                className="text-[10px] opacity-40 hover:opacity-80"
              >
                <i className="fas fa-times"></i>
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || !searchTerm.trim()}
            className="bg-black text-[#FFCC4D] px-4 py-2 neo-border font-black uppercase text-[10px] hover:brightness-110 active:translate-y-0.5 disabled:opacity-50 flex items-center gap-2 transition-all"
          >
            {loading
              ? <><i className="fas fa-spinner fa-spin"></i> Checking...</>
              : <><i className="fas fa-sync-alt"></i> Check Price</>
            }
          </button>
        </form>

        {/* API Status Pill */}
        {apiStatus !== 'idle' && (
          <div className={`px-3 py-1 neo-border text-[9px] font-black uppercase flex items-center gap-1.5 ${
            apiStatus === 'ok' ? 'bg-green-400 text-black' : 'bg-red-500 text-white'
          }`}>
            <i className={`fas ${apiStatus === 'ok' ? 'fa-check-circle' : 'fa-exclamation-triangle'}`}></i>
            {apiStatus === 'ok' ? 'API OK' : 'API ERROR'}
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center bg-white neo-border neo-shadow relative p-8">

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-[6px] border-black border-t-[#FFCC4D] rounded-full animate-spin"></div>
            <p className="font-black uppercase italic text-xs">Querying Technoboost API...</p>
            {retryCount > 0 && (
              <p className="text-[10px] font-bold opacity-50">Retry #{retryCount}</p>
            )}
          </div>
        )}

        {/* Empty State */}
        {!loading && !result && !error && (
          <div className="text-center opacity-20">
            <i className="fas fa-tags text-8xl mb-4"></i>
            <p className="font-black uppercase italic text-xl">Enter a Design Number to check current MRP</p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="text-center flex flex-col items-center gap-4 max-w-md">
            <div className="bg-red-50 neo-border border-red-400 p-6 w-full flex flex-col items-center gap-3">
              <i className="fas fa-exclamation-circle text-red-500 text-5xl"></i>
              <p className="font-black uppercase italic text-sm text-red-700">{error}</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleRetry}
                className="bg-black text-[#FFCC4D] px-4 py-2 neo-border font-black uppercase text-[10px] hover:brightness-110 active:translate-y-0.5 flex items-center gap-2"
              >
                <i className="fas fa-redo"></i> Retry
              </button>
              <button
                onClick={() => { setError(null); setApiStatus('idle'); setSearchTerm(''); }}
                className="bg-gray-200 text-black px-4 py-2 neo-border font-black uppercase text-[10px] hover:brightness-110 active:translate-y-0.5 flex items-center gap-2"
              >
                <i className="fas fa-times"></i> Clear
              </button>
            </div>
            <p className="text-[9px] font-bold uppercase opacity-40">
              If the problem persists, the Technoboost API may be down. Contact IT.
            </p>
          </div>
        )}

        {/* Result State */}
        {!loading && result && (
          <div className="w-full max-w-2xl animate-in zoom-in-95 duration-300">
            <div className="bg-black text-[#FFCC4D] p-4 neo-border mb-4 flex justify-between items-center">
              <h2 className="text-3xl font-black italic uppercase tracking-tighter">{result.designNumber}</h2>
              <div className="bg-[#FFCC4D] text-black px-3 py-1 neo-border text-xs font-black uppercase flex items-center gap-1.5">
                <i className="fas fa-circle text-green-500 text-[8px] animate-pulse"></i>
                LIVE PRICE DATA
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 p-6 neo-border flex flex-col items-center justify-center gap-2">
                <span className="text-[10px] font-black uppercase opacity-40">CURRENT MRP</span>
                <span className="text-6xl font-black italic text-black">₹{result.currentMrp?.toLocaleString('en-IN') ?? '—'}</span>
              </div>
              <div className="bg-gray-50 p-6 neo-border flex flex-col items-center justify-center gap-2">
                <span className="text-[10px] font-black uppercase opacity-40">OLD MRP</span>
                <span className="text-4xl font-black italic text-gray-400 line-through">
                  ₹{result.oldMrp?.toLocaleString('en-IN') ?? '—'}
                </span>
              </div>
            </div>

            {priceChanged && (
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 neo-border text-center">
                  <p className="text-[9px] font-black uppercase opacity-40">CHANGE</p>
                  <p className={`text-lg font-black ${result.currentMrp > result.oldMrp ? 'text-red-600' : 'text-green-600'}`}>
                    {result.currentMrp > result.oldMrp ? '▲' : '▼'} ₹{Math.abs(result.currentMrp - result.oldMrp).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 neo-border text-center">
                  <p className="text-[9px] font-black uppercase opacity-40">% CHANGE</p>
                  <p className={`text-lg font-black ${result.currentMrp > result.oldMrp ? 'text-red-600' : 'text-green-600'}`}>
                    {result.currentMrp > result.oldMrp ? '+' : ''}
                    {(((result.currentMrp - result.oldMrp) / result.oldMrp) * 100).toFixed(2)}%
                  </p>
                </div>
              </div>
            )}

            <div className={`mt-4 p-4 neo-border font-bold text-center uppercase text-xs flex items-center justify-center gap-2 ${
              priceChanged ? 'bg-orange-50 border-orange-400 text-orange-700' : 'bg-green-50 border-green-400 text-green-700'
            }`}>
              <i className={`fas ${priceChanged ? 'fa-exclamation-triangle' : 'fa-check-circle'}`}></i>
              {priceChanged ? 'PRICE HAS BEEN UPDATED' : 'PRICE IS CURRENTLY STABLE'}
            </div>

            <div className="mt-3 flex justify-end">
              <button
                onClick={() => handleSearch(undefined, searchTerm)}
                className="text-[9px] font-black uppercase opacity-40 hover:opacity-80 flex items-center gap-1"
              >
                <i className="fas fa-sync-alt"></i> Refresh
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-2 bg-gray-100 neo-border text-[9px] font-bold uppercase italic text-black/60 flex justify-between items-center">
        <span>* Live pricing from Technoboost WMS API. Replaces legacy Google Sheets New MRP Master.</span>
        {result && (
          <span className="opacity-60">Last checked: {new Date().toLocaleTimeString('en-IN')}</span>
        )}
      </div>
    </div>
  );
};

export default NewMrp;