import { useState } from 'react';
import { Check } from 'lucide-react';
import { TERMS_AND_CONDITIONS } from '../../data/seed';
import { CustomerTab, ServiceType, ShipmentItem } from '../../types/ikigai';
import { PinkSparkle } from '../Icons';

interface SubmitFormTabProps {
  activeBatch: number;
  onSubmitOrder: (payload: {
    service: ServiceType;
    customerId: string;
    username?: string;
    itemName: string;
    qty: string;
    resi: string;
    notes?: string;
    batch?: number;
  }) => ShipmentItem;
  onNavigateTab: (tab: CustomerTab) => void;
}

export function SubmitFormTab({ activeBatch, onSubmitOrder, onNavigateTab }: SubmitFormTabProps) {
  const [service, setService] = useState<ServiceType>('F2F');
  const [customerId, setCustomerId] = useState('');
  const [username, setUsername] = useState('');
  const [itemName, setItemName] = useState('');
  const [qty, setQty] = useState('1');
  const [resi, setResi] = useState('');
  const [notes, setNotes] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [error, setError] = useState('');
  const [submittedItem, setSubmittedItem] = useState<ShipmentItem | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!customerId.trim()) {
      setError('Customer ID wajib diisi.');
      return;
    }
    if (!itemName.trim()) {
      setError('Nama barang wajib diisi.');
      return;
    }
    if (!agreed) {
      setError('Harap centang persetujuan Terms & Condition.');
      return;
    }
    const created = onSubmitOrder({
      service,
      customerId: customerId.trim().toUpperCase(),
      username: username.trim() || undefined,
      itemName: itemName.trim(),
      qty: qty.trim() || '1',
      resi: resi.trim() || '-',
      notes: notes.trim() || undefined,
      batch: activeBatch,
    });
    setSubmittedItem(created);
    setItemName('');
    setResi('');
    setNotes('');
    setQty('1');
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-display text-[32px] sm:text-[40px] font-bold tracking-tight text-[#1B3B73] leading-tight flex items-start gap-1.5 flex-wrap">
          <span>[sharing bagasi] BKK - INA by Ikigai</span>
          <PinkSparkle className="w-5 h-5 mt-1" />
        </h1>
        <p className="text-[15px] text-[#64748B] mt-2">
          Mohon dibaca &amp; diperhatikan sampai akhir agar tidak terjadi miskomunikasi
        </p>
      </div>

      {/* Terms & Condition Cream Box */}
      <div className="rounded-3xl bg-[#FFF9E0] border-[1.5px] border-dashed border-[#EDD593] p-5 sm:p-7 space-y-3.5">
        <h2 className="text-[14.5px] font-bold text-[#1B3B73]">Terms &amp; Condition</h2>
        <ul className="space-y-1.5 text-[13.5px] text-[#434F5E] list-disc pl-5 leading-relaxed">
          {TERMS_AND_CONDITIONS.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        <p className="pt-1 text-[13.5px] font-bold text-[#E80F7D]">
          Mengisi Form = Menyetujui TnC yang berlaku
        </p>
      </div>

      {submittedItem ? (
        <div className="card-ikigai p-6 sm:p-8 text-center space-y-4 animate-modal-in">
          <div className="w-14 h-14 rounded-2xl bg-[#DCFCE7] text-[#156B3D] flex items-center justify-center mx-auto">
            <Check className="w-7 h-7" />
          </div>
          <div>
            <h2 className="font-display text-[24px] font-bold text-[#1B3B73]">Form Berhasil Dikirim!</h2>
            <p className="text-[14px] text-[#64748B] mt-1">
              Pesanan <strong className="text-[#1B3B73]">{submittedItem.itemName}</strong> untuk ID{' '}
              <span className="font-mono font-bold text-[#E80F7D]">{submittedItem.customerId}</span> telah masuk ke{' '}
              <strong>Batch {submittedItem.batch}</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigateTab('tracking')}
              className="h-11 px-6 rounded-xl font-bold text-[14px] btn-pink-primary"
            >
              Cek di Tracking
            </button>
            <button
              type="button"
              onClick={() => setSubmittedItem(null)}
              className="h-11 px-5 rounded-xl border border-[#EBCAD6] text-[13.5px] font-semibold text-[#1B3B73] hover:border-[#E80F7D]"
            >
              Submit Barang Lain
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card-ikigai p-6 sm:p-8 space-y-7">
          {error && (
            <div className="rounded-xl bg-[#FEE4E2] border border-[#FECDCA] px-4 py-3 text-[13.5px] text-[#B42318]">
              {error}
            </div>
          )}

          {/* 01. Service */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <PinkSparkle className="w-4 h-4" />
              <h2 className="font-display text-[20px] font-bold text-[#1B3B73]">01. Service</h2>
            </div>
            <div className="space-y-1.5">
              <label className="block text-[13.5px] font-bold text-[#1B3B73]">
                Service <span className="text-[#E80F7D]">*</span>
              </label>
              <select
                value={service}
                onChange={(e) => setService(e.target.value as ServiceType)}
                className="w-full h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14.5px] text-[#1B3B73] focus:border-[#E80F7D]"
              >
                <option value="F2F">F2F</option>
                <option value="HC BKK-JKT">HC BKK-JKT</option>
                <option value="Sharing Bagasi">Sharing Bagasi</option>
                <option value="WH Thai">WH Thai</option>
              </select>
            </div>
          </div>

          {/* 02. Identitas Customer */}
          <div className="space-y-3 pt-4 border-t border-[#F4E6EC]">
            <div className="flex items-center gap-2">
              <PinkSparkle className="w-4 h-4" />
              <h2 className="font-display text-[20px] font-bold text-[#1B3B73]">02. Identitas Customer</h2>
            </div>
            <p className="text-[13.5px] text-[#64748B]">Masukkan Customer ID dari admin IKIGAI.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-bold text-[#1B3B73]">
                  Customer ID <span className="text-[#E80F7D]">*</span>
                </label>
                <input
                  type="text"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value.toUpperCase())}
                  placeholder="Contoh: CACA3171"
                  className="w-full h-12 rounded-2xl border border-[#EBCAD6] px-4 text-[14.5px] font-mono text-[#1B3B73] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-bold text-[#1B3B73]">
                  Username WA (4 nobel) / X / IG (opsional)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: @username / 3171"
                  className="w-full h-12 rounded-2xl border border-[#EBCAD6] px-4 text-[14.5px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
                />
              </div>
            </div>
          </div>

          {/* 03. Detail Barang & Resi */}
          <div className="space-y-3 pt-4 border-t border-[#F4E6EC]">
            <div className="flex items-center gap-2">
              <PinkSparkle className="w-4 h-4" />
              <h2 className="font-display text-[20px] font-bold text-[#1B3B73]">03. Detail Barang &amp; Resi</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-[1.6fr_0.5fr] gap-4">
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-bold text-[#1B3B73]">
                  Nama Barang <span className="text-[#E80F7D]">*</span>
                </label>
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Contoh: 1 Gentlewoman Tote Bag + keychain"
                  className="w-full h-12 rounded-2xl border border-[#EBCAD6] px-4 text-[14.5px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-bold text-[#1B3B73]">Jumlah</label>
                <input
                  type="text"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="1"
                  className="w-full h-12 rounded-2xl border border-[#EBCAD6] px-4 text-[14.5px] text-[#1B3B73] tabular-nums focus:border-[#E80F7D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-bold text-[#1B3B73]">Nomor Resi / Tracking</label>
                <input
                  type="text"
                  value={resi}
                  onChange={(e) => setResi(e.target.value)}
                  placeholder="Contoh: TH06623231351C"
                  className="w-full h-12 rounded-2xl border border-[#EBCAD6] px-4 text-[14.5px] font-mono text-[#1B3B73] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-bold text-[#1B3B73]">Batch Aktif</label>
                <div className="h-12 rounded-2xl border border-[#EBCAD6] bg-[#FAF7F8] px-4 flex items-center text-[14.5px] font-semibold text-[#1B3B73]">
                  Batch {activeBatch}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[13.5px] font-bold text-[#1B3B73]">Catatan Tambahan (opsional)</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Permintaan bubble wrap, split box, atau detail paket..."
                className="w-full rounded-2xl border border-[#EBCAD6] px-4 py-3 text-[14px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="w-5 h-5 rounded border-2 border-[#C7B8C0] accent-[#E80F7D]"
            />
            <span className="text-[13.5px] text-[#475569]">
              Saya telah membaca dan menyetujui seluruh Terms &amp; Condition di atas.
            </span>
          </label>

          <button
            type="submit"
            className="w-full h-13 rounded-2xl text-[15px] font-bold btn-pink-primary"
          >
            Kirim Form Pesanan
          </button>
        </form>
      )}
    </section>
  );
}
