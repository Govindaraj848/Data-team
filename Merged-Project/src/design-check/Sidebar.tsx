
import React from 'react';
import { ViewType } from '../types';

interface SidebarProps {
  activeView: ViewType;
  onViewChange: (view: ViewType) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  totalCount: number;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, onViewChange, isCollapsed, onToggleCollapse, totalCount }) => {
  const navItems = [
    { id: 'home', label: 'Home', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { id: 'dataset', label: 'Dataset', icon: 'M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4' },
  ];

  return (
    <aside 
      className={`relative bg-slate-900 text-slate-400 flex flex-col h-screen sticky top-0 transition-all duration-300 ease-in-out border-r border-slate-800 ${
        isCollapsed ? 'w-20' : 'w-72'
      }`}
    >
      {!isCollapsed && (
        <div className="absolute top-0 -right-4 h-full w-4 bg-slate-50 pointer-events-none hidden lg:block rounded-l-[40px] shadow-[-10px_0_15px_-5px_rgba(0,0,0,0.1)]"></div>
      )}

      <div className="p-6 flex flex-col h-full">
        <div className={`flex items-center mb-10 transition-all ${isCollapsed ? 'justify-center' : 'space-x-4'}`}>
          <div className="min-w-[40px] w-10 h-10 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20 transform rotate-3">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>
          {!isCollapsed && (
            <div className="overflow-hidden whitespace-nowrap animate-in fade-in slide-in-from-left-4 duration-500">
              <span className="text-xl font-black text-white tracking-tighter">CP TRACKER</span>
              <div className="text-[9px] text-indigo-400 font-black uppercase tracking-[0.2em]">Retail Analytics</div>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id as ViewType)}
              title={isCollapsed ? item.label : ''}
              className={`group relative w-full flex items-center px-4 py-4 rounded-2xl transition-all duration-200 overflow-hidden ${
                activeView === item.id
                  ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20'
                  : 'hover:bg-slate-800/50 hover:text-white'
              } ${isCollapsed ? 'justify-center' : 'space-x-4'}`}
            >
              {activeView === item.id && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-white rounded-r-full"></span>
              )}
              <svg 
                className={`min-w-[20px] w-5 h-5 transition-transform group-hover:scale-110 ${
                  activeView === item.id ? 'text-white' : 'text-slate-500'
                }`} 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
              </svg>
              {!isCollapsed && (
                <span className="font-bold text-sm tracking-tight whitespace-nowrap">{item.label}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-800 space-y-4">
          {!isCollapsed && (
            <div className="px-4 py-4 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 animate-in fade-in duration-700">
              <div className="flex flex-col space-y-1">
                <span className="text-[9px] font-black uppercase text-indigo-400 tracking-widest">Saved Records</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black text-white">{totalCount.toLocaleString()}</span>
                  <span className="text-[10px] text-indigo-300/50 font-bold uppercase">Cloud Rows</span>
                </div>
                <div className="w-full h-1 bg-slate-800 rounded-full mt-2 overflow-hidden">
                   <div className="h-full bg-indigo-500 w-full opacity-50"></div>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={onToggleCollapse}
            className={`w-full flex items-center px-4 py-3 rounded-2xl bg-slate-800/30 hover:bg-slate-800 text-slate-400 hover:text-white transition-all ${
              isCollapsed ? 'justify-center' : 'space-x-3'
            }`}
          >
            <svg 
              className={`w-5 h-5 transition-transform duration-500 ${isCollapsed ? 'rotate-180' : ''}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
            {!isCollapsed && <span className="text-xs font-black uppercase tracking-widest text-left">Minimize Menu</span>}
          </button>

          {!isCollapsed && (
            <div className="px-4 py-2 bg-slate-800/20 rounded-2xl border border-slate-800/50">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse"></div>
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-tighter">Database Live</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
