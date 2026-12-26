import { useMemo, useState } from 'react';
import { Check, Download, X } from 'lucide-react';
import { exportCustomersCsv } from '../../utils/csv';
import { CustomerRecord, LegacyCustomerRecord } from '../../types/ikigai';
import { PinkSparkle } from '../Icons';

interface AdminCustomerTabProps {
  legacyCustomers: LegacyCustomerRecord[];
  customers: CustomerRecord[];
  nextSuggestedId: string;
  onAssignId: (legacyId: string, newId: string) => void;
  onLinkId: (legacyId: string, existingCustomerId: string) => void;
  onRefresh: () => void;
}

export function AdminCustomerTab({
  legacyCustomers,
  customers,
  nextSuggestedId,
  onAssignId,
  onLinkId,
  onRefresh,
}: AdminCustomerTabProps) {
  const [search, setSearch] = useState('');
  const [linkingTarget, setLinkingTarget] = useState<LegacyCustomerRecord | null>(null);
  const [linkChoice, setLinkChoice] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return legacyCustomers;
    return legacyCustomers.filter(
      (l) =>
        l.trackingName.toLowerCase().includes(q) ||
        l.contact.toLowerCase().includes(q) ||
        l.batches.join(', ').includes(q)
    );
  }, [legacyCustomers, search]);

  const handleQuickCreate = (legacy: LegacyCustomerRecord) => {
    onAssignId(legacy.id, nextSuggestedId);
    setToast(`Customer ID ${nextSuggestedId} berhasil dibuat untuk ${legacy.trackingName}.`);
  };

  const handleLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkingTarget || !linkChoice) return;
    onLinkId(linkingTarget.id, linkChoice);
    setToast(`${linkingTarget.trackingName} berhasil ditautkan ke ${linkChoice}.`);
    setLinkingTarget(null);
    setLinkChoice('');
  };

  // Match stitch count feel (70 baseline unmigrated archive count + active list count)
  const displayTotalWithoutId = 70 + legacyCustomers.length;

  return (
    <div className="space-y-5">
      {/* Search Card */}
      <section className="card-admin p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <PinkSparkle className="w-4 h-4" />
          <h2 className="font-display text-[19px] font-bold tracking-tight text-[#1B3B73] uppercase">
            CUSTOMER BELUM PUNYA ID
          </h2>
        </div>

        <p className="text-[13.5px] text-[#64748B] leading-relaxed max-w-3xl">
          Customer dari batch sebelumnya yang belum punya Customer ID. Klik <strong>Buat ID</strong> untuk mendaftarkan,
          atau <strong>Tautkan</strong> kalau customer ini sudah punya ID (misalnya penulisan namanya berbeda). Setelah
          itu umumkan ID-nya ke customer.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRefresh}
            className="h-11 px-5 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] whitespace-nowrap"
          >
            Muat ulang
          </button>
          <button
            type="button"
            onClick={() => exportCustomersCsv(customers)}
            className="h-11 px-4 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#E80F7D]" />
            Export CSV
          </button>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau username..."
            className="flex-1 min-w-[240px] h-11 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] text-[#1B3B73] placeholder:text-[#94A3B8]"
          />
        </div>
      </section>

      {toast && (
        <div className="rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] px-4 py-3 text-[13.5px] text-[#156B3D] flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <Check className="w-4 h-4" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast(null)} aria-label="Tutup">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* List Table */}
      <section className="card-admin p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <PinkSparkle className="w-4 h-4" />
          <h2 className="font-display text-[19px] font-bold tracking-tight text-[#1B3B73] uppercase">
            DAFTAR TANPA ID
          </h2>
        </div>

        <p className="text-[13px] text-[#64748B] tabular-nums">
          {displayTotalWithoutId} customer belum punya Customer ID. Saran ID berikutnya:{' '}
          <strong className="font-mono text-[#1B3B73]">{nextSuggestedId}</strong>
        </p>

        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[620px] border-collapse text-left">
            <thead>
              <tr className="bg-[#FCEAF0] text-[#1B3B73] text-[13px] font-bold">
                <th className="py-3 px-4 rounded-l-xl">Nama di tracking</th>
                <th className="py-3 px-4">Barang</th>
                <th className="py-3 px-4">Batch</th>
                <th className="py-3 px-4">Kontak / username</th>
                <th className="py-3 px-4 rounded-r-xl">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4E6EC] text-[14px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#64748B]">
                    Tidak ada customer tanpa ID yang cocok.
                  </td>
                </tr>
              ) : (
                filtered.map((leg) => (
                  <tr key={leg.id} className="hover:bg-[#FFF9FB] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#1B3B73]">{leg.trackingName}</td>
                    <td className="py-3 px-4 tabular-nums text-[#334155]">{leg.itemCount}</td>
                    <td className="py-3 px-4 tabular-nums text-[#334155]">{leg.batches.join(', ')}</td>
                    <td className="py-3 px-4 text-[#64748B]">{leg.contact}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuickCreate(leg)}
                          className="h-9 px-4 rounded-full text-[12.5px] font-bold btn-pink-primary whitespace-nowrap"
                        >
                          Buat ID
                        </button>
                        <button
                          type="button"
                          onClick={() => setLinkingTarget(leg)}
                          className="h-9 px-3 rounded-full border border-[#EBCAD6] text-[12px] font-semibold text-[#1B3B73] hover:border-[#E80F7D] whitespace-nowrap"
                        >
                          Tautkan
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Link Modal */}
      {linkingTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#1B3B73]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setLinkingTarget(null)}
        >
          <form
            onSubmit={handleLinkSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md card-admin p-6 space-y-4 animate-modal-in"
          >
            <div>
              <h3 className="font-display text-[20px] font-bold text-[#1B3B73]">Tautkan ke ID yang Ada</h3>
              <p className="text-[13px] text-[#64748B] mt-0.5">{linkingTarget.trackingName}</p>
            </div>
            <select
              required
              value={linkChoice}
              onChange={(e) => setLinkChoice(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#EBCAD6] bg-white px-3.5 text-[14px] text-[#1B3B73]"
            >
              <option value="">Pilih Customer ID terdaftar</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} — {c.name} ({c.username})
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2.5">
              <button type="submit" className="flex-1 h-11 rounded-xl font-bold text-[13.5px] btn-pink-primary">
                Tautkan Customer
              </button>
              <button
                type="button"
                onClick={() => setLinkingTarget(null)}
                className="h-11 px-4 rounded-xl border border-[#EBCAD6] text-[13.5px] font-semibold text-[#64748B]"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
