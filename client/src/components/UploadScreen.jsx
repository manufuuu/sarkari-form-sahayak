import { useState, useRef } from 'react';
import { Upload, Camera, FileText, AlertCircle } from 'lucide-react';

export default function UploadScreen({ onUpload, error }) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);

  const acceptedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];

  const handleFileSelect = (file) => {
    if (!file) return;
    if (!acceptedTypes.includes(file.type)) {
      alert('Sirf JPG, PNG ya PDF file upload karein');
      return;
    }
    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleFileSelect(file);
  };

  const handleSubmit = () => {
    if (selectedFile) {
      onUpload(selectedFile);
    }
  };

  return (
    <div className="animate-slide-up">
      <div className="text-center mb-8">
        <div className="text-5xl mb-4">🏛️</div>
        <h2 className="text-2xl font-bold text-white mb-2">
          Sarkari Form Bharna Hua Aasan!
        </h2>
        <p className="text-white/60 text-base">
          Apna government form upload karo, hum aapko har field samjha kar bataenge
        </p>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/50 rounded-2xl p-4 mb-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
          <p className="text-red-200 text-sm">{error}</p>
        </div>
      )}

      <div
        className={`relative border-2 border-dashed rounded-3xl p-8 text-center transition-all duration-300 cursor-pointer ${
          dragOver
            ? 'border-saffron-400 bg-saffron-500/10 scale-[1.02]'
            : 'border-white/20 hover:border-saffron-400/50 hover:bg-white/5'
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.pdf"
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files[0])}
        />

        {!selectedFile ? (
          <>
            <div className="w-20 h-20 bg-gradient-to-br from-saffron-500 to-saffron-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-saffron-500/30">
              <Upload className="w-10 h-10 text-white" />
            </div>
            <p className="text-xl font-semibold text-white mb-2">
              Apna form upload karo
            </p>
            <p className="text-white/50 text-sm mb-4">
              Photo ya PDF — JPG, PNG, PDF accepted
            </p>
            <div className="flex items-center justify-center gap-4 text-white/40 text-xs">
              <span className="flex items-center gap-1"><Camera className="w-4 h-4" /> Photo</span>
              <span className="flex items-center gap-1"><FileText className="w-4 h-4" /> PDF</span>
            </div>
          </>
        ) : (
          <div>
            {preview ? (
              <img src={preview} alt="Form preview" className="max-h-48 mx-auto rounded-xl mb-4 shadow-lg" />
            ) : (
              <div className="w-20 h-20 bg-saffron-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <FileText className="w-10 h-10 text-saffron-400" />
              </div>
            )}
            <p className="text-white font-medium text-sm mb-1">{selectedFile.name}</p>
            <p className="text-white/40 text-xs">
              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
            </p>
            <p className="text-saffron-400 text-xs mt-2">Doosri file select karne ke liye yahan click karein</p>
          </div>
        )}
      </div>

      {selectedFile && (
        <button
          onClick={handleSubmit}
          className="w-full mt-6 bg-gradient-to-r from-saffron-600 to-saffron-500 text-white font-bold text-lg py-4 rounded-2xl shadow-lg shadow-saffron-500/30 hover:shadow-saffron-500/50 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
        >
          Form Padho Aur Samjho →
        </button>
      )}

      {/* ============================================================
          AD BANNER PLACEHOLDER
          Replace the content inside this div with your AdSense or
          other ad network code. Example:
          <ins class="adsbygoogle" ... data-ad-slot="XXXXXXXX"></ins>
          <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
          ============================================================ */}
      <div
        id="ad-banner-top"
        className="mt-6 w-full rounded-2xl border border-dashed border-white/15 bg-white/[0.03] overflow-hidden"
        style={{ minHeight: '90px' }}
      >
        {/* --- PLACEHOLDER LABEL (remove when inserting real ad code) --- */}
        <div className="flex flex-col items-center justify-center h-full py-5 gap-1 select-none pointer-events-none">
          <span className="text-xs font-semibold uppercase tracking-widest text-white/20">Advertisement</span>
          <span className="text-[10px] text-white/12 text-white/10">Banner Ad · 320×90 / Responsive</span>
        </div>
        {/* --- END PLACEHOLDER — insert real ad code above this line --- */}
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-semibold text-white/40 uppercase tracking-wider text-center mb-4">Kaise kaam karta hai?</h3>
        <div className="grid gap-3">
          {[
            { emoji: '📸', text: 'Form ki photo lo ya PDF upload karo' },
            { emoji: '🤖', text: 'AI form ko padhega aur samjhega' },
            { emoji: '✍️', text: 'Har field ki simple Hinglish mein guidance milegi' },
            { emoji: '📄', text: 'Apni details bharo aur summary download karo' },
          ].map((step, i) => (
            <div key={i} className="flex items-center gap-3 bg-white/5 rounded-xl p-3">
              <span className="text-2xl">{step.emoji}</span>
              <span className="text-white/70 text-sm">{step.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
