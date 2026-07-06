import { useState } from 'react';
import { ChevronDown, ChevronUp, FileCheck, Check } from 'lucide-react';

export default function DocumentChecklist({ documents }) {
  const [isOpen, setIsOpen] = useState(false);
  const [checkedDocs, setCheckedDocs] = useState({});

  const toggleDoc = (index) => {
    setCheckedDocs(prev => ({ ...prev, [index]: !prev[index] }));
  };

  if (!documents || documents.length === 0) return null;

  return (
    <div className="bg-white/5 rounded-2xl border border-white/10 overflow-hidden mb-6">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-saffron-500/20 rounded-xl flex items-center justify-center">
            <FileCheck className="w-5 h-5 text-saffron-400" />
          </div>
          <div className="text-left">
            <p className="text-white font-semibold text-sm">Documents Chahiye 📎</p>
            <p className="text-white/40 text-xs">Form ke saath lagane wale documents</p>
          </div>
        </div>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-white/40" />
        ) : (
          <ChevronDown className="w-5 h-5 text-white/40" />
        )}
      </button>
      
      {isOpen && (
        <div className="px-4 pb-4 space-y-2 animate-slide-up">
          {documents.map((doc, index) => (
            <button
              key={index}
              onClick={() => toggleDoc(index)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all ${
                checkedDocs[index]
                  ? 'bg-green-500/10 border border-green-500/30'
                  : 'bg-white/5 border border-white/10'
              }`}
            >
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 ${
                checkedDocs[index]
                  ? 'bg-green-500 text-white'
                  : 'bg-white/10'
              }`}>
                {checkedDocs[index] && <Check className="w-4 h-4" />}
              </div>
              <span className={`text-sm ${
                checkedDocs[index] ? 'text-green-300 line-through' : 'text-white/70'
              }`}>
                {doc}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
