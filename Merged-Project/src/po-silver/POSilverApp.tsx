import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Plus,
  Trash2,
  Save,
  Package,
  Home,
  FileText,
  Settings,
  RefreshCw,
  CheckCircle,
  Menu,
  ChevronLeft,
  ChevronRight,
  Scale,
  DollarSign,
  Tag,
  Layers,
  RotateCcw,
  ExternalLink,
  FileSpreadsheet,
  Search,
  Upload,
  Download,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FileArchive,
  X,
  ChevronDown,
  Filter
} from 'lucide-react';
import { OrderItem, JewelryItem, MatchedItem } from './types';
import MultiSelect from './components/MultiSelect';
import { fetchAndParseCSV } from './services/csvService';
import { generateCatalogExcel } from './services/excelService';
import JSZip from 'jszip';
import FileSaver from 'file-saver';

const DEFAULT_MASTER_CSV = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT5WSKTuEwep3u98kF7AlxVdqRVUYCPfSUf5z4xeyoTCEXPznnW-3RtB2X3eCWcmC7OXSM-E8w1XL3x/pub?output=csv";
const DEFAULT_REPORTS_CSV = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQHi_IPhOWAEqMz0zmDz9caDzp2tIem0V-S-589AMJpWNUmkw0DoLZUYCHByS_x0j4dKYmzh-_sCzJy/pub?output=csv";
const DEFAULT_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxrCOh7ER1vNF3M_EeyE2zZCgBL9zGhSnoxGRZXMgcamaCJShyZG_TKwaVp6hoZ79Iz/exec";
const EXTERNAL_REPORT_URL = "https://ai.studio/apps/drive/1pRTBlqJXCIgInuuf-F8bRvpmc9xxe_Lr?fullscreenApplet=true";

const generateId = () => Math.random().toString(36).substr(2, 9);

const parseCSV = (text: string) => {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentVal = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];
    if (inQuotes) {
      if (char === '"' && nextChar === '"') { currentVal += '"'; i++; }
      else if (char === '"') inQuotes = false;
      else currentVal += char;
    } else {
      if (char === '"') inQuotes = true;
      else if (char === ',') { currentRow.push(currentVal.trim()); currentVal = ''; }
      else if (char === '\n' || char === '\r') {
        if (currentVal || currentRow.length > 0) currentRow.push(currentVal.trim());
        if (currentRow.length > 0) rows.push(currentRow);
        currentRow = []; currentVal = '';
        if (char === '\r' && nextChar === '\n') i++;
      } else currentVal += char;
    }
  }
  if (currentVal || currentRow.length > 0) { currentRow.push(currentVal.trim()); rows.push(currentRow); }
  return rows;
};

interface EntryState {
  designNo: string;
  comboId: string;
  level1: string;
  level2: string;
  set: string;
  colors: string[];
  polishes: string[];
  styles: string[];
  sizes: string[];
  dummy7: string;
  dummy8: string;
  mrp: string;
  purchasePrice: string;
  quantity: string;
  grams: string;
}

