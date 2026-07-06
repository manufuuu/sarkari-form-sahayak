import { Lightbulb, Sparkles, ChevronRight } from 'lucide-react';
import DocumentChecklist from './DocumentChecklist';

export default function FieldGuidance({
  formType,
  formTypeHindi,
  fields,
  guidance,
  documents,
  userAnswers,
  onAnswerChange,
  onGoToReview,
  filledCount,
  totalCount
}) {
  return (
    <div className="animate-slide-up">
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-2 bg-saffron-500/20 border border-saffron-500/30 rounded-full px-4 py-2">
          <Sparkles className="w-4 h-4 text-saffron-400" />
          <span className="text-saffron-300 font-semibold text-sm">{formType}</span>
        </div>
        {formTypeHindi && formTypeHindi !== formType && (
          <p className="text-white/40 text-xs mt-1">{formTypeHindi}</p>
        )}
      </div>

      <DocumentChecklist documents={documents} />

      <div className="space-y-4">
        {fields.map((field, index) => {
          const fieldGuidance = guidance[index] || {};
          const isFilled = userAnswers[index]?.trim() !== '';
          
          return (
            <div
              key={index}
              className={`field-card rounded-2xl p-4 border transition-all ${
                isFilled
                  ? 'bg-green-500/5 border-green-500/30'
                  : 'bg-white/5 border-yellow-500/30'
              }`}
            >
              <div className="flex items-start gap-3 mb-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                  isFilled ? 'bg-green-500 text-white' : 'bg-saffron-500/20 text-saffron-400'
                }`}>
                  {isFilled ? '✓' : index + 1}
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">{field.fieldName}</p>
                  {field.fieldNameHindi && (
                    <p className="text-white/40 text-xs">{field.fieldNameHindi}</p>
                  )}
                </div>
              </div>

              {fieldGuidance.explanation && (
                <div className="bg-white/5 rounded-xl p-3 mb-3">
                  <div className="flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 text-saffron-400 mt-0.5 flex-shrink-0" />
                    <p className="text-white/70 text-sm leading-relaxed">
                      {fieldGuidance.explanation}
                    </p>
                  </div>
                </div>
              )}

              {fieldGuidance.example && (
                <div className="bg-saffron-500/10 border border-saffron-500/20 rounded-xl p-3 mb-3">
                  <p className="text-saffron-300 text-xs font-medium mb-1">Example:</p>
                  <p className="text-saffron-200 text-sm">✏️ {fieldGuidance.example}</p>
                </div>
              )}

              <input
                type="text"
                placeholder="Yahan apna jawab likhein..."
                value={userAnswers[index] || ''}
                onChange={(e) => onAnswerChange(index, e.target.value)}
                className="w-full bg-white/10 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-saffron-500/50 focus:ring-2 focus:ring-saffron-500/20 transition-all text-sm"
              />
            </div>
          );
        })}
      </div>

      <button
        onClick={onGoToReview}
        className="w-full mt-8 bg-gradient-to-r from-saffron-600 to-saffron-500 text-white font-bold text-lg py-4 rounded-2xl shadow-lg shadow-saffron-500/30 hover:shadow-saffron-500/50 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2"
      >
        Review Karo
        <ChevronRight className="w-5 h-5" />
      </button>

      {filledCount < totalCount && (
        <p className="text-center text-yellow-400/70 text-xs mt-3">
          ⚠️ Abhi {totalCount - filledCount} fields khali hain
        </p>
      )}
    </div>
  );
}
