import { useState, useEffect } from 'react';
import api from '../api';
import { Terminal, Shield, RefreshCw, Database, Server, Clock, AlertTriangle } from 'lucide-react';

export default function DebugPanel({ debugInfo, onResetDebug }) {
  const [isOpen, setIsOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState({ db: 'unknown', storage: 'unknown', details: null });
  const [checking, setChecking] = useState(false);

  const checkBackend = async () => {
    setChecking(true);
    try {
      const res = await api.get('/api/debug/status');
      setBackendStatus({
        db: res.data.db,
        storage: res.data.storage,
        dbError: res.data.dbError || null,
        storageError: res.data.storageError || null
      });
    } catch (err) {
      setBackendStatus({
        db: 'error',
        storage: 'error',
        dbError: err.message,
        storageError: err.message
      });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    checkBackend();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'success':
      case 'connected':
      case 'ok':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-green-500/20 text-green-400 border border-green-500/30">âœ“ OK</span>;
      case 'processing':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 animate-gentle-pulse">âŒ› Processing</span>;
      case 'failed':
      case 'error':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-red-500/20 text-red-400 border border-red-500/30">âš ï¸ Error</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-white/5 text-white/40 border border-white/10">â—‹ Idle</span>;
    }
  };

  const combinedErrors = [
    debugInfo.errorStack,
    backendStatus.dbError ? `Database Debug Error:\n${backendStatus.dbError}` : '',
    backendStatus.storageError ? `Storage Debug Error:\n${backendStatus.storageError}` : ''
  ].filter(Boolean).join('\n\n');

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-navy-950 border-t border-white/15 shadow-2xl transition-all duration-300">
      {/* Toggle Button Header */}
      <div className="bg-navy-900 border-b border-white/10 px-4 py-2 flex items-center justify-between">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 text-xs font-bold text-saffron-400 hover:text-saffron-300 transition-colors uppercase tracking-wider"
        >
          <Terminal className="w-4 h-4" />
          ðŸ”§ Developer Debug Panel
        </button>
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-white/40">
            Port: <strong className="text-white">3001 (Proxy)</strong>
          </span>
          <button
            onClick={checkBackend}
            disabled={checking}
            className="p-1.5 hover:bg-white/10 rounded-lg text-white/50 hover:text-white transition-all disabled:opacity-50"
            title="Refresh backend check"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Panel Body */}
      {isOpen && (
        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4 max-h-[350px] overflow-y-auto max-w-4xl mx-auto animate-slide-up">
          {/* Column 1: Pipeline status */}
          <div className="bg-white/5 border border-white/5 rounded-2xl p-3 space-y-3">
            <h4 className="text-xs font-bold text-white/60 uppercase tracking-wider flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-saffron-400" /> Pipeline Status
            </h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/70 font-medium">Upload File API:</span>
                {getStatusBadge(debugInfo.uploadStatus)}
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/70 font-medium">OCR Extraction:</span>
                {getStatusBadge(debugInfo.ocrStatus)}
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/70 font-medium">Claude AI Form Check:</span>
                {getStatusBadge(debugInfo.aiStatus)}
              </div>
            </div>
          </div>

          {/* Column 2: Backend Infrastructure */}
          <div className="bg-white/5 border border-white/5 rounded-2xl p-3 space-y-3">
            <h4 className="text-xs font-bold text-white/60 uppercase tracking-wider flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-saffron-400" /> System Infra
            </h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/70 font-medium">SQLite Database:</span>
                {getStatusBadge(backendStatus.db)}
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/70 font-medium">Temp Upload Storage:</span>
                {getStatusBadge(backendStatus.storage)}
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/70 font-medium">API Response Time:</span>
                <span className="flex items-center gap-1 text-xs font-bold text-saffron-200">
                  <Clock className="w-3 h-3 text-saffron-400" />
                  {debugInfo.responseTime > 0 ? `${debugInfo.responseTime} ms` : '--'}
                </span>
              </div>
            </div>
          </div>

          {/* Column 3: Stack Trace / Errors */}
          <div className="bg-white/5 border border-white/5 rounded-2xl p-3 space-y-2 md:col-span-1">
            <h4 className="text-xs font-bold text-white/60 uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" /> Error Stack
            </h4>
            {combinedErrors ? (
              <div className="space-y-2">
                <textarea
                  readOnly
                  value={combinedErrors}
                  className="w-full h-24 bg-red-950/20 border border-red-500/20 rounded-xl p-2 text-[10px] font-mono text-red-300 placeholder-red-400/30 focus:outline-none resize-none"
                />
                <button
                  onClick={onResetDebug}
                  className="w-full py-1 text-[10px] font-bold uppercase tracking-wider text-white/50 hover:text-white hover:bg-white/5 border border-white/10 rounded-lg transition-colors"
                >
                  Clear Debug Info
                </button>
              </div>
            ) : (
              <p className="text-xs text-white/45 italic py-6 text-center">No errors recorded.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

