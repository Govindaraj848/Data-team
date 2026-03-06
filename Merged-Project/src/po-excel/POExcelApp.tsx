import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  FileSpreadsheet,
  Search,
  Upload,
  Download,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FileArchive,
  RefreshCw,
  Menu,
  X,
  LayoutDashboard,
  ExternalLink,
  Table as TableIcon,
  ChevronDown,
  Filter
} from 'lucide-react';
import { fetchAndParseCSV } from './services/csvService';
import { generateCatalogExcel } from './services/excelService';
import { JewelryItem, MatchedItem } from './types';
import JSZip from 'jszip';
import FileSaver from 'file-saver';

// Constants
const GOOGLE_SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQHi_IPhOWAEqMz0zmDz9caDzp2tIem0V-S-589AMJpWNUmkw0DoLZUYCHByS_x0j4dKYmzh-_sCzJy/pub?output=csv";
const GOOGLE_SHEET_EDIT_URL = "https://docs.google.com/spreadsheets/d/1e2eJlVTINz-3I-7zkzG0jYC3aeyw1Qhf-8zSMslZSpc/edit?gid=424410450#gid=424410450";

type ViewMode = 'dashboard' | 'data';

const App: React.FC = () => {
  // State
  const [rawData, setRawData] = useState<JewelryItem[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [poFilter, setPoFilter] = useState<string>('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<ViewMode>('dashboard');

  // Searchable Dropdown State (Dashboard)
  const [isPoDropdownOpen, setIsPoDropdownOpen] = useState(false);
  const [poSearchTerm, setPoSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Search State (View Data Page)
  const [dataSearchTerm, setDataSearchTerm] = useState('');

  // Fetch Data Function
  const loadData = useCallback(async (isSync = false) => {
    if (isSync) setSyncing(true);
    else setLoadingData(true);

    setError(null);

    try {
      const data = await fetchAndParseCSV(GOOGLE_SHEET_CSV_URL);
      setRawData(data);
    } catch (err) {
      setError("Failed to load data from Google Sheets. Please check your connection.");
    } finally {
      setLoadingData(false);
      setSyncing(false);
    }
  }, []);

  // Initial Load
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Click Outside Handler for Dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsPoDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Extract Unique PO Numbers for Dropdown
  const uniquePOs = useMemo(() => {
    const pos = new Set<string>();
    rawData.forEach(item => {
      const val = item['PO Number'];
      if (val && val.trim()) {
        pos.add(val.trim());
      }
    });
    return Array.from(pos).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [rawData]);

  // Filtered POs for the Searchable Dropdown
  const filteredPOOptions = useMemo(() => {
    return uniquePOs.filter(po =>
      po.toLowerCase().includes(poSearchTerm.toLowerCase())
    );
  }, [uniquePOs, poSearchTerm]);

  // Filter Items by Selected PO (Dashboard)
  const filteredItems = useMemo(() => {
    if (!poFilter.trim()) return [];

    return rawData.filter(item => {
      const poVal = item['PO Number'] || '';
      return poVal.toString().trim() === poFilter.trim();
    });
  }, [rawData, poFilter]);

  // Filter Raw Data for the "View Data" Page
  const filteredRawData = useMemo(() => {
    if (!dataSearchTerm.trim()) return rawData;
    const term = dataSearchTerm.toLowerCase();
    return rawData.filter(item => {
      return Object.values(item).some(val =>
        val && val.toString().toLowerCase().includes(term)
      );
    });
  }, [rawData, dataSearchTerm]);

  // Match Logic (Data + Images)
  const matchedItems: MatchedItem[] = useMemo(() => {
    return filteredItems.map(item => {
      const designNo = item['D.NO']?.toString().trim();

      const matchedFile = imageFiles.find(file => {
        const fileName = file.name.split('.')[0];
        return fileName.includes(designNo);
      }) || null;

      return {
        data: item,
        imageFile: matchedFile,
        imagePreviewUrl: matchedFile ? URL.createObjectURL(matchedFile) : null
      };
    });
  }, [filteredItems, imageFiles]);

  // Handlers
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImageFiles(Array.from(e.target.files));
    }
  };

  const handleDownloadExcel = async () => {
    if (matchedItems.length === 0) return;
    setIsGenerating(true);
    try {
      await generateCatalogExcel(matchedItems, poFilter);
    } catch (err) {
      alert("Error generating Excel file.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadRenamedImages = async () => {
    if (matchedItems.length === 0) return;
    setIsGenerating(true);

    try {
      const zip = new JSZip();
      let count = 0;

      matchedItems.forEach((item) => {
        if (item.imageFile) {
          const originalExt = item.imageFile.name.split('.').pop() || 'jpg';
          const newName = `${item.data['D.NO']}.${originalExt}`;
          zip.file(newName, item.imageFile);
          count++;
        }
      });

      if (count === 0) {
        alert("No matched images to zip.");
        return;
      }

      const content = await zip.generateAsync({ type: "blob" });
      FileSaver.saveAs(content, `PO_${poFilter}_Images.zip`);

    } catch (err) {
      alert("Failed to create zip file.");
    } finally {
      setIsGenerating(false);
    }
  };

  const navigateTo = (view: ViewMode) => {
    setActiveView(view);
    setIsSidebarOpen(false);
    // Reset data search when navigating back to it
    if (view === 'data') setDataSearchTerm('');
  };

  if (loadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-blue-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-700">Loading Inventory Data...</h2>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50">
        <div className="text-center max-w-md p-6 bg-white rounded-lg shadow-xl border border-red-100">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Connection Error</h2>
          <p className="text-slate-600 mb-4">{error}</p>
          <button
            onClick={() => loadData(false)}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const tableColumns = ["PO Number", "Date", "D.NO", "COLOR", "POLISH", "STYLE", "SIZE", "DMY7", "DMY8", "gram", "QTY"];

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">

      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-300 ease-in-out md:relative md:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-16 flex items-center px-6 border-b border-slate-700">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold mr-3">J</div>
          <span className="font-bold text-lg tracking-tight">Jewelry Gen</span>
          <button className="ml-auto md:hidden text-slate-400 hover:text-white" onClick={() => setIsSidebarOpen(false)}>
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 py-6 px-3 space-y-2">
          <button onClick={() => navigateTo('dashboard')} className={`w-full px-3 py-2 flex items-center gap-3 rounded-lg transition-colors ${activeView === 'dashboard' ? 'bg-slate-800 text-blue-400' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
            <LayoutDashboard className="w-5 h-5" />
            <span className="font-medium">Dashboard</span>
          </button>
          <button onClick={() => navigateTo('data')} className={`w-full px-3 py-2 flex items-center gap-3 rounded-lg transition-colors ${activeView === 'data' ? 'bg-slate-800 text-blue-400' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
            <TableIcon className="w-5 h-5" />
            <span className="font-medium">View Data</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-700 space-y-3">
          <a href={GOOGLE_SHEET_EDIT_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-slate-400 hover:text-white text-sm px-2 transition-colors">
            <ExternalLink className="w-4 h-4" />
            Edit in Google Sheets
          </a>
          <button onClick={() => loadData(true)} disabled={syncing} className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-all disabled:opacity-70 disabled:cursor-not-allowed">
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Data'}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="md:hidden bg-white border-b border-slate-200 h-16 flex items-center px-4 justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">J</div>
            <span className="font-bold text-slate-800">Jewelry Gen</span>
          </div>
          <button onClick={() => setIsSidebarOpen(true)} className="text-slate-600">
            <Menu className="w-6 h-6" />
          </button>
        </header>

        {activeView === 'dashboard' ? (
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
            <div className="flex justify-between items-end">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">PO Generator</h1>
                <p className="text-slate-500">Create catalogs and manage images for your orders.</p>
              </div>
              <div className="hidden md:block text-sm text-slate-400">Records: {rawData.length}</div>
            </div>

            <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">1</span>
                Select PO Number
              </h2>
              <div className="flex flex-col md:flex-row gap-4 items-end">
                <div className="w-full md:w-1/2 relative" ref={dropdownRef}>
                  <label className="block text-sm font-medium text-slate-600 mb-1">PO Number</label>

                  {/* Searchable Dropdown Button */}
                  <div
                    onClick={() => setIsPoDropdownOpen(!isPoDropdownOpen)}
                    className="w-full flex items-center justify-between px-4 py-2.5 bg-white border border-slate-300 rounded-lg hover:border-slate-400 transition-all cursor-pointer text-slate-700"
                  >
                    <span className={poFilter ? "text-slate-900 font-medium" : "text-slate-400"}>
                      {poFilter || "Select a PO Number"}
                    </span>
                    <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${isPoDropdownOpen ? 'rotate-180' : ''}`} />
                  </div>

                  {/* Dropdown Panel */}
                  {isPoDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-[60] animate-in fade-in zoom-in-95 duration-100">
                      <div className="p-2 border-b border-slate-100">
                        <div className="relative">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            autoFocus
                            type="text"
                            placeholder="Search PO Number..."
                            className="w-full pl-9 pr-4 py-2 bg-slate-50 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            value={poSearchTerm}
                            onChange={(e) => setPoSearchTerm(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                      <div className="max-h-60 overflow-y-auto p-1 custom-scrollbar">
                        {filteredPOOptions.length > 0 ? (
                          filteredPOOptions.map((po, index) => (
                            <div
                              key={index}
                              onClick={() => {
                                setPoFilter(po);
                                setIsPoDropdownOpen(false);
                                setPoSearchTerm('');
                              }}
                              className={`px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors ${poFilter === po ? 'bg-blue-50 text-blue-700 font-semibold' : 'hover:bg-slate-50 text-slate-600'
                                }`}
                            >
                              {po}
                            </div>
                          ))
                        ) : (
                          <div className="p-4 text-center text-sm text-slate-400 italic">No matches found</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pb-3 text-sm font-medium flex-1 min-h-[40px] flex items-center">
                  {poFilter ? (filteredItems.length > 0 ? (
                    <span className="text-green-600 flex items-center gap-1 animate-in fade-in slide-in-from-left-2">
                      <CheckCircle2 className="w-5 h-5" /> Found {filteredItems.length} items for PO: <span className="font-bold">{poFilter}</span>
                    </span>
                  ) : (
                    <span className="text-orange-500 flex items-center gap-1"><AlertCircle className="w-5 h-5" /> No items found.</span>
                  )) : (<span className="text-slate-400">Please select a PO to begin.</span>)}
                </div>
              </div>
            </section>

            <section className={`bg-white rounded-xl shadow-sm border border-slate-200 p-6 transition-opacity duration-300 ${!poFilter ? 'opacity-50 pointer-events-none grayscale-[0.5]' : 'opacity-100'}`}>
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">2</span>
                  Upload Image Folder
                </h2>
              </div>
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-10 text-center hover:bg-slate-50 transition-colors relative group">
                <input type="file" multiple
                  // @ts-ignore
                  webkitdirectory=""
                  // @ts-ignore
                  directory=""
                  accept="image/*" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                <div className="pointer-events-none">
                  <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform"><Upload className="w-8 h-8" /></div>
                  <p className="text-base font-medium text-slate-700">Click to browse or drag <span className="text-blue-600 font-bold">Folder</span> here</p>
                  <p className="text-sm text-slate-500 mt-1">{imageFiles.length > 0 ? `${imageFiles.length} files selected` : 'Supports JPG, PNG, WEBP'}</p>
                </div>
              </div>
            </section>

            {filteredItems.length > 0 && (
              <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 animate-in slide-in-from-bottom-4 fade-in duration-500">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">3</span>
                  Preview & Export
                </h2>

                <div className="flex flex-col sm:flex-row gap-4 mb-6 p-4 bg-slate-50 rounded-lg border border-slate-100 items-center justify-between">
                  <div className="text-sm text-slate-600">
                    <span className="font-semibold text-slate-900">{matchedItems.filter(i => i.imageFile).length}</span> of <span className="font-semibold text-slate-900">{matchedItems.length}</span> images matched
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button onClick={handleDownloadRenamedImages} disabled={isGenerating || imageFiles.length === 0} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 font-medium text-sm disabled:opacity-50 transition-colors">
                      {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileArchive className="w-4 h-4" />} Images ZIP
                    </button>
                    <button onClick={handleDownloadExcel} disabled={isGenerating} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm shadow-sm hover:shadow disabled:opacity-50 transition-all">
                      {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Download Excel
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {matchedItems.map((item, idx) => (
                    <div key={idx} className="flex border border-slate-200 rounded-lg overflow-hidden bg-white hover:shadow-md transition-shadow group">
                      <div className="w-32 sm:w-40 bg-slate-100 relative flex items-center justify-center border-r border-slate-200 shrink-0">
                        {item.imagePreviewUrl ? (
                          <img src={item.imagePreviewUrl} alt={item.data['D.NO']} className="w-full h-full object-cover absolute inset-0 cursor-pointer hover:scale-105 transition-transform duration-500" onClick={() => window.open(item.imagePreviewUrl!, '_blank')} />
                        ) : (
                          <div className="text-slate-400 flex flex-col items-center p-2 text-center">
                            <ImageIcon className="w-6 h-6 mb-1" />
                            <span className="text-[10px] uppercase font-bold tracking-wider">Missing</span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 p-3 sm:p-4 min-w-0">
                        <div className="border-b border-slate-100 pb-2 mb-2 flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-slate-800 text-sm sm:text-base truncate">D.NO: {item.data['D.NO']}</h3>
                            <p className="text-xs text-slate-500 truncate max-w-[150px]">{item.data['STYLE'] || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-y-1 gap-x-2 text-sm">
                          <div className="truncate"><span className="text-[10px] font-bold text-slate-400 block uppercase">Color</span>{item.data['COLOR'] || '-'}</div>
                          <div className="truncate"><span className="text-[10px] font-bold text-slate-400 block uppercase">Polish</span>{item.data['POLISH'] || '-'}</div>
                          <div className="truncate"><span className="text-[10px] font-bold text-slate-400 block uppercase">Gram</span>{item.data['gram'] || '0'}</div>
                          <div className="truncate"><span className="text-[10px] font-bold text-slate-400 block uppercase">Qty</span>{item.data['QTY'] || '0'}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </main>
        ) : (
          <main className="flex-1 flex flex-col h-full overflow-hidden p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Sheet Data</h1>
                <p className="text-slate-500">Live view of the mapped Google Sheet data.</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search any field..."
                    className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-sm"
                    value={dataSearchTerm}
                    onChange={(e) => setDataSearchTerm(e.target.value)}
                  />
                  {dataSearchTerm && (
                    <button
                      onClick={() => setDataSearchTerm('')}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-2 rounded-lg border border-slate-200">
                  <Filter className="w-3.5 h-3.5" />
                  {filteredRawData.length} Records
                </div>
              </div>
            </div>

            <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
              <div className="flex-1 overflow-auto custom-scrollbar">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                    <tr>
                      {tableColumns.map((key, i) => (
                        <th key={i} className="px-4 py-3 font-semibold text-slate-900 border-b border-slate-200 whitespace-nowrap bg-slate-50">{key}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRawData.length > 0 ? (
                      filteredRawData.map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                          {tableColumns.map((key, j) => (
                            <td key={j} className="px-4 py-2 border-b border-slate-50 whitespace-nowrap max-w-[200px] truncate" title={row[key]}>{row[key]}</td>
                          ))}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={tableColumns.length} className="px-4 py-12 text-center text-slate-400 italic">
                          No results found matching your search.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </main>
        )}
      </div>
    </div>
  );
};

export default App;