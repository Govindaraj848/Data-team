
import React, { useState, useEffect, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import Home from './components/Home';
import Dataset from './components/Dataset';
import Sidebar from './components/Sidebar';
import { ViewType, PurchaseRecord } from './types';

// Supabase Configuration
const SUPABASE_URL = 'https://skpewdhictfgqjdnrxrt.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_EMuuHLiZzGqhwpo49XkcNA_-UxJixIa';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function fastParseCSVLine(text: string): string[] {
  const result: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(cell.trim());
      cell = '';
    } else {
      cell += char;
    }
  }
  result.push(cell.trim());
  return result;
}

const DesignCheckPage: React.FC = () => {
  const [activeView, setActiveView] = useState<ViewType>('home');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [records, setRecords] = useState<PurchaseRecord[]>([]);
  const [totalDatabaseCount, setTotalDatabaseCount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchTotalCount = useCallback(async () => {
    try {
      const { count, error } = await supabase
        .from('records')
        .select('*', { count: 'estimated', head: true });
      if (!error && count !== null) {
        setTotalDatabaseCount(count);
      }
    } catch (err) {
      console.error("Error fetching total count:", err);
    }
  }, []);

  const fetchData = useCallback(async (filters: any = {}) => {
    let hasValidFilter = false;
    const isGlobalSearch = typeof filters === 'string';

    if (isGlobalSearch) {
      if (filters.trim().length >= 3) hasValidFilter = true;
    } else {
      if ((filters.phone?.trim()?.length || 0) >= 3) hasValidFilter = true;
      if ((filters.name?.trim()?.length || 0) >= 3) hasValidFilter = true;
      if ((filters.item?.trim()?.length || 0) >= 3) hasValidFilter = true;
    }

    // Only force limit if there is actual data in the DB
    if (totalDatabaseCount > 10000 && Object.keys(filters).length > 0 && !hasValidFilter) {
      setRecords([]);
      setFetchError("Optimization: Please enter at least 3 characters for faster searching.");
      return;
    }

    setIsProcessing(true);
    setFetchError(null);
    try {
      fetchTotalCount();

      let query = supabase.from('records').select('*');

      if (isGlobalSearch) {
        const trimmed = filters.trim();
        if (trimmed) {
          const s = `%${trimmed}%`;
          query = query.or(`design_no.ilike.${s},customer_name.ilike.${s},cust_telephone.ilike.${s},item_name.ilike.${s}`);
        }
      }
      else {
        const hasPhone = filters.phone?.trim();
        const hasName = filters.name?.trim();
        const hasItem = filters.item?.trim();

        if (hasPhone) {
          query = query.ilike('cust_telephone', `%${hasPhone}%`);
        }
        if (hasName) {
          query = query.ilike('customer_name', `%${hasName}%`);
        }
        if (hasItem) {
          const s = `%${hasItem}%`;
          // Added item_name to the search logic as requested (column 6)
          query = query.or(`design_no.ilike.${s},combination_id.ilike.${s},item_name.ilike.${s}`);
        }
      }

      const { data, error } = await query
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        if (error.code === '57014' || error.message.includes('timeout')) {
          setFetchError("Database is too busy! (Timeout). Please ensure you have run ALL SQL Steps (0-7) on the Dataset page.");
        } else {
          setFetchError(error.message);
        }
        setRecords([]);
      } else {
        const mappedData = (data || []).map(row => ({
          id: row.id,
          designNo: row.design_no,
          style: row.style,
          color: row.color,
          polish: row.polish,
          billDate: row.bill_date,
          combinationId: row.combination_id,
          itemName: row.item_name,
          customerName: row.customer_name,
          custTelephone: row.cust_telephone,
          segment: row.segment
        }));
        setRecords(mappedData);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [fetchTotalCount, totalDatabaseCount]);

  useEffect(() => {
    fetchData({});
  }, []);

  const processFile = async (file: File | Blob, append: boolean = false) => {
    setIsProcessing(true);
    setProcessedCount(0);

    if (!append) {
      await supabase.from('records').delete().neq('id', '0');
      setRecords([]);
    }

    const reader = file.stream().getReader();
    const decoder = new TextDecoder();
    let partialLine = '';
    let totalLineCount = 0;
    let batch: any[] = [];

    const BATCH_SIZE = 1500;
    const ts = Date.now();
    let internalCounter = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = (partialLine + chunk).split(/\r?\n/);
      partialLine = lines.pop() || '';

      for (const line of lines) {
        if (!line.trim()) continue;
        if (totalLineCount === 0 && (line.toLowerCase().includes('design') || line.toLowerCase().includes('style'))) {
          totalLineCount++;
          continue;
        }

        const cols = fastParseCSVLine(line);
        const colLen = cols.length;

        for (let segIdx = 0; segIdx < 12; segIdx++) {
          const start = segIdx * 10;
          if (colLen > start && cols[start] !== '') {
            internalCounter++;
            batch.push({
              id: `r-${ts}-${internalCounter}`,
              design_no: cols[start] || '',
              style: cols[start + 1] || '',
              color: cols[start + 2] || '',
              polish: cols[start + 3] || '',
              bill_date: cols[start + 4] || '',
              combination_id: cols[start + 5] || '',
              item_name: cols[start + 6] || '',
              customer_name: cols[start + 7] || '',
              cust_telephone: cols[start + 8] || '',
              segment: segIdx + 1
            });
          } else if (colLen <= start) {
            break;
          }
        }

        totalLineCount++;

        if (batch.length >= BATCH_SIZE) {
          const { error } = await supabase.from('records').upsert(batch);
          if (error) console.error("Batch error:", error);
          setProcessedCount(prev => prev + batch.length);
          batch = [];
          await new Promise(r => setTimeout(r, 0));
        }
      }
    }

    if (batch.length > 0) {
      await supabase.from('records').upsert(batch);
      setProcessedCount(prev => prev + batch.length);
    }

    await fetchData({});
    setIsProcessing(false);
  };

  const handleClearAll = async () => {
    if (confirm("Delete all data?")) {
      setIsProcessing(true);
      await supabase.from('records').delete().neq('id', '0');
      setRecords([]);
      setTotalDatabaseCount(0);
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex h-full bg-slate-50 transition-all duration-300">
      <Sidebar
        activeView={activeView}
        onViewChange={setActiveView}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        totalCount={totalDatabaseCount}
      />

      <main className="flex-1 overflow-auto transition-all duration-300">
        <header className="bg-white/90 backdrop-blur-xl border-b border-slate-200 px-8 py-4 flex items-center justify-between sticky top-0 z-50 shadow-sm">
          <div className="flex flex-col">
            <h1 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
              <span className="w-2 h-8 bg-indigo-600 rounded-full"></span>
              {activeView === 'home' ? 'Design Check' : 'Database Setup'}
            </h1>
            <div className="flex items-center gap-3 ml-4">
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                {isProcessing ? `Syncing ${processedCount.toLocaleString()}...` : `${records.length.toLocaleString()} matches`}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            <div className="hidden lg:flex flex-col items-end">
              <span className="text-[9px] text-slate-400 uppercase font-black tracking-widest">Project ID</span>
              <span className="text-xs text-indigo-600 font-black">skpewdhictfgqjdnrxrt</span>
            </div>
            <div className="w-px h-8 bg-slate-200"></div>
            <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Connected</span>
            </div>
          </div>
        </header>

        <div className="p-4 md:p-8 max-w-[1600px] mx-auto">
          {fetchError && (
            <div className="mb-6 bg-rose-50 border-l-4 border-rose-500 p-6 rounded-2xl flex flex-col gap-2 shadow-sm animate-in fade-in slide-in-from-top-4">
              <div className="flex items-center gap-3 text-rose-700 font-black uppercase tracking-tight text-sm">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                {fetchError}
              </div>
              <p className="text-rose-600/70 text-xs font-bold pl-8">Tip: Go to &quot;Dataset&quot; &rarr; verify all SQL Steps were run and wait 1 minute for the database to index.</p>
            </div>
          )}

          {activeView === 'home' ? (
            <Home records={records} onSearch={fetchData} isSearching={isProcessing} />
          ) : (
            <Dataset
              records={records}
              onProcessFile={processFile}
              onClearAll={handleClearAll}
              isProcessing={isProcessing}
              onSearch={fetchData}
              totalDatabaseCount={totalDatabaseCount}
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default DesignCheckPage;
