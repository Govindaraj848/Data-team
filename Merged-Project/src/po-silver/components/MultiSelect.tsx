import React, { useState, useRef, useEffect } from 'react';
import { X, ChevronDown } from 'lucide-react';

interface MultiSelectProps {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  options: string[];
  placeholder?: string;
}

const MultiSelect: React.FC<MultiSelectProps> = ({ label, value, onChange, options, placeholder }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (option: string) => {
    if (!value.includes(option)) {
      onChange([...value, option]);
    } else {
      onChange(value.filter(v => v !== option));
    }
    setInputValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      handleSelect(inputValue.trim());
    }
  };

  const removeValue = (valToRemove: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(value.filter(v => v !== valToRemove));
  };

  const filteredOptions = options.filter(opt => 
    opt.toLowerCase().includes(inputValue.toLowerCase()) && !value.includes(opt)
  );

  return (
    <div className="flex flex-col gap-1 relative" ref={wrapperRef}>
      <label className="text-xs font-semibold text-gray-700 uppercase">{label}</label>
      <div 
        className="w-full bg-white border border-gray-300 rounded-md px-2 py-1.5 text-sm min-h-[36px] flex flex-wrap gap-1 items-center cursor-text focus-within:ring-2 focus-within:ring-brand-500 focus-within:border-brand-500"
        onClick={() => setIsOpen(true)}
      >
        {value.map((v, i) => (
          <span key={i} className="bg-brand-100 text-brand-800 text-xs font-medium px-1.5 py-0.5 rounded flex items-center gap-1 border border-brand-200">
            {v}
            <button onMouseDown={(e) => removeValue(v, e)} className="hover:text-brand-900 focus:outline-none">
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <div className="flex-1 min-w-[60px] flex items-center">
          <input 
            type="text" 
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsOpen(true)}
            placeholder={value.length === 0 ? placeholder : ''}
            className="w-full outline-none bg-transparent text-gray-900 placeholder-gray-400"
          />
        </div>
        <ChevronDown className="w-4 h-4 text-gray-400" />
      </div>

      {isOpen && (inputValue || filteredOptions.length > 0) && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-auto custom-scrollbar">
          {inputValue && !options.includes(inputValue) && (
            <div 
              className="px-3 py-2 text-sm text-brand-600 hover:bg-brand-50 cursor-pointer font-medium border-b border-gray-100"
              onClick={() => handleSelect(inputValue)}
            >
              Add "{inputValue}"
            </div>
          )}
          {filteredOptions.map((opt, i) => (
            <div 
              key={i} 
              className="px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer flex justify-between items-center"
              onClick={() => handleSelect(opt)}
            >
              {opt}
            </div>
          ))}
          {filteredOptions.length === 0 && !inputValue && (
             <div className="px-3 py-2 text-xs text-gray-400 italic">No options found</div>
          )}
        </div>
      )}
    </div>
  );
};

export default MultiSelect;