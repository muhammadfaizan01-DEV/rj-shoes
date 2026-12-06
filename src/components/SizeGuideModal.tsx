import { useEffect, useRef } from 'react';
import { Ruler, X } from 'lucide-react';

export function SizeGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[92vw] max-w-lg rounded-2xl p-0 bg-white shadow-2xl border border-zinc-200 overflow-hidden"
    >
      <div className="bg-zinc-950 text-white px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ruler className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold">RJ Shoes Size Guide (UK / EU / CM)</h3>
        </div>
        <button type="button" onClick={onClose} aria-label="Close size guide" className="text-zinc-400 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-5 text-sm">
        <p className="text-zinc-600 mb-3">
          Measure your foot from heel to longest toe. If you are between sizes, we recommend sizing up for maximum comfort.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-zinc-100 text-zinc-700">
                <th className="py-2 px-3 font-bold">UK / PK Size</th>
                <th className="py-2 px-3 font-bold">EU Size</th>
                <th className="py-2 px-3 font-bold">Foot Length (cm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {[
                ['5 (Women)', '38', '24.0 cm'],
                ['6', '39–40', '24.8 cm'],
                ['7', '41', '25.5 cm'],
                ['8', '42', '26.3 cm'],
                ['9', '43', '27.1 cm'],
                ['10', '44', '27.9 cm'],
                ['11', '45', '28.7 cm'],
              ].map(([uk, eu, cm]) => (
                <tr key={uk}>
                  <td className="py-2 px-3 font-semibold">{uk}</td>
                  <td className="py-2 px-3">{eu}</td>
                  <td className="py-2 px-3">{cm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-zinc-500">
          Need help choosing your size? WhatsApp us at <strong>03222178251</strong> — we also offer easy 7-day size exchange!
        </p>
      </div>
    </dialog>
  );
}
