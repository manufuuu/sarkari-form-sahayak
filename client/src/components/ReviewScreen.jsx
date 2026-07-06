import { Download, ArrowLeft, AlertTriangle, RotateCcw } from 'lucide-react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export default function ReviewScreen({
  formType,
  formTypeHindi,
  fields,
  guidance,
  userAnswers,
  onBack,
  onStartOver
}) {
  const filledCount = Object.values(userAnswers).filter(v => v.trim() !== '').length;

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    
    doc.setFontSize(18);
    doc.setTextColor(40, 40, 40);
    doc.text('Sarkari Form Sahayak - Summary', 14, 20);
    
    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text(`Form: ${formType}`, 14, 30);
    doc.text(`Date: ${new Date().toLocaleDateString('en-IN')}`, 14, 37);
    
    const tableData = fields.map((field, index) => [
      index + 1,
      field.fieldName,
      userAnswers[index] || '(Not filled)'
    ]);
    
    doc.autoTable({
      startY: 45,
      head: [['#', 'Field Name', 'Your Answer']],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 10, cellPadding: 4 },
      headStyles: { fillColor: [234, 88, 12], textColor: 255 },
      alternateRowStyles: { fillColor: [255, 247, 237] },
      columnStyles: {
        0: { cellWidth: 15, halign: 'center' },
        1: { cellWidth: 70 },
        2: { cellWidth: 'auto' }
      }
    });
    
    const finalY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
    doc.text(
      'Disclaimer: Ye sirf reference sheet hai. Final form submit karne se pehle sabhi details khud verify karein.',
      14, finalY, { maxWidth: 180 }
    );
    
    doc.save(`${formType.replace(/\s+/g, '_')}_summary.pdf`);
  };

  return (
    <div className="animate-slide-up">
      <div className="bg-yellow-500/15 border border-yellow-500/30 rounded-2xl p-4 mb-6 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-yellow-200 font-semibold text-sm">Ek baar check kar lein!</p>
          <p className="text-yellow-200/70 text-xs mt-1">
            Submit karne se pehle sabhi jankari khud ek baar check kar lein
          </p>
        </div>
      </div>

      <div className="text-center mb-6">
        <h2 className="text-xl font-bold text-white mb-1">Form Summary</h2>
        <p className="text-saffron-400 text-sm">{formType}</p>
        <p className="text-white/30 text-xs mt-1">{filledCount} / {fields.length} fields filled</p>
      </div>

      <div className="bg-white/5 rounded-2xl border border-white/10 overflow-hidden mb-6">
        <div className="grid grid-cols-[40px_1fr_1fr] bg-saffron-600/20 px-4 py-3 border-b border-white/10">
          <span className="text-white/50 text-xs font-semibold">#</span>
          <span className="text-white/50 text-xs font-semibold">Field Name</span>
          <span className="text-white/50 text-xs font-semibold">Your Answer</span>
        </div>
        
        {fields.map((field, index) => {
          const answer = userAnswers[index] || '';
          const isFilled = answer.trim() !== '';
          
          return (
            <div
              key={index}
              className={`grid grid-cols-[40px_1fr_1fr] px-4 py-3 border-b border-white/5 ${
                !isFilled ? 'bg-yellow-500/5' : ''
              }`}
            >
              <span className="text-white/30 text-sm">{index + 1}</span>
              <span className="text-white/70 text-sm pr-2">{field.fieldName}</span>
              <span className={`text-sm ${
                isFilled ? 'text-white' : 'text-yellow-400/50 italic'
              }`}>
                {isFilled ? answer : 'Khali hai'}
              </span>
            </div>
          );
        })}
      </div>

      <div className="space-y-3">
        <button
          onClick={handleDownloadPDF}
          className="w-full bg-gradient-to-r from-saffron-600 to-saffron-500 text-white font-bold text-base py-4 rounded-2xl shadow-lg shadow-saffron-500/30 hover:shadow-saffron-500/50 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2"
        >
          <Download className="w-5 h-5" />
          Summary Download Karo (PDF)
        </button>

        <button
          onClick={onBack}
          className="w-full bg-white/10 text-white font-semibold text-base py-4 rounded-2xl hover:bg-white/15 transition-all flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-5 h-5" />
          Wapas Jaao - Fields Edit Karo
        </button>

        <button
          onClick={onStartOver}
          className="w-full text-white/40 font-medium text-sm py-3 hover:text-white/60 transition-all flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Naya Form Upload Karo
        </button>
      </div>
    </div>
  );
}
