import { ShieldCheck } from 'lucide-react';

export default function Disclaimer() {
  return (
    <footer className="bg-navy-950 border-t border-white/5 px-4 py-3">
      <div className="max-w-2xl mx-auto flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-white/20 flex-shrink-0" />
        <p className="text-white/30 text-xs leading-relaxed">
          Ye AI tool hai, sahayata ke liye hai. Final form submit karne se pehle sabhi details khud verify karein. Aapke documents upload ke baad turant delete kar diye jaate hain.
        </p>
      </div>
    </footer>
  );
}
