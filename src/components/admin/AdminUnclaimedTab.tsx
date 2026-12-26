import { Fragment, useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';
import { exportTrackingCsv } from '../../utils/csv';
import { CustomerRecord, ShipmentItem } from '../../types/ikigai';
import { PinkSparkle } from '../Icons';

interface AdminUnclaimedTabProps {
  items: ShipmentItem[];
  customers: CustomerRecord[];
  onClaimItem: (itemId: string, ownerCustomerId?: string, ownerName?: string) => void;
  onRestoreItem: (itemId: string) => void;
}

export function AdminUnclaimedTab({
  items,
  customers,
  onClaimItem,
  onRestoreItem,
}: AdminUnclaimedTabProps) {
  const [search, setSearch] = useState('');
  const [batchFilter, setBatchFilter] = useState('all');
  const [claimFilter, setClaimFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>('unc-1');
  const [claimModalItem, setClaimModalItem] = useState<ShipmentItem | null>(null);
  const [selectedOwnerId, setSelectedOwnerId] = useState('');
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  const unclaimedItems = useMemo(() => items.filter((i) => i.isUnclaimed), [items]);
  const batches = useMemo(
    () => Array.from(new Set(unclaimedItems.map((i) => i.batch))).sort((a, b) => b - a),
    [unclaimedItems]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unclaimedItems.filter((item) => {
      if (batchFilter !== 'all' && String(item.batch) !== batchFilter) return false;
      if (claimFilter === 'has_date' && !item.claimDeadlineDate) return false;
      if (claimFilter === 'no_date' && item.claimDeadlineDate) return false;
      if (!q) return true;
      return (
        item.itemName.toLowerCase().includes(q) ||
        item.resi.toLowerCase().includes(q) ||
        (item.originalUsername || '').toLowerCase().includes(q)
      );
    });
  }, [unclaimedItems, batchFilter, claimFilter, search]);

  const handleConfirmClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimModalItem) return;
    const owner = customers.find((c) => c.id === selectedOwnerId);
    onClaimItem(claimModalItem.id, owner?.id, owner?.name);
    setClaimModalItem(null);
    setSelectedOwnerId('');
    setExpandedId(null);
  };

  return (
    <div className="space-y-5">
      {/* Header & Filter Card */}
      <section className="card-admin p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PinkSparkle className="w-4 h-4" />
            <h2 className="font-display text-[19px] font-bold tracking-tight text-[#1B3B73] uppercase">
              BARANG UNCLAIMED
            </h2>
          </div>
          <button
            type="button"
            onClick={() => exportTrackingCsv(filtered, 'ikigai-unclaimed')}
            className="h-9 px-4 rounded-2xl border border-[#F0D5DF] bg-white text-[12.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#E80F7D]" />
            Export CSV
          </button>
        </div>

        <p className="text-[13.5px] text-[#64748B] leading-relaxed">
          Semua barang Unclaimed dari semua batch. Username diganti <strong>NOT FOUND</strong>, identitas asal hanya
          terlihat di detail. Batas klaim 30 hari sejak ditandai, setelah itu barang hangus. Untuk menandai, centang{' '}
          <strong>Unclaimed</strong> di detail barang pada tab Tracking.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr] gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari barang, resi, atau username asal..."
            className="h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] text-[#1B3B73] placeholder:text-[#94A3B8]"
          />
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            aria-label="Filter Batch Unclaimed Admin"
            className="h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] font-medium text-[#1B3B73]"
          >
            <option value="all">Semua Batch</option>
            {batches.map((b) => (
              <option key={b} value={String(b)}>
                Batch {b}
              </option>
            ))}
          </select>
        </div>

        <div className="max-w-[260px]">
          <select
            value={claimFilter}
            onChange={(e) => setClaimFilter(e.target.value)}
            aria-label="Filter status klaim"
            className="w-full h-11 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] font-medium text-[#1B3B73]"
          >
            <option value="all">Semua status klaim</option>
            <option value="has_date">Ada batas klaim</option>
            <option value="no_date">Tanggal tidak tercatat</option>
          </select>
        </div>
      </section>

      {/* Table Card */}
      <section className="card-admin p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <PinkSparkle className="w-4 h-4" />
          <h2 className="font-display text-[19px] font-bold tracking-tight text-[#1B3B73] uppercase">
            DAFTAR BARANG UNCLAIMED
          </h2>
        </div>

        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="bg-[#FCEAF0] text-[#1B3B73] text-[13px] font-bold">
                <th className="py-3 px-3.5 rounded-l-xl">Batch</th>
                <th className="py-3 px-3.5">Username</th>
                <th className="py-3 px-3.5">Barang</th>
                <th className="py-3 px-3.5">Resi</th>
                <th className="py-3 px-3.5">Tanggal</th>
                <th className="py-3 px-3.5">Arrived Indo</th>
                <th className="py-3 px-3.5 rounded-r-xl">Batas klaim</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4E6EC] text-[13.5px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#64748B]">
                    Tidak ada barang unclaimed yang cocok.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const isOpen = expandedId === item.id;
                  return (
                    <Fragment key={item.id}>
                      <tr
                        onClick={() => setExpandedId(isOpen ? null : item.id)}
                        className={`cursor-pointer transition-colors ${
                          isOpen ? 'bg-[#FFF0F5]' : 'hover:bg-[#FFF9FB]'
                        }`}
                      >
                        <td className="py-3.5 px-3.5 text-[#334155] font-medium align-top">
                          Batch {item.batch}
                        </td>
                        <td className="py-3.5 px-3.5 font-extrabold text-[#1B3B73] leading-tight align-top">
                          NOT
                          <br />
                          FOUND
                        </td>
                        <td className="py-3.5 px-3.5 text-[#1B3B73] align-top">
                          <span>{item.itemName}</span>{' '}
                          <span className="text-[#94A3B8] font-bold">{isOpen ? '×' : ''}</span>
                        </td>
                        <td className="py-3.5 px-3.5 font-mono text-[12.5px] text-[#334155] align-top">
                          {item.resi}
                        </td>
                        <td className="py-3.5 px-3.5 tabular-nums text-[#334155] align-top">
                          {item.date}
                        </td>
                        <td className="py-3.5 px-3.5 text-[#334155] align-top">
                          {item.arrivedIndo ? 'Sudah' : 'Belum'}
                        </td>
                        <td className="py-3.5 px-3.5 align-top">
                          {item.claimDeadlineDate ? (
                            <span className="inline-block px-3 py-1 rounded-full bg-[#DCFCE7] text-[#156B3D] text-[11.5px] font-bold whitespace-nowrap tabular-nums">
                              s/d {item.claimDeadlineDate} · sisa {item.claimDaysLeft ?? 0} hari
                            </span>
                          ) : (
                            <span className="text-[12.5px] text-[#64748B]">tanggal tidak tercatat</span>
                          )}
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td colSpan={7} className="bg-white px-3.5 py-4 space-y-4">
                            <div className="rounded-2xl bg-[#F5F5F6] p-4 space-y-2 text-[13px] text-[#334155]">
                              <div>
                                <strong className="text-[#1B3B73]">Username asal:</strong>{' '}
                                {item.originalUsername || 'tidak tercatat'} ·{' '}
                                <strong className="text-[#1B3B73]">Customer ID asal:</strong>{' '}
                                {item.originalCustomerId || '-'}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span>
                                  <strong className="text-[#1B3B73]">Ditandai Unclaimed:</strong>{' '}
                                  {item.unclaimedMarkedDate || '-'} ·{' '}
                                  <strong className="text-[#1B3B73]">Batas klaim:</strong>
                                </span>
                                {item.claimDeadlineDate ? (
                                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#156B3D] text-[11.5px] font-bold tabular-nums">
                                    s/d {item.claimDeadlineDate} · sisa {item.claimDaysLeft ?? 0} hari
                                  </span>
                                ) : (
                                  <span>tanggal tidak tercatat</span>
                                )}
                              </div>
                              <div>
                                <strong className="text-[#1B3B73]">Alasan:</strong> {item.unclaimedReason || '-'}
                              </div>
                              <div>
                                <strong className="text-[#1B3B73]">Catatan baris:</strong> {item.notes || '-'}
                              </div>
                            </div>

                            <div className="space-y-2 text-[13px]">
                              <div className="text-[11.5px] font-bold uppercase tracking-wide text-[#94A3B8]">
                                FOTO ARRIVE WH THAI
                              </div>
                              {item.photoUrl ? (
                                <button
                                  type="button"
                                  onClick={() => setPreviewPhotoUrl(item.photoUrl!)}
                                  className="text-[#1B3B73] font-semibold underline hover:text-[#E80F7D]"
                                >
                                  Lihat Foto Arrival ({item.itemName})
                                </button>
                              ) : (
                                <p className="text-[#64748B]">Belum ada foto arrival.</p>
                              )}

                              <div className="pt-2 text-[11.5px] font-bold uppercase tracking-wide text-[#94A3B8]">
                                FOTO &amp; BUKTI CUSTOMER
                              </div>
                              {item.proofPhotos && item.proofPhotos.length > 0 ? (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {item.proofPhotos.map((ph) => (
                                    <button
                                      key={ph.id}
                                      type="button"
                                      onClick={() => setPreviewPhotoUrl(ph.dataUrl)}
                                      className="w-16 h-16 rounded-xl overflow-hidden border border-[#EBCAD6] hover:border-[#E80F7D] shrink-0"
                                      title={ph.name}
                                    >
                                      <img
                                        src={ph.dataUrl}
                                        alt={ph.name}
                                        className="w-full h-full object-cover"
                                      />
                                    </button>
                                  ))}
                                </div>
                              ) : item.proofLinkLabel ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    item.photoUrl && setPreviewPhotoUrl(item.photoUrl)
                                  }
                                  className="text-blue-700 font-medium underline hover:text-[#E80F7D]"
                                >
                                  {item.proofLinkLabel}
                                </button>
                              ) : (
                                <p className="text-[#64748B]">Belum ada bukti terlampir.</p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 pt-1">
                              <button
                                type="button"
                                onClick={() => setClaimModalItem(item)}
                                className="h-11 px-6 rounded-2xl text-[13.5px] font-bold btn-pink-primary whitespace-nowrap"
                              >
                                Jadikan Claimed
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onRestoreItem(item.id);
                                  setExpandedId(null);
                                }}
                                className="h-11 px-6 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] whitespace-nowrap"
                              >
                                Kembalikan (bukan Unclaimed)
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Claim Modal */}
      {claimModalItem && (
        <div
          className="fixed inset-0 z-50 bg-[#1B3B73]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setClaimModalItem(null)}
        >
          <form
            onSubmit={handleConfirmClaim}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md card-admin p-6 space-y-4 animate-modal-in"
          >
            <div>
              <h3 className="font-display text-[20px] font-bold text-[#1B3B73]">Jadikan Claimed</h3>
              <p className="text-[13px] text-[#64748B] mt-0.5">{claimModalItem.itemName}</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-semibold text-[#1B3B73]">Assign ke Customer (opsional)</label>
              <select
                value={selectedOwnerId}
                onChange={(e) => setSelectedOwnerId(e.target.value)}
                className="w-full h-11 rounded-xl border border-[#EBCAD6] bg-white px-3.5 text-[14px] text-[#1B3B73]"
              >
                <option value="">Tandai claimed tanpa assign ID</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2.5">
              <button type="submit" className="flex-1 h-11 rounded-xl font-bold text-[13.5px] btn-pink-primary">
                Konfirmasi Claimed
              </button>
              <button
                type="button"
                onClick={() => setClaimModalItem(null)}
                className="h-11 px-4 rounded-xl border border-[#EBCAD6] text-[13.5px] font-semibold text-[#64748B]"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Photo Preview Modal */}
      {previewPhotoUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setPreviewPhotoUrl(null)}
        >
          <div className="relative max-w-md w-full bg-white rounded-3xl p-3 animate-modal-in" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewPhotoUrl(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 text-[#1B3B73] shadow flex items-center justify-center"
              aria-label="Tutup foto"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewPhotoUrl}
              alt="Foto Barang Unclaimed"
              referrerPolicy="no-referrer"
              className="w-full rounded-2xl object-cover aspect-square"
            />
          </div>
        </div>
      )}
    </div>
  );
}
