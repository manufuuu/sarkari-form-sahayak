import { useState } from 'react';
import { auth, createUserWithEmailAndPassword } from '../firebase';
import { ArrowLeft, Loader2 } from 'lucide-react';
import api from '../api';

export default function SignupScreen({ onBackToLogin, onAuthSuccess }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSignup = async (e) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Kripya apna Poora Naam likhein.');
      return;
    }
    const cleanMobile = mobile.trim();
    if (!cleanMobile || !/^\d{10}$/.test(cleanMobile)) {
      setError('Kripya valid 10-digit mobile number daalein.');
      return;
    }
    if (!email.trim()) {
      setError('Kripya valid Email Address likhein.');
      return;
    }
    if (password.length < 6) {
      setError('Password kam-se-kam 6 characters ka hona chahiye.');
      return;
    }

    setLoading(true);

    try {
      // Create user in Firebase
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const user = result.user;

      // Sync with backend
      const profile = {
        uid: user.uid,
        name: fullName.trim(),
        email: email.trim(),
        mobile: `+91${cleanMobile}`
      };
      
      try {
        await api.post('/api/users/sync', profile);
      } catch (backendErr) {
        console.error('Backend user sync fail:', backendErr);
      }

      onAuthSuccess(user, profile.name);
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError('Ye Email address pehle se registered hai.');
      } else {
        setError('Account banane mein dikkat aayi. Kripya dobara try karein.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-8 bg-navy-900 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden animate-slide-up">
      {loading && (
        <div className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6">
          <Loader2 className="w-12 h-12 text-saffron-500 animate-spin mb-4" />
          <p className="text-white font-medium text-center">Naya account ban raha hai...</p>
        </div>
      )}

      <div className="flex items-center gap-2 mb-6">
        <button 
          onClick={onBackToLogin}
          className="p-1 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h3 className="text-lg font-bold text-white">Naya Account</h3>
      </div>

      <div className="text-center mb-6">
        <h2 className="text-xl font-bold text-white">Register Karo</h2>
        <p className="text-white/40 text-xs mt-1">Sarkari Form Sahayak par naya account banayein</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 mb-6 text-sm text-red-200">
          âš ï¸ {error}
        </div>
      )}

      <form onSubmit={handleSignup} className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-white/50 block">Poora Naam (Full Name)</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Jaise: Rajesh Kumar"
            required
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-saffron-500 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-white/50 block">Mobile Number (10 digits)</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 text-sm font-semibold border-r border-white/10 pr-2">
              +91
            </span>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="9876543210"
              maxLength={10}
              required
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-16 pr-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-saffron-500 text-sm"
            />
          </div>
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
          <label className="text-xs font-semibold text-white/50 block">Password (Min 6 characters)</label>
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
          className="w-full mt-2 bg-gradient-to-r from-saffron-600 to-saffron-500 text-white font-bold text-base py-3.5 rounded-2xl shadow-lg shadow-saffron-500/20 active:scale-[0.98] transition-all"
        >
          Account Banao
        </button>
      </form>
    </div>
  );
}

