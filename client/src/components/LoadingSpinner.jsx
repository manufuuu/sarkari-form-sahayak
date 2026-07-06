export default function LoadingSpinner({ message, subMessage }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] animate-slide-up px-4">
      <div className="relative w-24 h-24 mb-8">
        <div className="absolute inset-0 rounded-full border-4 border-saffron-500/20"></div>
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-saffron-500 animate-spin"></div>
        <div className="absolute inset-3 rounded-full border-4 border-transparent border-t-saffron-300 animate-spin" style={{ animationDuration: '1.5s', animationDirection: 'reverse' }}></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-3xl animate-gentle-pulse">📖</span>
        </div>
      </div>
      
      <p className="text-xl font-semibold text-white mb-2 text-center animate-gentle-pulse">
        {message}
      </p>
      <p className="text-white/60 text-sm text-center max-w-sm leading-relaxed">
        {subMessage || "Chinta mat karo, main yahan hoon aapki madad ke liye"}
      </p>
      
      <div className="flex gap-2 mt-6">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="w-3 h-3 bg-saffron-500 rounded-full"
            style={{
              animation: 'gentle-pulse 1.5s ease-in-out infinite',
              animationDelay: `${i * 0.3}s`
            }}
          />
        ))}
      </div>
    </div>
  );
}
