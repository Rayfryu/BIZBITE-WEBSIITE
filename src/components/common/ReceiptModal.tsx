import React from 'react';
import { Transaction, StandProfile } from '../../types';
import { Printer, X, CheckCircle2 } from 'lucide-react';

interface ReceiptModalProps {
  transaction: Transaction | null;
  stand: StandProfile;
  isOpen: boolean;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  transaction,
  stand,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !transaction) return null;

  const handlePrint = () => {
    window.print();
  };

  const formattedDate = new Date(transaction.timestamp).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="no-print flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span className="font-display text-sm font-bold text-slate-900">Transaksi Berhasil</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup struk"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Thermal Receipt Container */}
        <div className="p-6 overflow-y-auto font-mono text-xs text-slate-800 bg-white tabular-nums">
          <div className="text-center pb-4 border-b border-dashed border-slate-300">
            <h2 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
              {stand.name}
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">{stand.location}</p>
            <p className="text-[11px] text-slate-500">Kantin & Bisnis Center Sekolah</p>
            <p className="text-[10px] text-slate-400 mt-1">Telp/WA: {stand.phone}</p>
          </div>

          {/* Receipt Info */}
          <div className="py-3 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">No. Nota:</span>
              <span className="font-semibold text-slate-700">{transaction.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Waktu:</span>
              <span className="text-slate-700">{formattedDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Kasir:</span>
              <span className="text-slate-700">{stand.ownerName.split(' ')[0]}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pelanggan:</span>
              <span className="text-slate-700">{transaction.buyerName || 'Pembeli Fisik'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Metode:</span>
              <span className="font-medium text-slate-700">{transaction.paymentMethod}</span>
            </div>
          </div>

          {/* Items Table */}
          <div className="py-3 border-b border-dashed border-slate-300 space-y-2">
            {transaction.items.map((item, idx) => (
              <div key={idx} className="space-y-0.5">
                <div className="font-medium text-slate-900">{item.productName}</div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    {item.quantity} x Rp {item.price.toLocaleString('id-ID')}
                  </span>
                  <span className="font-semibold text-slate-800">
                    Rp {item.subtotal.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Payment Summary */}
          <div className="py-3 border-b border-dashed border-slate-300 space-y-1.5 text-xs">
            <div className="flex justify-between font-bold text-sm text-slate-900 pt-1">
              <span>TOTAL</span>
              <span>Rp {transaction.totalAmount.toLocaleString('id-ID')}</span>
            </div>

            {transaction.paymentMethod === 'Tunai' && transaction.cashPaid && (
              <>
                <div className="flex justify-between text-slate-600 pt-1">
                  <span>Bayar Tunai</span>
                  <span>Rp {transaction.cashPaid.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>Kembali</span>
                  <span>Rp {(transaction.change || 0).toLocaleString('id-ID')}</span>
                </div>
              </>
            )}
          </div>

          {/* Footer Receipt Notice */}
          <div className="text-center pt-4 text-[10px] text-slate-500 space-y-1">
            <p>*** TERIMA KASIH ***</p>
            <p>Selamat menikmati & selamat belajar!</p>
            <p className="text-[9px] text-slate-400">Bizbite Smart School Canteen</p>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="no-print p-4 border-t border-slate-100 bg-slate-50/80 flex items-center gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shadow-2xs"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Struk Fisik</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
