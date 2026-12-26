import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { maskResi } from '../../data/seed';
import { ServiceType, ShipmentItem } from '../../types/ikigai';
import { ItemThumb, PinkSparkle } from '../Icons';

interface UnclaimedTabProps {
  items: ShipmentItem[];
  onClaimRequest: (itemId: string, customerName: string, contact: string) => void;
}

export function UnclaimedTab({ items, onClaimRequest }: UnclaimedTabProps) {
  const [batchFilter, setBatchFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [claimingItem, setClaimingItem] = useState<ShipmentItem | null>(null);
  const [claimName, setClaimName] = useState('');
  const [claimContact, setClaimContact] = useState('');
  const [claimSuccess, setClaimSuccess] = useState<string | null>(null);

  const unclaimedItems = useMemo(() => items.filter((i) => i.isUnclaimed), [items]);
  const batches = useMemo(
    () => Array.from(new Set(unclaimedItems.map((i) => i.batch))).sort((a, b) => b - a),
    [unclaimedItems]
  );
  const services: ServiceType[] = ['HC BKK-JKT', 'F2F', 'Sharing Bagasi', 'WH Thai'];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unclaimedItems.filter((item) => {
      if (batchFilter !== 'all' && String(item.batch) !== batchFilter) return false;
      if (serviceFilter !== 'all' && item.service !== serviceFilter) return false;
      if (q && !item.itemName.toLowerCase().includes(q) && !item.resi.toLowerCase().includes(q)) {
        return false;
      }
      if (dateFrom && item.isoDate < dateFrom) return false;
      if (dateTo && item.isoDate > dateTo) return false;
      return true;
    });
  }, [unclaimedItems, batchFilter, serviceFilter, search, dateFrom, dateTo]);

  const handleSubmitClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimingItem || !claimName.trim() || !claimContact.trim()) return;
    onClaimRequest(claimingItem.id, claimName.trim(), claimContact.trim());
    setClaimSuccess(`Pengajuan klaim untuk "${claimingItem.itemName}" telah dikirim ke admin IKIGAI.`);
    setClaimingItem(null);
    setClaimName('');
    setClaimContact('');
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-display text-[36px] sm:text-[42px] font-bold tracking-tight text-[#1B3B73] leading-tight flex items-start gap-1.5">
          <span>Barang Unclaimed</span>
          <PinkSparkle className="w-5 h-5 mt-1" />
        </h1>
        <p className="text-[14.5px] text-[#64748B] mt-2 leading-relaxed max-w-3xl">
          Barang yang sudah sampai tetapi belum ada pemiliknya. Merasa ini barangmu? Hubungi admin IKIGAI sebelum batas
          klaim. Barang yang lewat batas klaim menjadi milik IKIGAI dan tidak ditampilkan lagi.
        </p>
      </div>

      {/* Filters Row 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          aria-label="Filter Batch Unclaimed"
          className="h-12 rounded-2xl bg-white border border-[#EBCAD6] px-4 text-[14px] font-medium text-[#1B3B73] focus:border-[#E80F7D]"
        >
          <option value="all">Semua Batch</option>
          {batches.map((b) => (
            <option key={b} value={String(b)}>
              Batch {b}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama barang..."
          aria-label="Cari nama barang unclaimed"
          className="h-12 rounded-2xl bg-white border border-[#EBCAD6] px-4 text-[14px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
        />

        <select
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          aria-label="Filter Service Unclaimed"
          className="h-12 rounded-2xl bg-white border border-[#EBCAD6] px-4 text-[14px] font-medium text-[#1B3B73] focus:border-[#E80F7D]"
        >
          <option value="all">Semua Service</option>
          {services.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Filters Row 2 — Date Range */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-center gap-3 text-[13px] font-medium text-[#64748B]">
          <span className="w-12 shrink-0">Dari</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="flex-1 h-12 rounded-2xl bg-white border border-[#EBCAD6] px-4 text-[14px] text-[#1B3B73] focus:border-[#E80F7D]"
          />
        </label>
        <label className="flex items-center gap-3 text-[13px] font-medium text-[#64748B]">
          <span className="w-12 shrink-0">Sampai</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="flex-1 h-12 rounded-2xl bg-white border border-[#EBCAD6] px-4 text-[14px] text-[#1B3B73] focus:border-[#E80F7D]"
          />
        </label>
      </div>

      <div className="flex items-center justify-between px-1">
        <p className="text-[13px] text-[#64748B] tabular-nums">{filtered.length} barang unclaimed</p>
        {(batchFilter !== 'all' || serviceFilter !== 'all' || search || dateFrom || dateTo) && (
          <button
            type="button"
            onClick={() => {
              setBatchFilter('all');
              setServiceFilter('all');
              setSearch('');
              setDateFrom('');
              setDateTo('');
            }}
            className="text-[12.5px] font-semibold text-[#E80F7D] hover:underline"
          >
            Reset filter
          </button>
        )}
      </div>

      {claimSuccess && (
        <div className="rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] px-4 py-3 text-[13.5px] text-[#156B3D] flex items-center justify-between gap-3">
          <span>{claimSuccess}</span>
          <button
            type="button"
            onClick={() => setClaimSuccess(null)}
            className="text-[#156B3D] hover:opacity-70"
            aria-label="Tutup pesan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Unclaimed Sticker Cards */}
      <div className="space-y-6 pt-2">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border-[1.5px] border-dashed border-[#EBCAD6] bg-white/80 px-6 py-12 text-center text-[15px] text-[#64748B]">
            Tidak ada barang unclaimed yang cocok dengan filter saat ini.
          </div>
        ) : (
          filtered.map((item) => (
            <article key={item.id} className="card-ikigai p-5 sm:p-6 relative">
              {/* Lime Masking Tape Strip */}
              <div
                aria-hidden="true"
                className="sticker-tape absolute -top-3 left-8 w-20 h-6 rounded-[2px] pointer-events-none"
              />

              <div className="flex flex-col md:flex-row md:items-center gap-5">
                <ItemThumb src={item.photoUrl} alt={item.itemName} className="w-full md:w-[118px] h-40 md:h-[138px]" />

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-display text-[20px] font-bold text-[#1B3B73] highlighter-lime">
                        {item.service}
                      </span>
                      <h3 className="text-[16px] font-bold text-[#1B3B73] mt-1.5">{item.itemName}</h3>
                    </div>
                    <span className="px-3.5 py-1 rounded-full bg-[#1B3B73] text-white text-[12px] font-bold whitespace-nowrap shrink-0 md:hidden">
                      Batch {item.batch}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 mt-4 text-[13.5px]">
                    <div>
                      <div className="text-[11px] font-bold tracking-wide text-[#94A3B8] uppercase">JUMLAH</div>
                      <div className="text-[#1B3B73] font-medium mt-0.5 tabular-nums">{item.qty || '—'}</div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold tracking-wide text-[#94A3B8] uppercase">KETERANGAN</div>
                      <div className="text-[#1B3B73] font-medium mt-0.5 font-mono tabular-nums">
                        Resi: {maskResi(item.resi)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold tracking-wide text-[#94A3B8] uppercase">TANGGAL</div>
                      <div className="text-[#1B3B73] font-medium mt-0.5 tabular-nums">{item.date}</div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold tracking-wide text-[#94A3B8] uppercase">BATAS KLAIM</div>
                      <div className="text-[#1B3B73] font-medium mt-0.5 tabular-nums">
                        {item.claimDeadlineDate
                          ? `${item.claimDeadlineDate} (sisa ${item.claimDaysLeft ?? 0} hari)`
                          : 'Tanggal tidak tercatat'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Batch Pill + Dashed Coral Unclaimed Box */}
                <div className="flex flex-col md:items-end gap-3 shrink-0 md:w-[195px]">
                  <span className="hidden md:inline-block px-4 py-1 rounded-full bg-[#1B3B73] text-white text-[12px] font-bold whitespace-nowrap">
                    Batch {item.batch}
                  </span>

                  <button
                    type="button"
                    onClick={() => setClaimingItem(item)}
                    className="w-full rounded-2xl bg-[#FFEFE7] border-[1.5px] border-dashed border-[#F2A88E] px-4 py-4 text-center hover:bg-[#FFE6DA] transition-colors"
                  >
                    <div className="text-[15px] font-bold text-[#B8421F]">Unclaimed</div>
                    <div className="text-[11.5px] text-[#C85A32] mt-1 leading-snug tabular-nums">
                      {item.claimDeadlineDate
                        ? `Batas klaim ${item.claimDeadlineDate} (sisa ${item.claimDaysLeft ?? 0} hari)`
                        : 'Hubungi admin untuk verifikasi klaim'}
                    </div>
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Claim Inquiry Modal */}
      {claimingItem && (
        <div
          className="fixed inset-0 z-50 bg-[#1B3B73]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setClaimingItem(null)}
        >
          <div
            className="w-full max-w-md card-ikigai p-6 animate-modal-in space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[22px] font-bold text-[#1B3B73]">Klaim Barang Unclaimed</h2>
                <p className="text-[13px] text-[#64748B] mt-0.5">
                  Batch {claimingItem.batch} · {claimingItem.itemName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClaimingItem(null)}
                className="p-1.5 rounded-full text-[#64748B] hover:bg-[#FCEAF0] hover:text-[#1B3B73]"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitClaim} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#1B3B73]">Nama / Customer ID *</label>
                <input
                  type="text"
                  required
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  placeholder="Contoh: CACA3171 / @username"
                  className="w-full h-11 rounded-xl border border-[#EBCAD6] px-3.5 text-[14px] text-[#1B3B73]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-[#1B3B73]">Nomor WhatsApp / Bukti Resi *</label>
                <input
                  type="text"
                  required
                  value={claimContact}
                  onChange={(e) => setClaimContact(e.target.value)}
                  placeholder="Contoh: 08123456789 / 4 digit akhir resi"
                  className="w-full h-11 rounded-xl border border-[#EBCAD6] px-3.5 text-[14px] text-[#1B3B73]"
                />
              </div>
              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-xl font-bold text-[14px] btn-pink-primary"
                >
                  Kirim Pengajuan Klaim
                </button>
                <button
                  type="button"
                  onClick={() => setClaimingItem(null)}
                  className="h-11 px-4 rounded-xl border border-[#EBCAD6] text-[13.5px] font-semibold text-[#64748B] hover:text-[#1B3B73]"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
