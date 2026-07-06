import { useState, useRef, useEffect } from 'react';
import { 
  auth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithPhoneNumber, 
  RecaptchaVerifier, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from '../firebase';
import { LogIn, Key, Chrome, Mail, ArrowLeft, Loader2, Sparkles, UserPlus } from 'lucide-react';
import api from '../api';

export default function AuthScreen({ onAuthSuccess, onSkipLogin }) {
  // Screens: 'welcome' | 'otp' | 'otp-verify' | 'email-login' | 'email-signup'
  const [screen, setScreen] = useState('welcome');
  
  // Mobile OTP States
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [countdown, setCountdown] = useState(30);
  const [canResend, setCanResend] = useState(false);
  
  // Email/Password States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [signupMobile, setSignupMobile] = useState('');
  
  // Global States
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState(null);
  
  const recaptchaVerifierRef = useRef(null);
  const otpRefs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  // Countdown timer for OTP resend
  useEffect(() => {
    let timer = null;
    if (screen === 'otp-verify' && countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (screen === 'otp-verify' && countdown === 0) {
      setCanResend(true);
    }
    return () => clearInterval(timer);
  }, [screen, countdown]);

  // Sync user profile with SQLite backend
  const syncUserProfile = async (user, customName = '', customMobile = '') => {
    try {
      const profile = {
        uid: user.uid,
        name: customName || user.displayName || 'Sarkari User',
        email: user.email || '',
        mobile: customMobile || user.phoneNumber || ''
      };
      await api.post('/api/users/sync', profile);
      onAuthSuccess(user, profile.name);
    } catch (err) {
      console.error('SQLite Sync Error:', err);
      // Fallback: succeed on frontend even if backend sync fails (robust mode)
      onAuthSuccess(user, customName || user.displayName || 'Sarkari User');
    }
  };

  // Google Authentication
  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    setLoadingMessage('Google se connect ho rahe hain...');
    
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await syncUserProfile(result.user);
    } catch (err) {
      console.error(err);
      setError('Google login fail ho gaya. Kripya dobara koshish karein.');
    } finally {
      setLoading(false);
    }
  };

  // Cleanup helper for RecaptchaVerifier and its DOM element
  const cleanupRecaptcha = () => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch (e) {
        console.error('Recaptcha clear error:', e);
      }
      recaptchaVerifierRef.current = null;
    }
    const container = document.getElementById('recaptcha-container');
    if (container) {
      try {
        container.remove();
      } catch (e) {
        console.error('Container remove error:', e);
      }
    }
  };

  // Setup recaptcha for Phone Auth dynamically
  const setupRecaptcha = () => {
    cleanupRecaptcha();

    const container = document.createElement('div');
    container.id = 'recaptcha-container';
    container.style.display = 'none';
    document.body.appendChild(container);

    try {
      recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
        callback: () => {}
      });
    } catch (err) {
      console.error('Recaptcha Init Error:', err);
    }
  };

  // Cleanup recaptcha on unmount
  useEffect(() => {
    return () => {
      cleanupRecaptcha();
    };
  }, []);

  // Trigger Phone OTP Send
  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError(null);
    
    // Clean and validate phone number format
    const cleanNumber = phoneNumber.trim().replace(/\s+/g, '');
    if (!/^\d{10}$/.test(cleanNumber)) {
      setError('Kripya valid 10-digit mobile number daalein (jaise: 9876543210)');
      return;
    }

    setLoading(true);
    setLoadingMessage('OTP bhej rahe hain...');
    setupRecaptcha();

    const formattedNumber = `+91${cleanNumber}`;
    try {
      const appVerifier = recaptchaVerifierRef.current;
      const confirmation = await signInWithPhoneNumber(auth, formattedNumber, appVerifier);
      setConfirmationResult(confirmation);
      setScreen('otp-verify');
      setCountdown(30);
      setCanResend(false);
      setOtpDigits(['', '', '', '', '', '']);
    } catch (err) {
      console.error(err);
      setError('OTP bhejne mein dikkat hui. Please details check karein ya thoda wait karein.');
      cleanupRecaptcha();
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP trigger
  const handleResendOTP = async () => {
    if (!canResend) return;
    setError(null);
    setLoading(true);
    setLoadingMessage('OTP dobara bhej rahe hain...');
    
    const formattedNumber = `+91${phoneNumber.trim()}`;
    try {
      setupRecaptcha();
      const appVerifier = recaptchaVerifierRef.current;
      const confirmation = await signInWithPhoneNumber(auth, formattedNumber, appVerifier);
      setConfirmationResult(confirmation);
      setCountdown(30);
      setCanResend(false);
      setOtpDigits(['', '', '', '', '', '']);
    } catch (err) {
      console.error(err);
      setError('OTP resend nahi ho paya. Please dobara verify karein.');
      cleanupRecaptcha();
    } finally {
      setLoading(false);
    }
  };

  // Verify Phone OTP code
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    const otpCode = otpDigits.join('');
    if (otpCode.length !== 6) {
      setError('Kripya poora 6-digit OTP code daalein.');
      return;
    }

    setError(null);
    setLoading(true);
    setLoadingMessage('OTP verify ho raha hai...');

    try {
      const result = await confirmationResult.confirm(otpCode);
      await syncUserProfile(result.user);
    } catch (err) {
      console.error(err);
      setError('Galaat OTP! Kripya sahi OTP daalein ya naya code mangwayein.');
    } finally {
      setLoading(false);
    }
  };

  // Manage digit inputs for OTP autoforward / delete backward
  const handleOtpChange = (index, val) => {
    if (!/^\d*$/.test(val)) return; // Allow numbers only
    
    const newDigits = [...otpDigits];
    // Take only the last character entered
    newDigits[index] = val.slice(-1);
    setOtpDigits(newDigits);

    // Autoforward to next input field
    if (val && index < 5) {
      otpRefs[index + 1].current.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    // Navigate backward on Backspace
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs[index - 1].current.focus();
    }
  };

  // Email login handling
  const handleEmailLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Email aur password dono likhein.');
      return;
    }

    setError(null);
    setLoading(true);
    setLoadingMessage('Login ho raha hai...');

    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password.trim());
      await syncUserProfile(result.user);
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Email ya password galat hai.');
      } else {
        setError('Login nahi ho paya. Dobara check karein.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Email signup handling
  const handleEmailSignup = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Kripya apna Poora Naam likhein.');
      return;
    }
    if (!signupMobile.trim() || !/^\d{10}$/.test(signupMobile.trim())) {
      setError('Kripya exact 10-digit mobile number daalein.');
      return;
    }
    if (!email.trim()) {
      setError('Email address likhna zaroori hai.');
      return;
    }
    if (password.length < 6) {
      setError('Password kam-se-kam 6 characters ka hona chahiye.');
      return;
    }

    setError(null);
    setLoading(true);
    setLoadingMessage('Naya account ban raha hai...');

    try {
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password.trim());
      await syncUserProfile(result.user, fullName.trim(), `+91${signupMobile.trim()}`);
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError('Ye Email ID pehle se registered hai. Login karein.');
      } else {
        setError('Account banane mein koi error aaya. Dobara try karein.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-8 bg-navy-900 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden animate-slide-up">
      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6">
          <Loader2 className="w-12 h-12 text-saffron-500 animate-spin mb-4" />
          <p className="text-white font-medium text-center">{loadingMessage}</p>
        </div>
      )}

      {/* App branding */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-saffron-500 to-saffron-600 rounded-2xl shadow-lg mb-4 text-3xl">
          ðŸ“‹
        </div>
        <h2 className="text-2xl font-extrabold text-white">Sarkari Form Sahayak</h2>
        <p className="text-saffron-400 text-sm mt-1 font-medium">Sarkari form bharna hua aasan</p>
      </div>

      {/* Error Announcement */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 mb-6 text-sm text-red-200">
          âš ï¸ {error}
        </div>
      )}

      {/* SCREEN 1: Welcome/Login Selector */}
      {screen === 'welcome' && (
        <div className="space-y-4">
          <button
            onClick={() => setScreen('otp')}
            className="w-full flex items-center justify-between bg-gradient-to-r from-saffron-600 to-saffron-500 hover:from-saffron-700 hover:to-saffron-600 text-white font-bold text-base py-4 px-6 rounded-2xl transition-all duration-200 shadow-lg shadow-saffron-500/20 active:scale-[0.98]"
          >
            <span className="flex items-center gap-3">
              <Key className="w-5 h-5 text-white" />
              Mobile number se login karo
            </span>
            <span>â†’</span>
          </button>

          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold text-base py-4 rounded-2xl transition-all active:scale-[0.98]"
          >
            <Chrome className="w-5 h-5 text-saffron-400" />
            Google se login karo
          </button>

          <div className="relative my-6 flex items-center justify-center">
            <div className="border-t border-white/10 w-full"></div>
            <span className="absolute bg-navy-900 px-3 text-xs text-white/40 uppercase tracking-widest">ya fir</span>
          </div>

          <button
            onClick={() => { setError(null); setScreen('email-login'); }}
            className="w-full flex items-center justify-center gap-2 text-white/60 hover:text-white text-sm font-semibold transition-colors py-2"
          >
            <Mail className="w-4 h-4" />
            Email / Password se login karo
          </button>

          <div className="text-center pt-4 border-t border-white/5">
            <p className="text-sm text-white/55">
              Naya account banana hai?{' '}
              <button 
                onClick={() => { setError(null); setScreen('email-signup'); }}
                className="text-saffron-400 font-bold hover:underline"
              >
                Yahan click karo
              </button>
            </p>
          </div>
        </div>
      )}

      {/* SCREEN 2 (OTP Trigger Form) */}
      {screen === 'otp' && (
        <form onSubmit={handleSendOTP} className="space-y-5">
          <div className="flex items-center gap-2 mb-2">
            <button 
              type="button" 
              onClick={() => setScreen('welcome')}
              className="p-1 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white">Mobile number authentication</h3>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-white/60 block">Mobile Number</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white font-bold text-base border-r border-white/10 pr-3">
                +91
              </span>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="00000 00000"
                maxLength={10}
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-16 pr-4 py-4 text-white font-semibold text-lg placeholder-white/20 focus:outline-none focus:border-saffron-500 focus:ring-2 focus:ring-saffron-500/20 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-saffron-600 to-saffron-500 text-white font-bold text-base py-4 rounded-2xl shadow-lg hover:shadow-saffron-500/40 transition-all active:scale-[0.98]"
          >
            OTP bhejo (Send Code)
          </button>
        </form>
      )}

      {/* SCREEN 2-B (OTP Verification Digits) */}
      {screen === 'otp-verify' && (
        <form onSubmit={handleVerifyOTP} className="space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <button 
              type="button" 
              onClick={() => setScreen('otp')}
              className="p-1 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white">Verification code check</h3>
          </div>

          <p className="text-sm text-white/60 text-center">
            Humne mobile number <strong className="text-white">+91 {phoneNumber}</strong> pe OTP code bheja hai
          </p>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-white/60 text-center block">OTP code daalein</label>
            <div className="flex justify-between gap-2 max-w-xs mx-auto">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={otpRefs[idx]}
                  type="text"
                  pattern="[0-9]*"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  className="w-12 h-14 bg-white/5 border border-white/15 rounded-xl text-center text-xl font-bold text-white focus:outline-none focus:border-saffron-500 focus:ring-2 focus:ring-saffron-500/25 transition-all"
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-saffron-600 to-saffron-500 text-white font-bold text-base py-4 rounded-2xl shadow-lg hover:shadow-saffron-500/40 transition-all active:scale-[0.98]"
          >
            Verify karo (Submit OTP)
          </button>

          <div className="text-center pt-2">
            {canResend ? (
              <button
                type="button"
                onClick={handleResendOTP}
                className="text-saffron-400 font-bold hover:underline text-sm"
              >
                OTP dobara bhejo (Resend OTP)
              </button>
            ) : (
              <p className="text-xs text-white/45">
                OTP resend ka link milega: <strong className="text-saffron-400">{countdown} seconds</strong> mein
              </p>
            )}
          </div>
        </form>
      )}

      {/* SCREEN 3: Email Login */}
      {screen === 'email-login' && (
        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <button 
              type="button" 
              onClick={() => setScreen('welcome')}
              className="p-1 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white">Email se Login</h3>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-white/50 block">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@gmail.com"
              required
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-saffron-500 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-white/50 block">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
              required
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-saffron-500 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-saffron-600 to-saffron-500 text-white font-bold text-sm py-3.5 rounded-xl shadow-lg active:scale-[0.98] transition-all"
          >
            Login
          </button>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setScreen('email-signup')}
              className="text-saffron-400 font-semibold hover:underline text-xs"
            >
              Naya Account banana hai? Register karein
            </button>
          </div>
        </form>
      )}

      {/* SCREEN 4: Email Signup */}
      {screen === 'email-signup' && (
        <form onSubmit={handleEmailSignup} className="space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <button 
              type="button" 
              onClick={() => setScreen('welcome')}
              className="p-1 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-white">Naya Account register karein</h3>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-white/50 block">Poora Naam (Full Name)</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Apna naam likhein"
              required
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-saffron-500 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-white/50 block">Mobile Number (10 digits)</label>
            <input
              type="tel"
              value={signupMobile}
              onChange={(e) => setSignupMobile(e.target.value)}
              placeholder="98765 43210"
              maxLength={10}
              required
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-saffron-500 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-white/50 block">Email Address (Optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@gmail.com"
              required
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-saffron-500 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-white/50 block">Password (minimum 6 digits)</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
              required
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-saffron-500 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-saffron-600 to-saffron-500 text-white font-bold text-sm py-3.5 rounded-xl shadow-lg active:scale-[0.98] transition-all"
          >
            Account banao (Register)
          </button>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setScreen('email-login')}
              className="text-saffron-400 font-semibold hover:underline text-xs"
            >
              Pehle se registered hai? Sign In
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

