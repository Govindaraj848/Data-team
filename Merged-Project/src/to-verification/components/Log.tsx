
import React from 'react';
import { ScanItem } from '../types';

interface LogProps {
  logs: ScanItem[];
  onClear: () => void;
  onEnd: () => void;
}

const Log: React.FC<LogProps> = ({ logs, onClear, onEnd }) => {
  const lastLog = logs[0];
  const isError = lastLog?.status === 'ERROR';
  const hasInstruction = !!lastLog?.systemMessage && lastLog.systemMessage.trim() !== "";
  
  const alertBg = isError ? 'bg-red-50' : (hasInstruction ? 'bg-green-50' : 'bg-gray-50');
  const alertBorder = isError ? 'border-red-200' : (hasInstruction ? 'border-green-200' : 'border-gray-200');
  const alertIcon = isError ? 'fas fa-exclamation-circle text-red-600' : 'fas fa-check-circle text-green-600';

  return (
    <div className="flex flex-col h-full rounded-xl bg-white overflow-hidden shadow-md border border-gray-200">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-50 to-blue-50 text-gray-900 px-4 py-3 flex justify-between items-center border-b border-gray-200">
        <div className="flex items-center gap-2 font-semibold text-sm">
           <i className="fas fa-signal text-blue-600"></i>
           <span>Live Feed</span>
        </div>
        <button 
          onClick={onClear}
          className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
        >
          Clear
        </button>
      </div>

      {/* Main Alert Area */}
      <div className="flex-1 overflow-auto flex flex-col relative min-h-0">
         {logs.length > 0 ? (
           <div 
             className={`flex-1 flex flex-col items-center justify-center p-6 text-center transition-colors duration-300 ${alertBg} ${alertBorder} border-2 m-4 rounded-xl`}
           >
              {hasInstruction || isError ? (
                <div className="animate-in fade-in zoom-in-95 duration-200">
                  <div className={`${isError ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'} px-3 py-1 rounded-full font-semibold text-xs mb-4 inline-block`}>
                    {isError ? '⚠ Error' : '✓ Instruction'}
                  </div>
                  <div className="mb-4">
                    <div className={`w-14 h-14 rounded-full ${isError ? 'bg-red-100' : 'bg-green-100'} flex items-center justify-center mx-auto`}>
                       <i className={`${alertIcon} text-3xl`}></i>
                    </div>
                  </div>
                  <h2 className={`font-bold text-lg ${isError ? 'text-red-900' : 'text-green-900'} line-clamp-3 max-w-xs`}>
                    {lastLog.systemMessage || 'Complete'}
                  </h2>
                  <div className="mt-4 text-xs text-gray-600 bg-gray-100 px-3 py-2 rounded-lg inline-block font-mono">
                    
                  </div>
                </div>
              ) : (
                <div className="opacity-30 flex flex-col items-center">
                   <i className="fas fa-check-circle text-5xl mb-2 text-blue-400"></i>
                   <p className="font-medium text-sm text-gray-700">Scanning ready</p>
                </div>
              )}
           </div>
         ) : (
           <div className="flex-1 flex flex-col items-center justify-center opacity-40">
              <i className="fas fa-barcode text-5xl mb-3 text-gray-400"></i>
              <p className="font-medium text-sm text-gray-600">Awaiting scan</p>
           </div>
         )}
         
         {/* Metadata Footer */}
         <div className="bg-gray-50 border-t border-gray-200 px-4 py-3 space-y-2">
           
            <div className="flex justify-between items-center">
               <span className="text-xs font-medium text-gray-600">Scanned at:</span>
               <span className="text-xs font-medium text-gray-700">{lastLog?.timestamp || '--:--:--'}</span>
            </div>
         </div>
      </div>

      {/* Summary Bar */}
      <div className="bg-gray-100 text-gray-700 px-4 py-2 flex justify-between items-center text-xs font-medium border-t border-gray-200">
         <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500"></div>
            <span>System ready</span>
         </div>
         <span className="text-gray-500">{new Date().toLocaleDateString('en-GB')}</span>
      </div>

      <button 
        onClick={onEnd}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 text-sm transition-colors flex items-center justify-center gap-2 border-t border-gray-200"
      >
        <i className="fas fa-check-circle"></i> View Summary
      </button>
    </div>
  );
};

export default Log;