const INITIAL_ENTRY_STATE: EntryState = {
  designNo: '', comboId: '', level1: '', level2: '', set: '', colors: [],
  polishes: [], styles: [], sizes: [], dummy7: '', dummy8: '', mrp: '', purchasePrice: '', quantity: '1', grams: ''
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<'home' | 'settings' | 'reports' | 'sheetData'>('home');
  const [isSidebarVisible, setIsSidebarVisible] = useState(false);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);

  const [scriptUrl, setScriptUrl] = useState(DEFAULT_SCRIPT_URL);
  const [reportsCsvUrl, setReportsCsvUrl] = useState(DEFAULT_REPORTS_CSV);
  const [masterCsvUrl, setMasterCsvUrl] = useState(DEFAULT_MASTER_CSV);

  const [items, setItems] = useState<OrderItem[]>([]);
  const [rawMasterData, setRawMasterData] = useState<Record<string, string>[]>([]);
  const [reportData, setReportData] = useState<string[][]>([]);
  const [reportHeaders, setReportHeaders] = useState<string[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<string>("");
  const [newItem, setNewItem] = useState<EntryState>(INITIAL_ENTRY_STATE);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);

  // Reports state (merged from PO-Excel-download)
  const [reportsInventory, setReportsInventory] = useState<JewelryItem[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [poFilter, setPoFilter] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPoDropdownOpen, setIsPoDropdownOpen] = useState(false);
  const [poSearchTerm, setPoSearchTerm] = useState('');
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const storedScript = localStorage.getItem('cfg_script_url');
    const storedReports = localStorage.getItem('cfg_reports_csv');
    const storedMaster = localStorage.getItem('cfg_master_csv');
    if (storedScript) setScriptUrl(storedScript);
    if (storedReports) setReportsCsvUrl(storedReports);
    if (storedMaster) setMasterCsvUrl(storedMaster);
  }, []);

  useEffect(() => {
    if (masterCsvUrl) fetchSheetData();
    if (reportsCsvUrl) fetchReportData();
  }, [masterCsvUrl, reportsCsvUrl]);

  // Reports logic (merged from PO-Excel-download)
  const loadReportsInventory = useCallback(async (isSync = false) => {
    setLoadingReports(true);
    try {
      const data = await fetchAndParseCSV(reportsCsvUrl);
      setReportsInventory(data);
    } catch (err) {
      console.error("Failed to load reports data", err);
    } finally {
      setLoadingReports(false);
    }
  }, [reportsCsvUrl]);

  useEffect(() => {
    loadReportsInventory();
  }, [loadReportsInventory]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsPoDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const uniquePOs = useMemo(() => {
    const pos = new Set<string>();
    reportsInventory.forEach(item => {
      const val = item['PO Number'];
      if (val && val.trim()) pos.add(val.trim());
    });
    return Array.from(pos).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [reportsInventory]);

  const filteredPOOptions = useMemo(() => {
    return uniquePOs.filter(po => po.toLowerCase().includes(poSearchTerm.toLowerCase()));
  }, [uniquePOs, poSearchTerm]);

  const filteredReportsItems = useMemo(() => {
    if (!poFilter.trim()) return [];
    return reportsInventory.filter(item => {
      const poVal = item['PO Number'] || '';
      return poVal.toString().trim() === poFilter.trim();
    });
  }, [reportsInventory, poFilter]);

  const matchedItems: MatchedItem[] = useMemo(() => {
    return filteredReportsItems.map(item => {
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
  }, [filteredReportsItems, imageFiles]);

  const handleReportsFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setImageFiles(Array.from(e.target.files));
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

  const fetchSheetData = async () => {
    try {
      const response = await fetch(`${masterCsvUrl}${masterCsvUrl.includes('?') ? '&' : '?'}t=${Date.now()}`);
      const text = await response.text();
      const rows = parseCSV(text);
      if (rows.length < 2) return;
      const headers = rows[0].map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
      const keyMap: Record<string, string> = {
        'designno': 'designNo', 'level1': 'level1', 'level2': 'level2', 'set': 'set',
        'brand': 'brand', 'color': 'color', 'polish': 'polish', 'style': 'style',
        'size': 'size', 'dummy7': 'dummy7', 'dummy8': 'dummy8', 'mrp': 'mrp', 'purchaseprice': 'purchasePrice', 'grams': 'grams',
        'comboid': 'comboId', 'combo': 'comboId'
      };
      const parsedRows: Record<string, string>[] = [];
      for (let i = 1; i < rows.length; i++) {
        const rowObj: Record<string, string> = {};
        let hasData = false;
        rows[i].forEach((cell, idx) => {
          const mappedKey = keyMap[headers[idx]];
          if (mappedKey) { rowObj[mappedKey] = cell; if (cell) hasData = true; }
        });
        if (hasData) parsedRows.push(rowObj);
      }
      setRawMasterData(parsedRows);
    } catch (e) { console.error(e); }
  };

  const fetchReportData = async () => {
    try {
      const response = await fetch(`${reportsCsvUrl}${reportsCsvUrl.includes('?') ? '&' : '?'}t=${Date.now()}`);
      const text = await response.text();
      const rows = parseCSV(text);
      if (rows.length > 0) { setReportHeaders(rows[0]); setReportData(rows.slice(1)); }
    } catch (e) { console.error(e); }
  };

  const getReportHeaderIdx = (k: string) => reportHeaders.findIndex(h => h.toLowerCase().replace(/[^a-z0-9]/g, '').includes(k.toLowerCase()));

  const getUsedIds = (key: string) => {
    const used = new Set<string>();
    rawMasterData.forEach(r => { const val = r[key === 'designno' ? 'designNo' : key]; if (val) used.add(val.toUpperCase()); });
    const idx = getReportHeaderIdx(key === 'designno' ? 'designno' : 'combo');
    if (idx >= 0) reportData.forEach(r => { const val = r[idx]; if (val) used.add(val.toUpperCase()); });
    items.forEach(i => { const val = key === 'designno' ? i.designNo : i.comboId; if (val) used.add(val.toUpperCase()); });
    return used;
  };

  const generateUniqueDesignNo = () => {
    const used = getUsedIds('designno');
    for (let i = 0; i < 5000; i++) {
      const r = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000;
      const candidate = `K${r}`;
      if (!used.has(candidate)) return candidate;
    }
    return `K${Date.now().toString().slice(-4)}`;
  };

  const generateUniqueComboId = (excludeSet?: Set<string>) => {
    const used = getUsedIds('comboId');
    for (let i = 0; i < 5000; i++) {
      const r = Math.floor(Math.random() * (999999 - 100000 + 1)) + 100000;
      const candidate = `C${r}`;
      if (!used.has(candidate) && (!excludeSet || !excludeSet.has(candidate))) return candidate;
    }
    return `C${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 99)}`;
  };

  const generateUniquePONo = () => {
    const used = new Set<string>();
    const idx = getReportHeaderIdx('po');
    if (idx >= 0) reportData.forEach(r => { if (r[idx]) used.add(r[idx].toUpperCase()); });
    for (let i = 0; i < 5000; i++) {
      const r = Math.floor(Math.random() * (5000 - 1 + 1)) + 1;
      const candidate = `KS silver (PO-${r.toString().padStart(2, '0')})`;
      if (!used.has(candidate.toUpperCase())) return candidate;
    }
    return `KS silver (PO-${Date.now().toString().slice(-4)})`;
  };

  const nextDesignNoPlaceholder = useMemo(() => generateUniqueDesignNo(), [items.length, reportData.length, rawMasterData.length]);
  const nextPONumber = useMemo(() => generateUniquePONo(), [reportData.length]);

  const getUniqueValues = (key: string, filter?: { [field: string]: string }) => {
    const vals = new Set<string>();
    rawMasterData.forEach(r => {
      let isMatch = true;
      if (filter) {
        Object.entries(filter).forEach(([fKey, fValue]) => {
          if (fValue && r[fKey] && r[fKey].toLowerCase() !== fValue.toLowerCase()) {
            isMatch = false;
          }
        });
      }
      if (isMatch && r[key]) {
        (r[key] || '').split(',').forEach(v => v.trim() && vals.add(v.trim()));
      }
    });

    // For 'brand', we strictly only want values defined in the master data (Master CSV)
    // To ignore historical/report data for brands, we skip the block below for the 'brand' key.
    if (!filter && key !== 'brand') {
      items.forEach(i => (String((i as any)[key]) || '').split(',').forEach(v => v.trim() && vals.add(v.trim())));
      const idx = getReportHeaderIdx(key);
      if (idx >= 0) reportData.forEach(r => (r[idx] || '').split(',').forEach(v => v.trim() && vals.add(v.trim())));
    }
    return Array.from(vals).sort();
  };

  const handleEntryChange = (key: keyof EntryState, val: any) => {
    setNewItem(prev => {
      let updated = { ...prev, [key]: val };
      if (key === 'designNo' && val.length > 1) {
        const match = rawMasterData.find(r => r.designNo?.toLowerCase() === val.toLowerCase().trim());
        if (match) {
          updated = {
            ...updated,
            comboId: match.comboId || updated.comboId,
            level1: match.level1 || updated.level1,
            level2: match.level2 || updated.level2,
            set: match.set || updated.set,
            mrp: match.mrp || updated.mrp,
            purchasePrice: match.purchasePrice || updated.purchasePrice,
            grams: match.grams || updated.grams,
            dummy7: match.dummy7 || updated.dummy7,
            dummy8: match.dummy8 || updated.dummy8
          };
        }
      }
      if (key === 'level1') {
        updated.level2 = '';
        updated.set = '';
      }
      return updated;
    });
  };

  const updateItemField = (id: string, field: keyof OrderItem, value: any) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        let finalVal = value;
        if (['quantity', 'mrp', 'purchasePrice', 'grams'].includes(field as string)) {
          finalVal = parseFloat(value) || 0;
        }
        return { ...item, [field]: finalVal };
      }
      return item;
    }));
  };

  const handleAddItem = () => {
    if (!selectedVendor) return alert("Select Brand!");
    const designNo = newItem.designNo.trim() || generateUniqueDesignNo();
    const colors = newItem.colors.length ? newItem.colors : [''];
    const polishes = newItem.polishes.length ? newItem.polishes : [''];
    const styles = newItem.styles.length ? newItem.styles : [''];
    const sizes = newItem.sizes.length ? newItem.sizes : [''];
    const lines: OrderItem[] = [];
    const localUsed = new Set<string>();

    colors.forEach(c => {
      polishes.forEach(p => {
        styles.forEach(st => {
          sizes.forEach(sz => {
            const existingCombo = rawMasterData.find(r =>
              r.designNo === designNo &&
              r.color === c &&
              r.size === sz &&
              r.polish === p
            );

            const cid = newItem.comboId.trim() || (existingCombo ? existingCombo.comboId : generateUniqueComboId(localUsed));
            if (!newItem.comboId.trim() && !existingCombo) localUsed.add(cid);

            lines.push({
              id: generateId(),
              comboId: cid,
              designNo,
              level1: newItem.level1,
              level2: newItem.level2,
              set: newItem.set,
              brand: selectedVendor,
              color: c,
              polish: p,
              style: st,
              size: sz,
              dummy7: newItem.dummy7,
              dummy8: newItem.dummy8,
              mrp: parseFloat(newItem.mrp) || 0,
              purchasePrice: parseFloat(newItem.purchasePrice) || 0,
              quantity: parseFloat(newItem.quantity) || 1,
              grams: parseFloat(newItem.grams) || 0
            });
          });
        });
      });
    });

    setItems(prev => [...prev, ...lines]);
    setNewItem(INITIAL_ENTRY_STATE);
  };

  const executeSave = () => {
    setShowSaveConfirm(false); setSaveStatus('saving');
    const payload = { poNumber: nextPONumber, vendor: selectedVendor, items };
    fetch(scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
      .then(() => { setSaveStatus('saved'); setItems([]); setTimeout(() => { setSaveStatus('idle'); fetchReportData(); }, 3000); })
      .catch(() => setSaveStatus('error'));
  };

  const handleOpenReports = () => {
    window.open(EXTERNAL_REPORT_URL, '_blank');
  };

  const tableInputStyles = "w-full bg-transparent border-none px-1 py-0.5 text-[11px] focus:ring-1 focus:ring-blue-500 rounded focus:bg-white hover:bg-white/50 transition-colors outline-none";
  const sidebarExpanded = isSidebarVisible || isSidebarHovered;

  return (
    <div className="flex h-screen bg-gray-50 font-sans text-gray-900 overflow-hidden relative">
      {/* Invisible Sidebar Trigger Edge */}
      <div
        onMouseEnter={() => setIsSidebarHovered(true)}
        className="fixed inset-y-0 left-0 w-3 z-[60] cursor-pointer"
      />

      <aside
        onMouseEnter={() => setIsSidebarHovered(true)}
        onMouseLeave={() => setIsSidebarHovered(false)}
        className={`bg-slate-900 text-white flex flex-col transition-all duration-300 shadow-xl z-50 fixed inset-y-0 left-0 lg:relative ${sidebarExpanded ? 'w-64' : 'w-16'}`}
      >
        <div className="h-16 flex items-center justify-center border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 overflow-hidden px-4">
            <div className="bg-blue-500 p-1.5 rounded-lg shrink-0"><Package className="w-5 h-5 text-white" /></div>
            {sidebarExpanded && <span className="font-bold text-xl tracking-tight whitespace-nowrap animate-in fade-in slide-in-from-left-2 duration-300">SmartPO</span>}
          </div>
        </div>
        <nav className="flex-1 py-6 flex flex-col gap-2 px-3 overflow-hidden">
          <button onClick={() => setCurrentView('home')} className={`flex items-center gap-3 p-3 rounded-lg transition-all ${currentView === 'home' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
            <Home className="w-5 h-5 shrink-0" />
            {sidebarExpanded && <span className="font-medium whitespace-nowrap">Home</span>}
          </button>
          <button onClick={() => setCurrentView('reports')} className={`flex items-center gap-3 p-3 rounded-lg transition-all ${currentView === 'reports' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white group'}`}>
            <FileText className="w-5 h-5 shrink-0" />
            {sidebarExpanded && (
              <div className="flex items-center justify-between flex-1">
                <span className="font-medium whitespace-nowrap">Reports</span>
              </div>
            )}
          </button>
          <button onClick={handleOpenReports} className="flex items-center gap-3 p-3 rounded-lg transition-all text-slate-400 hover:bg-slate-800 hover:text-white group">
            <FileSpreadsheet className="w-5 h-5 shrink-0" />
            {sidebarExpanded && (
              <div className="flex items-center justify-between flex-1">
                <span className="font-medium whitespace-nowrap">View Report</span>
                <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            )}
          </button>
          <button onClick={() => setCurrentView('sheetData')} className={`flex items-center gap-3 p-3 rounded-lg transition-all ${currentView === 'sheetData' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
            <Layers className="w-5 h-5 shrink-0" />
            {sidebarExpanded && <span className="font-medium whitespace-nowrap">Sheet Data</span>}
          </button>
          <button onClick={() => setCurrentView('settings')} className={`flex items-center gap-3 p-3 rounded-lg transition-all mt-auto ${currentView === 'settings' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
            <Settings className="w-5 h-5 shrink-0" />
            {sidebarExpanded && <span className="font-medium whitespace-nowrap">Settings</span>}
          </button>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 transition-all">
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 shadow-sm z-30 shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarVisible(!isSidebarVisible)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors">
              <Menu className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-bold text-gray-800 capitalize">{currentView}</h2>
          </div>
          <div className="flex items-center gap-4">
            {currentView === 'home' && (
              <>
                <div className="hidden lg:flex items-center gap-2 bg-blue-50 px-3 py-1 rounded-md border border-blue-100">
                  <span className="text-[10px] text-blue-600 font-bold uppercase">PO:</span>
                  <span className="text-sm font-bold text-blue-800">{nextPONumber}</span>
                </div>
                <select value={selectedVendor} onChange={(e) => setSelectedVendor(e.target.value)} className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg block w-48 p-1.5 focus:ring-blue-500 focus:border-blue-500 font-medium shadow-sm outline-none">
                  <option value="">-- Select Brand --</option>
                  {getUniqueValues('brand').map((v, i) => <option key={i} value={v}>{v}</option>)}
                </select>
                <button onClick={() => setShowSaveConfirm(true)} disabled={!selectedVendor || !items.length} className="flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-300 font-medium text-sm transition-all shadow-md"><Save className="w-4 h-4" /> Save Order</button>
              </>
            )}
            {saveStatus === 'saving' && <span className="text-xs text-blue-600 animate-pulse font-bold">Saving...</span>}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-gray-50/50">
          {currentView === 'home' && (
            <div className="max-w-[1920px] mx-auto space-y-6">
              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-blue-600" />
                    <h3 className="font-bold text-gray-800 uppercase text-xs tracking-wider">Purchase Order Detail</h3>
                  </div>
                  <button
                    onClick={() => setNewItem(INITIAL_ENTRY_STATE)}
                    className="flex items-center gap-1.5 px-3 py-1 text-[10px] font-bold text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg border border-transparent hover:border-red-100 transition-all uppercase tracking-widest"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Clear Form
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Design No</label>
                    <input type="text" list="list-dn" value={newItem.designNo} onChange={e => handleEntryChange('designNo', e.target.value)} placeholder={nextDesignNoPlaceholder} className="border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none w-full" />
                    <datalist id="list-dn">{getUniqueValues('designNo', newItem.level1 ? { level1: newItem.level1 } : undefined).map(v => <option key={v} value={v} />)}</datalist>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Combo ID</label>
                    <input type="text" value={newItem.comboId} onChange={e => handleEntryChange('comboId', e.target.value)} placeholder="Auto-gen" className="border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none w-full bg-gray-50 font-mono text-xs" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Level 1</label>
                    <input type="text" list="list-l1" value={newItem.level1} onChange={e => handleEntryChange('level1', e.target.value)} placeholder="Category" className="border border-gray-300 rounded-md px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 w-full" />
                    <datalist id="list-l1">{getUniqueValues('level1').map(v => <option key={v} value={v} />)}</datalist>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Level 2</label>
                    <input type="text" list="list-l2" value={newItem.level2} onChange={e => handleEntryChange('level2', e.target.value)} placeholder="Sub-Category" className="border border-gray-300 rounded-md px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 w-full" />
                    <datalist id="list-l2">{getUniqueValues('level2', newItem.level1 ? { level1: newItem.level1 } : undefined).map(v => <option key={v} value={v} />)}</datalist>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Set</label>
                    <input type="text" list="list-set" value={newItem.set} onChange={e => handleEntryChange('set', e.target.value)} placeholder="Set Name" className="border border-gray-300 rounded-md px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 w-full" />
                    <datalist id="list-set">{getUniqueValues('set', newItem.level1 ? { level1: newItem.level1 } : undefined).map(v => <option key={v} value={v} />)}</datalist>
                  </div>
                  <MultiSelect label="Color" value={newItem.colors} onChange={v => handleEntryChange('colors', v)} options={getUniqueValues('color', newItem.level1 ? { level1: newItem.level1 } : undefined)} />
                  <MultiSelect label="Polish" value={newItem.polishes} onChange={v => handleEntryChange('polishes', v)} options={getUniqueValues('polish', newItem.level1 ? { level1: newItem.level1 } : undefined)} />
                  <MultiSelect label="Style" value={newItem.styles} onChange={v => handleEntryChange('styles', v)} options={getUniqueValues('style', newItem.level1 ? { level1: newItem.level1 } : undefined)} />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 items-end bg-gray-50 p-4 rounded-lg border border-gray-100">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Size</label>
                    <MultiSelect label="" value={newItem.sizes} onChange={v => handleEntryChange('sizes', v)} options={getUniqueValues('size', newItem.level1 ? { level1: newItem.level1 } : undefined)} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Dummy 7</label>
                    <input type="text" list="list-d7" value={newItem.dummy7} onChange={e => handleEntryChange('dummy7', e.target.value)} placeholder="Extra Detail" className="border border-gray-300 rounded-md px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 w-full bg-white" />
                    <datalist id="list-d7">{getUniqueValues('dummy7', newItem.level1 ? { level1: newItem.level1 } : undefined).map(v => <option key={v} value={v} />)}</datalist>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Dummy 8</label>
                    <input type="text" list="list-d8" value={newItem.dummy8} onChange={e => handleEntryChange('dummy8', e.target.value)} placeholder="Misc Detail" className="border border-gray-300 rounded-md px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 w-full bg-white" />
                    <datalist id="list-d8">{getUniqueValues('dummy8', newItem.level1 ? { level1: newItem.level1 } : undefined).map(v => <option key={v} value={v} />)}</datalist>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase flex items-center gap-1"><DollarSign className="w-3 h-3" /> Purchase Price</label>
                    <input type="number" value={newItem.purchasePrice} onChange={e => handleEntryChange('purchasePrice', e.target.value)} placeholder="0.00" className="border border-gray-300 bg-white rounded-md px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 w-full" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-purple-600 uppercase flex items-center gap-1"><DollarSign className="w-3 h-3" /> MRP</label>
                    <input type="number" value={newItem.mrp} onChange={e => handleEntryChange('mrp', e.target.value)} placeholder="0.00" className="border border-purple-200 bg-purple-50 rounded-md px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-purple-500 w-full font-bold" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-blue-600 uppercase flex items-center gap-1"><Scale className="w-3 h-3" /> Grams</label>
                    <input type="number" step="0.01" value={newItem.grams} onChange={e => handleEntryChange('grams', e.target.value)} placeholder="0.00" className="border border-blue-200 rounded-md px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 w-full bg-blue-50/30 font-semibold" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-gray-700 uppercase">Quantity</label>
                    <input type="number" value={newItem.quantity} onChange={e => handleEntryChange('quantity', e.target.value)} className="border border-gray-300 rounded-md px-3 py-1.5 text-sm outline-none font-black w-full bg-white" />
                  </div>
                  <div>
                    <button onClick={handleAddItem} className="bg-slate-900 hover:bg-black text-white font-bold py-2 px-4 rounded-md shadow-lg flex items-center justify-center gap-2 transition-all w-full text-sm">
                      <Plus className="w-4 h-4" /> ADD TO LIST
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
                <div className="overflow-x-auto flex-1 custom-scrollbar">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead className="bg-gray-100 sticky top-0 z-20 text-gray-600 font-bold uppercase tracking-wider">
                      <tr>
                        <th className="p-3 border-b border-r text-center w-8">#</th>
                        <th className="p-3 border-b min-w-[100px]">Combo ID</th>
                        <th className="p-3 border-b min-w-[100px]">Design No</th>
                        <th className="p-3 border-b min-w-[150px]">Level 1 & 2</th>
                        <th className="p-3 border-b min-w-[60px]">Set</th>
                        <th className="p-3 border-b min-w-[90px]">Color</th>
                        <th className="p-3 border-b min-w-[90px]">Polish</th>
                        <th className="p-3 border-b min-w-[90px]">Style</th>
                        <th className="p-3 border-b min-w-[70px]">Size</th>
                        <th className="p-3 border-b min-w-[70px]">Grams</th>
                        <th className="p-3 border-b min-w-[80px]">MRP</th>
                        <th className="p-3 border-b min-w-[90px]">Purchase Price</th>
                        <th className="p-3 border-b min-w-[70px]">Qty</th>
                        <th className="p-3 border-b min-w-[90px]">Total</th>
                        <th className="p-3 border-b border-l w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {items.map((i, idx) => (
                        <tr key={i.id} className="hover:bg-blue-50/50 transition-colors group">
                          <td className="p-3 border-r text-center text-gray-400">{idx + 1}</td>
                          <td className="p-3 font-mono text-blue-700 font-semibold">{i.comboId}</td>
                          <td className="p-3 font-bold text-gray-800">{i.designNo}</td>
                          <td className="p-3">
                            <div className="font-bold text-gray-800">{i.level1}</div>
                            <div className="text-[10px] text-gray-400 font-medium">{i.level2}</div>
                          </td>
                          <td className="p-3 text-gray-600">{i.set || '-'}</td>
                          <td className="p-2">
                            <input type="text" list="list-color" value={i.color} onChange={e => updateItemField(i.id, 'color', e.target.value)} className={`${tableInputStyles} font-medium`} placeholder="-" />
                          </td>
                          <td className="p-2">
                            <input type="text" list="list-polish" value={i.polish} onChange={e => updateItemField(i.id, 'polish', e.target.value)} className={`${tableInputStyles} italic text-gray-500`} placeholder="-" />
                          </td>
                          <td className="p-2">
                            <input type="text" list="list-style" value={i.style} onChange={e => updateItemField(i.id, 'style', e.target.value)} className={`${tableInputStyles} text-gray-600`} placeholder="-" />
                          </td>
                          <td className="p-2">
                            <input type="text" list="list-size" value={i.size} onChange={e => updateItemField(i.id, 'size', e.target.value)} className={`${tableInputStyles} text-gray-600`} placeholder="-" />
                          </td>
                          <td className="p-2">
                            <input type="number" step="0.01" value={i.grams} onChange={e => updateItemField(i.id, 'grams', e.target.value)} className={`${tableInputStyles} font-bold text-blue-600`} placeholder="0.00" />
                          </td>
                          <td className="p-2 bg-purple-50/20">
                            <input type="number" value={i.mrp} onChange={e => updateItemField(i.id, 'mrp', e.target.value)} className={`${tableInputStyles} font-bold text-purple-600`} placeholder="0" />
                          </td>
                          <td className="p-2">
                            <input type="number" value={i.purchasePrice} onChange={e => updateItemField(i.id, 'purchasePrice', e.target.value)} className={`${tableInputStyles} text-gray-500`} placeholder="0" />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={i.quantity}
                              onChange={(e) => updateItemField(i.id, 'quantity', e.target.value)}
                              className="w-full border-none bg-transparent rounded px-1 py-0.5 text-center font-black focus:ring-1 focus:ring-blue-500 outline-none text-gray-900 hover:bg-white focus:bg-white transition-all"
                            />
                          </td>
                          <td className="p-3 font-bold text-gray-900">₹{(i.purchasePrice * i.quantity).toLocaleString()}</td>
                          <td className="p-3 border-l text-center">
                            <button onClick={() => setItems(items.filter(x => x.id !== i.id))} className="text-gray-300 hover:text-red-600 transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <datalist id="list-color">{getUniqueValues('color').map(v => <option key={v} value={v} />)}</datalist>
                <datalist id="list-polish">{getUniqueValues('polish').map(v => <option key={v} value={v} />)}</datalist>
                <datalist id="list-style">{getUniqueValues('style').map(v => <option key={v} value={v} />)}</datalist>
                <datalist id="list-size">{getUniqueValues('size').map(v => <option key={v} value={v} />)}</datalist>
                <datalist id="list-d7">{getUniqueValues('dummy7').map(v => <option key={v} value={v} />)}</datalist>
                <datalist id="list-d8">{getUniqueValues('dummy8').map(v => <option key={v} value={v} />)}</datalist>

                <div className="bg-gray-100 border-t p-4 flex justify-between items-center text-xs font-bold text-gray-500 uppercase tracking-widest">
                  <div className="flex gap-6">
                    <span className="bg-white px-3 py-1 rounded shadow-sm border">Lines: {items.length}</span>
                    <span className="bg-white px-3 py-1 rounded shadow-sm border">Unique Design: {new Set(items.map(i => i.designNo)).size}</span>
                  </div>
                  <div className="flex gap-6 items-center">
                    <span className="text-blue-600 flex items-center gap-1"><Scale className="w-3 h-3" /> {items.reduce((acc, i) => acc + (i.grams * i.quantity), 0).toFixed(2)}g</span>
                    <span className="text-gray-900 bg-white px-3 py-1 rounded shadow-sm border">Total Qty: {items.reduce((acc, i) => acc + (i.quantity || 0), 0)}</span>
                    <span className="text-blue-700 bg-blue-50 px-4 py-2 rounded-lg shadow-inner border border-blue-100 text-sm">
                      Payable: ₹{items.reduce((acc, i) => acc + (i.purchasePrice * i.quantity), 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentView === 'reports' && (
            <div className="max-w-[1920px] mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex justify-between items-end mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">PO Excel Generator</h1>
                  <p className="text-slate-500">Search POs and generate catalogs with images.</p>
                </div>
                <div className="text-sm text-slate-400 bg-white px-3 py-1 rounded-full border shadow-sm">
                  {reportsInventory.length} Records Loaded
                </div>
              </div>

              <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">1</span>
                  Select PO Number
                </h2>
                <div className="flex flex-col md:flex-row gap-4 items-end">
                  <div className="w-full md:w-1/2 relative" ref={dropdownRef}>
                    <label className="block text-sm font-medium text-slate-600 mb-1 uppercase text-[10px] font-bold">PO Number</label>
                    <div
                      onClick={() => setIsPoDropdownOpen(!isPoDropdownOpen)}
                      className="w-full flex items-center justify-between px-4 py-2.5 bg-white border border-slate-300 rounded-lg hover:border-slate-400 transition-all cursor-pointer text-slate-700 shadow-sm"
                    >
                      <span className={poFilter ? "text-slate-900 font-bold" : "text-slate-400"}>
                        {poFilter || "Select a PO Number"}
                      </span>
                      <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${isPoDropdownOpen ? 'rotate-180' : ''}`} />
                    </div>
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
                                className={`px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors ${poFilter === po ? 'bg-blue-50 text-blue-700 font-bold' : 'hover:bg-slate-50 text-slate-600'}`}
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
                    {poFilter ? (filteredReportsItems.length > 0 ? (
                      <span className="text-green-600 flex items-center gap-1 animate-in fade-in slide-in-from-left-2">
                        <CheckCircle2 className="w-5 h-5" /> Found {filteredReportsItems.length} items for PO: <span className="font-bold underline">{poFilter}</span>
                      </span>
                    ) : (
                      <span className="text-orange-500 flex items-center gap-1"><AlertCircle className="w-5 h-5" /> No items found.</span>
                    )) : (<span className="text-slate-400 font-medium">Please select a PO to begin.</span>)}
                  </div>
                  <button onClick={() => loadReportsInventory(true)} className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm font-bold transition-all border">
                    <RefreshCw className={`w-4 h-4 ${loadingReports ? 'animate-spin' : ''}`} />
                    Sync
                  </button>
                </div>
              </section>

              <section className={`bg-white rounded-xl shadow-sm border border-slate-200 p-6 transition-opacity duration-300 ${!poFilter ? 'opacity-50 pointer-events-none grayscale-[0.5]' : 'opacity-100'}`}>
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">2</span>
                  Upload Image Folder
                </h2>
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-10 text-center hover:bg-slate-50 transition-colors relative group bg-slate-50/50">
                  <input type="file" multiple
                    // @ts-ignore
                    webkitdirectory=""
                    // @ts-ignore
                    directory=""
                    accept="image/*" onChange={handleReportsFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                  <div className="pointer-events-none">
                    <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform shadow-inner"><Upload className="w-8 h-8" /></div>
                    <p className="text-base font-bold text-slate-700">Click to browse or drag <span className="text-blue-600 underline">Image Folder</span> here</p>
                    <p className="text-xs text-slate-500 mt-2 font-medium">{imageFiles.length > 0 ? `${imageFiles.length} files selected` : 'Renames images based on D.NO automatically'}</p>
                  </div>
                </div>
              </section>

              {filteredReportsItems.length > 0 && (
                <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 animate-in slide-in-from-bottom-4 fade-in duration-500">
                  <div className="flex flex-col sm:flex-row gap-4 mb-6 p-4 bg-slate-900 text-white rounded-xl items-center justify-between shadow-lg">
                    <div className="text-sm font-medium">
                      Matched <span className="text-blue-400 font-bold text-lg">{matchedItems.filter(i => i.imageFile).length}</span> of <span className="font-bold text-lg">{matchedItems.length}</span> items
                    </div>
                    <div className="flex gap-3 w-full sm:w-auto">
                      <button onClick={handleDownloadRenamedImages} disabled={isGenerating || imageFiles.length === 0} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-800 text-white border border-slate-700 rounded-lg hover:bg-slate-700 font-bold text-xs uppercase tracking-widest disabled:opacity-50 transition-all">
                        {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileArchive className="w-4 h-4" />} Images ZIP
                      </button>
                      <button onClick={handleDownloadExcel} disabled={isGenerating} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-bold text-xs uppercase tracking-widest shadow-lg disabled:opacity-50 transition-all">
                        {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Export Excel
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                    {matchedItems.map((item, idx) => (
                      <div key={idx} className="flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-white hover:shadow-xl transition-all group relative border-b-4 border-b-slate-100 hover:border-b-blue-500">
                        <div className="aspect-square bg-slate-50 relative flex items-center justify-center border-b border-slate-100 overflow-hidden">
                          {item.imagePreviewUrl ? (
                            <img src={item.imagePreviewUrl} alt={item.data['D.NO']} className="w-full h-full object-cover cursor-pointer hover:scale-110 transition-transform duration-700" onClick={() => window.open(item.imagePreviewUrl!, '_blank')} />
                          ) : (
                            <div className="text-slate-300 flex flex-col items-center">
                              <ImageIcon className="w-12 h-12 mb-2 opacity-20" />
                              <span className="text-[10px] uppercase font-black tracking-tighter opacity-40">No Image</span>
                            </div>
                          )}
                          <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-md text-white text-[10px] font-black px-2 py-1 rounded shadow-lg uppercase tracking-widest">{item.data['D.NO']}</div>
                        </div>

                        <div className="p-4 space-y-3">
                          <div className="flex justify-between items-start">
                            <div className="min-w-0 flex-1">
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">{item.data['Level1']}</div>
                              <div className="font-black text-slate-800 truncate">{item.data['STYLE'] || 'Standard'}</div>
                            </div>
                            <div className="bg-blue-50 text-blue-700 text-[10px] font-black px-2 py-1 rounded">QTY: {item.data['QTY']}</div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div className="bg-slate-50 p-2 rounded border border-slate-100">
                              <span className="text-slate-400 block uppercase font-bold mb-1">Color/Polish</span>
                              <span className="font-bold text-slate-700 line-clamp-1">{item.data['COLOR']} / {item.data['POLISH']}</span>
                            </div>
                            <div className="bg-slate-50 p-2 rounded border border-slate-100">
                              <span className="text-slate-400 block uppercase font-bold mb-1">Weight</span>
                              <span className="font-bold text-blue-600">{item.data['gram']}g</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {currentView === 'sheetData' && (
            <div className="max-w-[1920px] mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col h-[calc(100vh-120px)]">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <Layers className="w-6 h-6 text-blue-500" /> Sheet Data
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">Live view of the mapped Google Sheet data.</p>
                  </div>
                  <div className="text-sm text-slate-400 bg-slate-50 px-3 py-1 rounded-full border shadow-sm flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                    {rawMasterData.length} Records
                  </div>
                </div>

                <div className="flex-1 overflow-auto custom-scrollbar border rounded-lg bg-white relative">
                  {rawMasterData.length > 0 ? (
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-gray-100 sticky top-0 z-10 text-gray-600 font-bold uppercase tracking-wider shadow-sm">
                        <tr>
                          <th className="p-3 border-b border-r w-12 text-center text-gray-400">#</th>
                          {Object.keys(rawMasterData[0]).map((key) => (
                            <th key={key} className="p-3 border-b border-r whitespace-nowrap">{key}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {rawMasterData.map((row, idx) => (
                          <tr key={idx} className="hover:bg-blue-50/50 transition-colors">
                            <td className="p-3 border-r text-center text-gray-400 font-medium bg-gray-50/50">{idx + 1}</td>
                            {Object.keys(rawMasterData[0]).map((key) => (
                              <td key={key} className="p-3 border-r whitespace-nowrap text-gray-700 font-medium">
                                {row[key] || <span className="text-gray-300 italic">-</span>}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-3 absolute inset-0">
                      <Layers className="w-12 h-12 opacity-20" />
                      <p>No master data available or still loading...</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentView === 'settings' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
                <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2 uppercase tracking-widest text-sm"><Settings className="w-5 h-5 text-gray-400" /> SYSTEM PARAMS</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Google Script Webhook</label>
                    <input type="text" value={scriptUrl} onChange={e => setScriptUrl(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Report CSV Endpoint</label>
                    <input type="text" value={reportsCsvUrl} onChange={e => setReportsCsvUrl(e.target.value)} className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                  </div>
                  <button onClick={() => { localStorage.setItem('cfg_script_url', scriptUrl); localStorage.setItem('cfg_reports_csv', reportsCsvUrl); alert("Updated successfully."); }} className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg mt-4 uppercase tracking-widest text-sm">Apply Changes</button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {showSaveConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform scale-100 transition-all border-4 border-blue-100">
            <div className="bg-blue-50 p-6 border-b border-blue-100 flex flex-col items-center">
              <div className="bg-green-100 p-3 rounded-full mb-3"><CheckCircle className="w-8 h-8 text-green-600" /></div>
              <h2 className="text-xl font-bold text-gray-800 uppercase tracking-widest text-sm">Confirm Purchase Order</h2>
            </div>
            <div className="p-8 flex flex-col items-center gap-5">
              <div className="w-full">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center mb-1">ORDER ID</div>
                <div className="bg-white border-2 border-blue-200 text-blue-700 px-6 py-4 rounded-xl text-xl font-black tracking-tight shadow-sm text-center">{nextPONumber}</div>
              </div>
              <div className="grid grid-cols-2 gap-3 w-full">
                <div className="bg-gray-50 p-3 rounded-xl text-center border">
                  <span className="block text-[9px] font-bold text-gray-400 uppercase">Lines</span>
                  <span className="text-lg font-bold text-gray-800">{items.length}</span>
                </div>
                <div className="bg-gray-50 p-3 rounded-xl text-center border">
                  <span className="block text-[9px] font-bold text-gray-400 uppercase">Designs</span>
                  <span className="text-lg font-bold text-gray-800">{new Set(items.map(i => i.designNo)).size}</span>
                </div>
                <div className="bg-blue-50 p-3 rounded-xl text-center border border-blue-100">
                  <span className="block text-[9px] font-bold text-blue-400 uppercase">Total Qty</span>
                  <span className="text-lg font-bold text-blue-700">{items.reduce((acc, i) => acc + (i.quantity || 0), 0)}</span>
                </div>
                <div className="bg-blue-50 p-3 rounded-xl text-center border border-blue-100">
                  <span className="block text-[9px] font-bold text-blue-400 uppercase">Value</span>
                  <span className="text-lg font-bold text-blue-700">₹{items.reduce((acc, i) => acc + (i.purchasePrice * i.quantity), 0).toLocaleString()}</span>
                </div>
              </div>
            </div>
            <div className="p-4 bg-gray-100 border-t flex gap-3">
              <button onClick={() => setShowSaveConfirm(false)} className="flex-1 py-3 px-4 bg-white border border-gray-300 text-gray-700 font-bold rounded-xl hover:bg-gray-50 uppercase text-xs tracking-widest">Back</button>
              <button onClick={executeSave} className="flex-1 py-3 px-4 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 uppercase text-xs tracking-widest"><Save className="w-5 h-5" /> Confirm Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;