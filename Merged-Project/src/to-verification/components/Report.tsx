
import React from 'react';

interface ReportProps {
  data: any[];
  loading: boolean;
}

const Report: React.FC<ReportProps> = ({ data, loading }) => {
  // Enhanced helper to find value by name variants OR by column index
  const getVal = (row: any, targetKeys: string[], colIndex?: number) => {
    if (!row) return '';
    const keys = Object.keys(row);
    
    // 1. Try matching by name
    const foundKey = keys.find(k => 
      targetKeys.some(tk => k.trim().toLowerCase() === tk.trim().toLowerCase())
    );
    
    if (foundKey) return (row[foundKey] || '').toString().trim();
    
    // 2. Fallback to index if provided and name search failed
    if (colIndex !== undefined && keys[colIndex]) {
      return (row[keys[colIndex]] || '').toString().trim();
    }
    
    return '';
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="font-medium text-gray-600">Loading data...</p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="p-8 bg-red-50 rounded-xl border border-red-200 text-center">
        <h2 className="font-bold text-lg text-red-900 mb-1">No Data Found</h2>
        <p className="text-sm text-red-700">Ensure your Google Sheet is published as CSV.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex justify-between items-center bg-gradient-to-r from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Uploaded Data</h1>
          <p className="text-sm text-gray-600">Live inventory sheet</p>
        </div>
        <div className="flex gap-3">
          <span className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center">
             {data.length} Records
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-white rounded-xl border border-gray-200 shadow-sm relative">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10">
            <tr className="bg-gradient-to-r from-gray-100 to-gray-50 border-b border-gray-300">
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Design No</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Style</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Color</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Polish</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Size</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Brand</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Dummy 7</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Dummy 8</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Outlet Name</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Reference No</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Date</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Branch Name</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Item Name</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Combination ID</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap text-center">TOUT Qty</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">Price</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap">MRP</th>
              <th className="p-3 font-semibold text-gray-900 text-sm whitespace-nowrap bg-blue-100 text-blue-900">Barcode</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data.map((row, idx) => (
              <tr key={idx} className="hover:bg-blue-50 transition-colors">
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['DESIGNNO', 'Design No'], 0)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['STYLE'], 1)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['COLOR'], 2)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['POLISH'], 3)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['SIZE'], 4)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['BRAND'], 5)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['DUMMY7'], 6)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['DUMMY8'], 7)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm truncate max-w-[140px]">{getVal(row, ['OUTLET NAME (Sent From)', 'Outlet Name'], 8)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['Transaction Reference Number', 'Reference No', 'REF'], 9)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['TRANSOUT DATE', 'Date'], 10)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['Branch Name (Received To)', 'Branch Name'], 11)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['Item Name', 'Name'], 12)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">{getVal(row, ['Combination ID', 'Comb ID'], 13)}</td>
                <td className="p-3 font-semibold text-gray-900 text-sm text-center">{getVal(row, ['TOUT Qty', 'Qty'], 14)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">₹{getVal(row, ['Pur Price', 'Price'], 15)}</td>
                <td className="p-3 font-medium text-gray-900 text-sm">₹{getVal(row, ['MRP'], 16)}</td>
                <td className="p-3 font-semibold text-gray-900 text-sm bg-blue-100 font-mono">
                  {getVal(row, ['Barcode Value', 'Barcode', 'Item Barcode', 'BARCODE'], 17)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Report;
