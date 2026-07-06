import { useState, useCallback, useEffect } from 'react';
import api from './api';
import UploadScreen from './components/UploadScreen';
import LoadingSpinner from './components/LoadingSpinner';
import FieldGuidance from './components/FieldGuidance';
import ReviewScreen from './components/ReviewScreen';
import ChatWidget from './components/ChatWidget';
import Disclaimer from './components/Disclaimer';
import AuthScreen from './components/AuthScreen';
import DebugPanel from './components/DebugPanel';
import { auth, signOut, onAuthStateChanged } from './firebase';
import { User, LogOut, ChevronDown, Sparkles } from 'lucide-react';

export default function App() {
  const [currentStep, setCurrentStep] = useState('upload');
  
  // Auth state
  const [user, setUser] = useState(null);
  const [userName, setUserName] = useState('');
  const [authLoading, setAuthLoading] = useState(true);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  
  // App state
  const [sessionId, setSessionId] = useState(null);
  const [formType, setFormType] = useState('');
  const [formTypeHindi, setFormTypeHindi] = useState('');
  const [fields, setFields] = useState([]);
  const [guidance, setGuidance] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [userAnswers, setUserAnswers] = useState({});
  const [error, setError] = useState(null);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [loadingSubMessage, setLoadingSubMessage] = useState('');
  const [showChat, setShowChat] = useState(false);

  // Developer Debug Info state
  const [debugInfo, setDebugInfo] = useState({
    uploadStatus: 'idle',
    ocrStatus: 'idle',
    aiStatus: 'idle',
    responseTime: 0,
    errorStack: ''
  });

  const handleResetDebug = () => {
    setDebugInfo({
      uploadStatus: 'idle',
      ocrStatus: 'idle',
      aiStatus: 'idle',
      responseTime: 0,
      errorStack: ''
    });
  };

  // Monitor Firebase Authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        // Load profile from backend SQLite DB
        try {
          const res = await api.get(`/api/users/${currentUser.uid}`);
          setUserName(res.data.name || currentUser.displayName || 'Sarkari User');
        } catch (err) {
          setUserName(currentUser.displayName || 'Sarkari User');
        }
      } else {
        setUser(null);
        setUserName('');
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAuthSuccess = (firebaseUser, name) => {
    setUser(firebaseUser);
    setUserName(name || firebaseUser.displayName || 'Sarkari User');
  };

  const handleLogout = async () => {
    setShowProfileMenu(false);
    try {
      await signOut(auth);
      handleStartOver();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleUpload = useCallback(async (file) => {
    setCurrentStep('processing');
    setError(null);
    handleResetDebug();

    const startTime = performance.now();
    setDebugInfo(prev => ({ ...prev, uploadStatus: 'processing' }));
    
    try {
      // Step 1: Upload and OCR
      setLoadingMessage('Aapka form padha ja raha hai... ðŸ“–');
      setLoadingSubMessage('Aapka document safe hai, process hone ke baad server se turant delete ho jayega.');
      
      const formData = new FormData();
      formData.append('formFile', file);
      
      const uploadRes = await api.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (uploadRes.data.isLowQuality) {
        setDebugInfo(prev => ({ 
          ...prev, 
          uploadStatus: 'failed', 
          errorStack: `OCR Quality Check Rejected:\n${uploadRes.data.message}` 
        }));
        setError(uploadRes.data.message);
        setCurrentStep('upload');
        return;
      }
      
      setSessionId(uploadRes.data.sessionId);
      setDebugInfo(prev => ({ ...prev, uploadStatus: 'success', ocrStatus: 'processing' }));
      
      // Step 2: Analyze form
      setLoadingMessage('Form samjha ja raha hai... ðŸ”');
      setLoadingSubMessage('Chinta mat karo, main yahan hoon aapki madad ke liye.');
      
      const analyzeRes = await api.post('/api/analyze/form', {
        sessionId: uploadRes.data.sessionId,
        ocrText: uploadRes.data.text
      });
      
      setFormType(analyzeRes.data.formType);
      setFormTypeHindi(analyzeRes.data.formTypeHindi || analyzeRes.data.formType);
      setFields(analyzeRes.data.fields);
      setDebugInfo(prev => ({ ...prev, ocrStatus: 'success', aiStatus: 'processing' }));
      
      // Step 3: Get field guidance
      setLoadingMessage('Har field ki guidance taiyaar ho rahi hai... âœï¸');
      setLoadingSubMessage('Bas thoda sa samay aur lagega...');
      
      const guidanceRes = await api.post('/api/analyze/guidance', {
        sessionId: uploadRes.data.sessionId,
        formType: analyzeRes.data.formType,
        fields: analyzeRes.data.fields
      });
      
      setGuidance(guidanceRes.data.guidance);
      
      // Step 4: Get required documents
      setLoadingMessage('Zaroori documents ki list ban rahi hai... ðŸ“‹');
      setLoadingSubMessage('Taiyari chal rahi hai...');
      
      const docsRes = await api.post('/api/analyze/documents', {
        sessionId: uploadRes.data.sessionId,
        formType: analyzeRes.data.formType
      });
      
      setDocuments(docsRes.data.documents);
      
      // Initialize empty answers
      const initialAnswers = {};
      analyzeRes.data.fields.forEach((field, index) => {
        initialAnswers[index] = '';
      });
      setUserAnswers(initialAnswers);
      
      const endTime = performance.now();
      setDebugInfo(prev => ({ 
        ...prev, 
        ocrStatus: 'success', 
        aiStatus: 'success',
        responseTime: Math.round(endTime - startTime)
      }));
      
      setCurrentStep('guidance');
    } catch (err) {
      console.error('Error during upload flow:', err);
      const endTime = performance.now();
      
      const serverError = err.response?.data?.error || err.response?.data?.details;
      const clientError = err.message;
      const statusText = err.response ? `[Server status: ${err.response.status} ${err.response.statusText}]` : '[Network / Connection error]';
      const actualError = serverError || (err.response ? `Server Error: ${err.response.status}` : null) || clientError || 'Kuch technical problem aa gayi.';
      
      const stackString = `Error: ${actualError}\n${statusText}\n` +
                          `Details: ${JSON.stringify(err.response?.data || {})}\n` +
                          `Stack Trace: ${err.stack || 'No Stack Available'}`;

      setDebugInfo(prev => {
        const nextStatus = { ...prev };
        if (prev.uploadStatus === 'processing') nextStatus.uploadStatus = 'failed';
        else if (prev.ocrStatus === 'processing') nextStatus.ocrStatus = 'failed';
        else if (prev.aiStatus === 'processing') nextStatus.aiStatus = 'failed';
        
        return {
          ...nextStatus,
          responseTime: Math.round(endTime - startTime),
          errorStack: stackString
        };
      });

      setError(actualError);
      setCurrentStep('upload');
    }
  }, []);

  const handleAnswerChange = useCallback((index, value) => {
    setUserAnswers(prev => ({ ...prev, [index]: value }));
  }, []);

  const handleGoToReview = useCallback(() => {
    setCurrentStep('review');
  }, []);

  const handleBackToGuidance = useCallback(() => {
    setCurrentStep('guidance');
  }, []);

  const handleStartOver = useCallback(() => {
    setCurrentStep('upload');
    setSessionId(null);
    setFormType('');
    setFormTypeHindi('');
    setFields([]);
    setGuidance([]);
    setDocuments([]);
    setUserAnswers({});
    setError(null);
    setShowChat(false);
  }, []);

  const filledCount = Object.values(userAnswers).filter(v => v.trim() !== '').length;
  const totalCount = fields.length;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center p-6">
        <LoadingSpinner message="Aapka account load ho raha hai..." />
      </div>
    );
  }

  // Render Login flow if not signed-in
  if (!user) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col justify-between">
        <header className="bg-gradient-to-r from-saffron-700 via-saffron-600 to-saffron-500 px-4 py-3 shadow-lg">
          <div className="max-w-2xl mx-auto flex items-center gap-2">
            <span className="text-2xl">ðŸ“‹</span>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight font-sans">Sarkari Form Sahayak</h1>
              <p className="text-xs text-saffron-100 font-sans">à¤¸à¤°à¤•à¤¾à¤°à¥€ à¤«à¥‰à¤°à¥à¤® à¤¸à¤¹à¤¾à¤¯à¤•</p>
            </div>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-4">
          <AuthScreen onAuthSuccess={handleAuthSuccess} />
        </main>
        <Disclaimer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-gradient-to-r from-saffron-700 via-saffron-600 to-saffron-500 px-4 py-3 shadow-lg relative z-40">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">ðŸ“‹</span>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">Sarkari Form Sahayak</h1>
              <p className="text-xs text-saffron-100">Swagat hai, {userName}!</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {currentStep !== 'upload' && currentStep !== 'processing' && (
              <button
                onClick={handleStartOver}
                className="text-xs text-saffron-100 hover:text-white transition-colors bg-white/10 rounded-lg px-2.5 py-1.5 font-semibold"
              >
                Naya Form â†»
              </button>
            )}
            
            {/* User Profile dropdown */}
            <div className="relative">
              <button 
                onClick={() => setShowProfileMenu(prev => !prev)}
                className="flex items-center gap-1 bg-white/15 hover:bg-white/20 px-2 py-1.5 rounded-xl border border-white/10 text-white transition-colors"
              >
                <div className="w-6 h-6 bg-saffron-500 rounded-full flex items-center justify-center text-xs font-bold text-white">
                  {userName.charAt(0).toUpperCase()}
                </div>
                <ChevronDown className="w-4 h-4 text-white/70" />
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-navy-900 border border-white/10 rounded-2xl shadow-2xl p-2 z-50 animate-slide-up">
                  <div className="px-3 py-2 text-xs text-white/50 border-b border-white/5 mb-1 font-medium">
                    <p className="text-white font-bold truncate">{userName}</p>
                    <p className="truncate">{user?.email || user?.phoneNumber || 'Sarkari Account'}</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 text-red-400 hover:bg-red-500/10 px-3 py-2 rounded-xl text-sm font-semibold transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Greeting Banner */}
      <div className="bg-gradient-to-r from-saffron-600/10 to-saffron-500/10 px-4 py-2 border-b border-saffron-500/10">
        <div className="max-w-2xl mx-auto flex items-center gap-2 text-xs text-saffron-300 font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-saffron-400 animate-gentle-pulse" />
          Namaste, {userName}! Sarkari form bharna shuru karein.
        </div>
      </div>

      {/* Progress bar */}
      {(currentStep === 'guidance' || currentStep === 'review') && totalCount > 0 && (
        <div className="bg-navy-900 px-4 py-2 border-b border-white/10">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-saffron-300 font-medium">
                {filledCount} / {totalCount} fields complete
              </span>
              <span className="text-white/50">
                {Math.round((filledCount / totalCount) * 100)}%
              </span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${
                  filledCount / totalCount < 0.33
                    ? 'bg-red-500'
                    : filledCount / totalCount < 0.66
                    ? 'bg-yellow-500'
                    : 'bg-green-500'
                }`}
                style={{ width: `${(filledCount / totalCount) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 px-4 py-6">
        <div className="max-w-2xl mx-auto">
          {currentStep === 'upload' && (
            <UploadScreen onUpload={handleUpload} error={error} />
          )}
          {currentStep === 'processing' && (
            <LoadingSpinner message={loadingMessage} subMessage={loadingSubMessage} />
          )}
          {currentStep === 'guidance' && (
            <FieldGuidance
              formType={formType}
              formTypeHindi={formTypeHindi}
              fields={fields}
              guidance={guidance}
              documents={documents}
              userAnswers={userAnswers}
              onAnswerChange={handleAnswerChange}
              onGoToReview={handleGoToReview}
              filledCount={filledCount}
              totalCount={totalCount}
            />
          )}
          {currentStep === 'review' && (
            <ReviewScreen
              formType={formType}
              formTypeHindi={formTypeHindi}
              fields={fields}
              guidance={guidance}
              userAnswers={userAnswers}
              onBack={handleBackToGuidance}
              onStartOver={handleStartOver}
            />
          )}
        </div>
      </main>

      {/* Chat Widget */}
      {(currentStep === 'guidance' || currentStep === 'review') && (
        <ChatWidget
          sessionId={sessionId}
          formType={formType}
          showChat={showChat}
          setShowChat={setShowChat}
        />
      )}

      {/* Disclaimer Footer */}
      <Disclaimer />

      {/* Developer Debug Panel */}
      <DebugPanel debugInfo={debugInfo} onResetDebug={handleResetDebug} />
    </div>
  );
}

