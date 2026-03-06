import React, { useState } from 'react';
import { X, Sparkles, Loader2 } from 'lucide-react';
import { parseOrderText } from '../services/geminiService';
import { OrderItem } from '../types';

interface MagicImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (items: Omit<OrderItem, 'id'>[]) => void;
}

const MagicImportModal: React.FC<MagicImportModalProps> = ({ isOpen, onClose, onImport }) => {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    
    setIsLoading(true);
    setError(null);
    try {
      const result = await parseOrderText(text);
      if (result.items && result.items.length > 0) {
        onImport(result.items);
        onClose();
        setText('');
      } else {
        setError("Could not identify any items. Please try being more specific.");
      }
    } catch (err) {
      setError("Failed to analyze text. Please check your API key and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 flex justify-between items-center text-white">
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6" />
            <h2 className="text-xl font-bold">Magic Import (AI)</h2>
          </div>
          <button onClick={onClose} className="hover:bg-white/20 p-1 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <div className="p-6">
          <p className="text-gray-600 mb-4">
            Paste an email, a message, or a rough list below. Gemini will intelligently extract the details into the table.
          </p>
          
          <textarea
            className="w-full h-48 border border-gray-300 rounded-lg p-4 focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none text-sm font-mono"
            placeholder="e.g., Please order 50 units of Design #D-990, Brand Nike, Red Color, Size L. The MRP is 100 but we buy at 80. Also add 20 units of #D-991, Blue, Size M, Price 75."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          {error && (
            <div className="mt-3 text-red-600 text-sm bg-red-50 p-2 rounded border border-red-200">
              {error}
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={handleAnalyze}
              disabled={isLoading || !text.trim()}
              className="px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Order
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MagicImportModal;