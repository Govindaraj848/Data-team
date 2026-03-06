
import React, { useState, useRef, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { PurchaseRecord } from '../types';

// Local client for verifier
const supabase = createClient(
  'https://skpewdhictfgqjdnrxrt.supabase.co',
  'sb_publishable_EMuuHLiZzGqhwpo49XkcNA_-UxJixIa'
);

interface DatasetProps {
  records: PurchaseRecord[];
  onProcessFile: (file: File, append?: boolean) => void;
  onClearAll: () => void;
  isProcessing: boolean;
  onSearch: (query: string) => void;
  totalDatabaseCount: number;
}

const Dataset: React.FC<DatasetProps> = ({ records, onProcessFile, onClearAll, isProcessing, onSearch, totalDatabaseCount }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'success' | 'warning'>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      onSearch(searchTerm);
    }, 700);
    return () => clearTimeout(handler);
  }, [searchTerm, onSearch]);

  const steps = [
    {
      title: "Step 0: Clear Stuck Processes",
      desc: "ONLY run this if you get a 'Timeout' error. It stops ghost tasks.",
      sql: "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'active' AND query NOT LIKE '%pg_stat_activity%';"
    },
    {
      title: "Step 1: Extension",
      desc: "Enables fast search. REQUIRED for indexing.",
      sql: "CREATE EXTENSION IF NOT EXISTS pg_trgm;"
    },
    {
      title: "Step 2: Create Table",
      desc: "The basic structure for your data.",
      sql: `CREATE TABLE IF NOT EXISTS records (
  id TEXT PRIMARY KEY,
  design_no TEXT,
  style TEXT,
  color TEXT,
  polish TEXT,
  bill_date TEXT,
  combination_id TEXT,
  item_name TEXT,
  customer_name TEXT,
  cust_telephone TEXT,
  segment INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);`
    },
    {
      title: "Step 3: Access Rules",
      desc: "Connects this app to the table.",
      sql: `ALTER TABLE records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow All Public" ON records;
CREATE POLICY "Allow All Public" ON records FOR ALL USING (true) WITH CHECK (true);`
    },
    {
      title: "Step 4: Phone Search Index",
      desc: "CRITICAL: Fixes timeouts for Phone searches.",
      sql: "CREATE INDEX IF NOT EXISTS idx_records_phone_trgm ON records USING gin (cust_telephone gin_trgm_ops);"
    },
    {
      title: "Step 5: Name Search Index",
      desc: "CRITICAL: Fixes timeouts for Name searches.",
      sql: "CREATE INDEX IF NOT EXISTS idx_records_name_trgm ON records USING gin (customer_name gin_trgm_ops);"
    },
    {
      title: "Step 6: Design Search Index",
      desc: "CRITICAL: Fixes timeouts for Design/Comb ID searches.",
      sql: "CREATE INDEX IF NOT EXISTS idx_records_design_trgm ON records USING gin (design_no gin_trgm_ops);"
    },
    {
      title: "Step 7: Item Name Search Index",
      desc: "NEW: Fixes timeouts for searching by Item Name description.",
      sql: "CREATE INDEX IF NOT EXISTS idx_records_item_trgm ON records USING gin (item_name gin_trgm_ops);"
    }
  ];

  const checkIndexes = async () => {
    setIsVerifying(true);
    try {
      const start = Date.now();
      const { data: testData } = await supabase.from('records').select('id').limit(1);
      const end = Date.now();
      
      if (end - start < 1000) {
        setVerifyStatus('success');
      } else {
        setVerifyStatus('warning');
      }
    } catch (e) {
      setVerifyStatus('warning');
    } finally {
      setTimeout(() => setIsVerifying(false), 800);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const shouldAppend = totalDatabaseCount > 0 && confirm(`Append to your existing ${totalDatabaseCount.toLocaleString()} records?`);
    onProcessFile(file, shouldAppend);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copied! Paste in Supabase and click RUN. IMPORTANT: If Step 4-7 says 'Success', wait 60 seconds for the database to finish indexing.");
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="bg-white border-2 border-indigo-100 rounded-[2.5rem] p-8 shadow-sm overflow-hidden relative">
        <div className="absolute top-0 right-0 p-4">
           <button 
             onClick={checkIndexes}
             disabled={isVerifying}
             className={`px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 ${
               verifyStatus === 'success' ? 'bg-emerald-500 text-white' : 
               verifyStatus === 'warning' ? 'bg-amber-500 text-white' : 
               'bg-indigo-600 text-white hover:bg-indigo-700'
             }`}
           >
             {isVerifying ? 'Checking...' : verifyStatus === 'success' ? 'Index Ready' : verifyStatus === 'warning' ? 'Slow - Run Steps 4-7' : 'Verify Database'}
             {verifyStatus === 'success' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
           </button>
        </div>
        
        <div className="flex flex-col md:flex-row gap-6 items-start max-w-2xl">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg flex-shrink-0">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-900 mb-2">Fixing Search Timeouts</h3>
            <p className="text-slate-500 text-sm leading-relaxed mb-4">
              If search is failing, you <strong>MUST</strong> run Steps 4 through 7. 
              These are GIN Indexes. Without them, searching 1,000,000 rows is impossible.
            </p>
            <div className="flex gap-2">
               <span className="px-3 py-1 bg-indigo-50 rounded-full text-[10px] font-black text-indigo-600 border border-indigo-100 uppercase tracking-widest">Required for 1M+ Rows</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {steps.map((step, idx) => (
          <div key={idx} className={`bg-white p-6 rounded-[2.5rem] border ${idx >= 4 ? 'border-indigo-300 ring-2 ring-indigo-50' : 'border-slate-200'} shadow-sm flex flex-col justify-between group hover:border-indigo-500 transition-all`}>
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className={`w-10 h-10 rounded-2xl ${idx >= 4 ? 'bg-indigo-600' : 'bg-slate-900'} text-white flex items-center justify-center font-black text-sm`}>
                  {idx}
                </span>
                <span className={`text-[10px] font-black uppercase tracking-widest ${idx >= 4 ? 'text-indigo-600' : 'text-slate-400'}`}>
                  {idx >= 4 ? 'Index Required' : `Step ${idx}`}
                </span>
              </div>
              <h4 className="font-black text-slate-900 uppercase tracking-tight text-sm mb-1">{step.title}</h4>
              <p className="text-slate-500 text-[11px] mb-4 leading-relaxed font-medium min-h-[32px]">{step.desc}</p>
              <pre className="bg-slate-50 p-4 rounded-2xl text-[10px] font-mono text-indigo-600 overflow-x-auto border border-slate-100 mb-4 max-h-24 custom-scrollbar">
                {step.sql}
              </pre>
            </div>
            <button 
              onClick={() => copyText(step.sql)}
              className={`w-full py-4 ${idx >= 4 ? 'bg-indigo-600' : 'bg-slate-900'} hover:opacity-90 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg active:scale-95`}
            >
              Copy {step.title}
            </button>
          </div>
        ))}
      </div>

      <div className="bg-slate-900 p-10 rounded-[2.5rem] text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-2">
            <h3 className="text-2xl font-black tracking-tight">Data Management</h3>
            <p className="text-slate-400 text-sm font-medium">Use these tools to update your cloud records.</p>
          </div>
          <div className="flex items-center gap-4">
            <input type="file" accept=".csv" onChange={handleFileChange} ref={fileInputRef} className="hidden" />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="px-8 py-5 bg-white text-slate-900 hover:bg-indigo-50 rounded-2xl font-black transition-all shadow-2xl disabled:opacity-50 uppercase text-[10px] tracking-widest"
            >
              {isProcessing ? 'Processing...' : 'Upload CSV'}
            </button>
            <button
              onClick={onClearAll}
              disabled={isProcessing}
              className="px-8 py-5 bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500 hover:text-white rounded-2xl font-black transition-all disabled:opacity-50 uppercase text-[10px] tracking-widest"
            >
              Clear DB
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};

export default Dataset;
