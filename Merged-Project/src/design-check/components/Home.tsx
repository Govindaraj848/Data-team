
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { PurchaseRecord } from '../types';

interface HomeProps {
  records: PurchaseRecord[];
  onSearch: (filters: any) => void;
  isSearching: boolean;
}

const Home: React.FC<HomeProps> = ({ records, onSearch, isSearching }) => {
  const [searchPhone, setSearchPhone] = useState('');
  const [searchCustomer, setSearchCustomer] = useState('');
  const [itemSearchText, setItemSearchText] = useState('');
  const [hoveredImage, setHoveredImage] = useState<{ url: string; x: number; y: number } | null>(null);
  
  // Debounced multi-field search trigger - increased delay to 600ms for heavy DB
  useEffect(() => {
    const handler = setTimeout(() => {
      onSearch({
        phone: searchPhone.trim(),
        name: searchCustomer.trim(),
        item: itemSearchText.trim()
      });
    }, 600);

    return () => clearTimeout(handler);
  }, [searchPhone, searchCustomer, itemSearchText, onSearch]);

  const handleReset = () => {
    setSearchPhone('');
    setSearchCustomer('');
    setItemSearchText('');
  };

  const handleMouseMove = (e: React.MouseEvent, url: string) => {
    const xOffset = 40;
    const yOffset = -300;
    setHoveredImage({
      url,
      x: e.clientX + xOffset,
      y: e.clientY + yOffset
    });
  };

  return (
    <div className="space-y-8 relative">
      {hoveredImage && (
        <div 
          className="fixed z-[100] pointer-events-none transition-all duration-75"
          style={{ 
            left: Math.min(window.innerWidth - 640, hoveredImage.x), 
            top: Math.max(20, Math.min(window.innerHeight - 680, hoveredImage.y)) 
          }}
        >
          <div className="bg-white p-4 rounded-[2.5rem] shadow-[0_40px_80px_-15px_rgba(0,0,0,0.35)] border border-slate-200 overflow-hidden ring-8 ring-white animate-in fade-in zoom-in-95 duration-200">
            <div className="relative bg-slate-50 rounded-3xl overflow-hidden">
              <img 
                src={hoveredImage.url} 
                className="w-[600px] h-[600px] object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://placehold.co/800x800?text=Image+Not+Found';
                }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col space-y-4">
          <div className="flex justify-between items-end">
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Customer Multi-Filter</h3>
              <p className="text-slate-500 text-sm font-medium">For faster results on 1M+ rows, type the full phone number or name.</p>
            </div>
            {(searchPhone || searchCustomer || itemSearchText) && (
              <button 
                onClick={handleReset}
                className="px-4 py-2 text-indigo-600 hover:bg-indigo-50 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
              >
                Reset All Filters
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="relative group">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
              </span>
              <input
                type="text"
                placeholder="Search Telephone..."
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-lg font-bold text-slate-900 focus:outline-none focus:border-indigo-500 transition-all placeholder:text-slate-300 shadow-inner group-hover:border-slate-200"
                value={searchPhone}
                onChange={(e) => setSearchPhone(e.target.value)}
              />
              {isSearching && <div className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>}
            </div>

            <div className="relative group">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              </span>
              <input
                type="text"
                placeholder="Search Name..."
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-lg font-bold text-slate-900 focus:outline-none focus:border-indigo-500 transition-all placeholder:text-slate-300 shadow-inner group-hover:border-slate-200"
                value={searchCustomer}
                onChange={(e) => setSearchCustomer(e.target.value)}
              />
              {isSearching && <div className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>}
            </div>

            <div className="relative group">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </span>
              <input
                type="text"
                placeholder="Design / Comb / Item Name..."
                className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-lg font-bold text-slate-900 focus:outline-none focus:border-indigo-500 transition-all placeholder:text-slate-300 shadow-inner group-hover:border-slate-200"
                value={itemSearchText}
                onChange={(e) => setItemSearchText(e.target.value)}
              />
              {isSearching && <div className="absolute right-12 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>}
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-8">
          {records.length > 0 ? (
            <div className="overflow-x-auto rounded-3xl border border-slate-100 shadow-sm relative">
              <table className="w-full text-left border-collapse table-auto">
                <thead className="bg-slate-50 text-slate-400 uppercase text-[10px] font-black tracking-widest">
                  <tr>
                    <th className="px-6 py-5 border-b border-slate-100">Visuals</th>
                    <th className="px-6 py-5 border-b border-slate-100">Details</th>
                    <th className="px-6 py-5 border-b border-slate-100">Bill Date</th>
                    <th className="px-6 py-5 border-b border-slate-100">Comb ID</th>
                    <th className="px-6 py-5 border-b border-slate-100">Design No</th>
                    <th className="px-6 py-5 border-b border-slate-100">Item Name</th>
                    <th className="px-6 py-5 border-b border-slate-100">Customer</th>
                    <th className="px-6 py-5 border-b border-slate-100 text-right">Telephone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {records.map((r) => {
                    const designImgUrl = `https://kushalshq.gofrugal.com/RayMedi_HQ/images/images_for_goFrugal/${r.designNo}.jpg`;
                    const comboImgUrl = `https://kushals-hq-prod.s3.ap-south-1.amazonaws.com/images/${r.combinationId}.jpg`;
                    return (
                      <tr key={r.id} className="hover:bg-indigo-50/30 transition-colors group">
                        <td className="px-6 py-4 flex items-center gap-3">
                          <div 
                            onMouseMove={(e) => handleMouseMove(e, designImgUrl)}
                            onMouseLeave={() => setHoveredImage(null)}
                            className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer hover:ring-4 hover:ring-indigo-500/20 transition-all flex-shrink-0"
                          >
                            <img src={designImgUrl} className="w-full h-full object-cover" onError={(e) => (e.target as HTMLImageElement).src = 'https://placehold.co/100x100?text=No+Img'} />
                          </div>
                          <div 
                            onMouseMove={(e) => handleMouseMove(e, comboImgUrl)}
                            onMouseLeave={() => setHoveredImage(null)}
                            className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer hover:ring-4 hover:ring-indigo-500/20 transition-all flex-shrink-0"
                          >
                            <img src={comboImgUrl} className="w-full h-full object-cover" onError={(e) => (e.target as HTMLImageElement).src = 'https://placehold.co/100x100?text=No+Img'} />
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[9px] font-black uppercase w-fit">{r.color}</span>
                            <span className="text-[9px] font-bold text-slate-400 uppercase">{r.polish}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500 whitespace-nowrap">{r.billDate}</td>
                        <td className="px-6 py-4 text-xs font-mono text-indigo-600 font-black whitespace-nowrap">{r.combinationId}</td>
                        <td className="px-6 py-4 text-sm font-black text-slate-900 whitespace-nowrap">{r.designNo}</td>
                        <td className="px-6 py-4 text-xs text-slate-600 font-medium max-w-[150px] truncate">{r.itemName}</td>
                        <td className="px-6 py-4 text-sm font-black text-slate-900 whitespace-nowrap">{r.customerName}</td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500 whitespace-nowrap text-right font-bold">{r.custTelephone}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-24 text-center bg-slate-50/50 rounded-[2rem] border border-dashed border-slate-200 flex flex-col items-center gap-3">
              <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </div>
              <p className="text-slate-400 font-bold">{isSearching ? 'Searching Cloud...' : 'No records found.'}</p>
              {(searchPhone || searchCustomer || itemSearchText) && (
                <button onClick={handleReset} className="text-xs font-black text-indigo-600 uppercase hover:underline">Clear search and try again</button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Home;
