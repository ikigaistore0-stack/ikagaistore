import { Fragment, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Download, Flag, X } from 'lucide-react';
import { exportTrackingCsv } from '../../utils/csv';
import {
  InvoiceRecord,
  ShipmentItem,
  TrackingFilterPill,
} from '../../types/ikigai';
import { PinkSparkle } from '../Icons';

interface AdminTrackingTabProps {
  selectedBatch: number;
  onChangeBatch: (batch: number) => void;
  availableBatches: number[];
  activeFilter: TrackingFilterPill;
  onChangeFilter: (filter: TrackingFilterPill) => void;
  items: ShipmentItem[];
  invoices: InvoiceRecord[];
  onRefresh: () => void;
  onUpdateItem: (itemId: string, patch: Partial<ShipmentItem>) => void;
  onMarkUnclaimed: (itemId: string, reason: string) => void;
  onCreateInvoiceShortcut: (batch: number, customerName: string) => void;
}

interface CustomerGroup {
  key: string;
  customerId: string;
  customerName: string;
  items: ShipmentItem[];
  arrivedCount: number;
  shippingCount: number;
  hasUnarrived: boolean;
  needsPacking: boolean;
  readyForInvoice: boolean;
  hasUnpaidInvoice: boolean;
}

const FILTER_PILLS: { id: TrackingFilterPill; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'belum_arrived', label: 'Belum Arrived Indo' },
  { id: 'perlu_packing', label: 'Perlu dicek packing' },
  { id: 'siap_invoice', label: 'Siap dibuat invoice' },
  { id: 'belum_lunas', label: 'Belum lunas' },
];

export function AdminTrackingTab({
  selectedBatch,
  onChangeBatch,
  availableBatches,
  activeFilter,
  onChangeFilter,
  items,
  invoices,
  onRefresh,
  onUpdateItem,
  onMarkUnclaimed,
  onCreateInvoiceShortcut,
}: AdminTrackingTabProps) {
  const [search, setSearch] = useState('');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [unclaimedTarget, setUnclaimedTarget] = useState<ShipmentItem | null>(null);
  const [unclaimedReason, setUnclaimedReason] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<{ src: string; alt: string } | null>(null);

  const groups = useMemo<CustomerGroup[]>(() => {
    const batchItems = items.filter((i) => !i.isUnclaimed && i.batch === selectedBatch);
    const map = new Map<string, ShipmentItem[]>();
    for (const item of batchItems) {
      const key = `${item.customerId || '-'}::${item.customerName}`;
      map.set(key, [...(map.get(key) || []), item]);
    }

    const q = search.trim().toLowerCase();

    return Array.from(map.entries())
      .map(([key, gItems]) => {
        const [cid, cname] = key.split('::');
        const arrivedCount = gItems.filter((i) => i.arrivedIndo).length;
        const shippingCount = gItems.filter((i) => i.siapShipping).length;
        const hasInvoice = invoices.some(
          (inv) =>
            inv.batch === selectedBatch &&
            inv.status !== 'BATAL' &&
            ((cid !== '-' && inv.customerId === cid) || inv.customerName === cname)
        );
        const hasUnpaidInvoice = invoices.some(
          (inv) =>
            inv.batch === selectedBatch &&
            inv.status === 'BELUM LUNAS' &&
            ((cid !== '-' && inv.customerId === cid) || inv.customerName === cname)
        );
        return {
          key,
          customerId: cid,
          customerName: cname,
          items: gItems,
          arrivedCount,
          shippingCount,
          hasUnarrived: arrivedCount < gItems.length,
          needsPacking: gItems.some((i) => i.arrivedIndo && !i.packingChecked),
          readyForInvoice: gItems.every((i) => i.arrivedIndo && i.packingChecked) && !hasInvoice,
          hasUnpaidInvoice,
        };
      })
      .filter((g) => {
        if (activeFilter === 'belum_arrived' && !g.hasUnarrived) return false;
        if (activeFilter === 'perlu_packing' && !g.needsPacking) return false;
        if (activeFilter === 'siap_invoice' && !g.readyForInvoice) return false;
        if (activeFilter === 'belum_lunas' && !g.hasUnpaidInvoice) return false;
        if (!q) return true;
        return (
          g.customerId.toLowerCase().includes(q) ||
          g.customerName.toLowerCase().includes(q) ||
          g.items.some(
            (i) => i.itemName.toLowerCase().includes(q) || i.resi.toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) => a.customerName.localeCompare(b.customerName));
  }, [items, invoices, selectedBatch, activeFilter, search]);

  const confirmMarkUnclaimed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unclaimedTarget) return;
    onMarkUnclaimed(unclaimedTarget.id, unclaimedReason.trim() || 'Tidak ada kode Ikigai');
    setUnclaimedTarget(null);
    setUnclaimedReason('');
  };

  return (
    <div className="space-y-5">
      {/* Filter Card */}
      <section className="card-admin p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <PinkSparkle className="w-4 h-4" />
          <h2 className="font-display text-[19px] font-bold tracking-tight text-[#1B3B73] uppercase">
            FILTER TRACKING
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            className="h-11 px-5 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] transition-colors whitespace-nowrap"
          >
            Refresh Data Tracking
          </button>
          <button
            type="button"
            onClick={() =>
              exportTrackingCsv(
                items.filter((i) => !i.isUnclaimed && i.batch === selectedBatch),
                `ikigai-tracking-batch-${selectedBatch}`
              )
            }
            className="h-11 px-4 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#E80F7D]" />
            Export CSV
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, ID, produk, atau resi..."
            aria-label="Cari tracking"
            className="h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
          />
          <select
            value={String(selectedBatch)}
            onChange={(e) => onChangeBatch(Number(e.target.value))}
            aria-label="Filter batch tracking"
            className="h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] font-medium text-[#1B3B73] focus:border-[#E80F7D]"
          >
            {availableBatches.map((b) => (
              <option key={b} value={String(b)}>
                Batch {b}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FILTER_PILLS.map((pill) => {
            const isActive = activeFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => onChangeFilter(pill.id)}
                className={`h-9 px-4 rounded-full text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#E80F7D] text-white shadow-[0_3px_10px_rgba(232,15,125,0.22)]'
                    : 'bg-white border border-[#EBCAD6] text-[#1B3B73] hover:border-[#E80F7D]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Customer List Table */}
      <section className="card-admin p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <PinkSparkle className="w-4 h-4" />
          <h2 className="font-display text-[19px] font-bold tracking-tight text-[#1B3B73] uppercase">
            DAFTAR CUSTOMER
          </h2>
        </div>

        <p className="text-[13px] text-[#64748B] tabular-nums">
          {groups.length} customer. Klik baris untuk melihat barangnya.
        </p>

        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[600px] border-collapse text-left">
            <thead>
              <tr className="bg-[#FCEAF0] text-[#1B3B73] text-[13px] font-bold">
                <th className="py-3 px-4 rounded-l-xl">Customer ID</th>
                <th className="py-3 px-4">Nama</th>
                <th className="py-3 px-4">Barang</th>
                <th className="py-3 px-4">Arrived Indo</th>
                <th className="py-3 px-4 rounded-r-xl">Siap Shipping</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4E6EC] text-[14px]">
              {groups.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#64748B]">
                    Tidak ada customer yang cocok dengan filter ini.
                  </td>
                </tr>
              ) : (
                groups.map((g) => {
                  const isOpen = expandedKey === g.key;
                  return (
                    <Fragment key={g.key}>
                      <tr
                        onClick={() => setExpandedKey(isOpen ? null : g.key)}
                        className={`cursor-pointer transition-colors ${
                          isOpen ? 'bg-[#FFF5F9]' : 'hover:bg-[#FFF9FB]'
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono text-[13.5px] text-[#475569] tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            {isOpen ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[#E80F7D]" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                            )}
                            {g.customerId}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#1B3B73]">{g.customerName}</td>
                        <td className="py-3.5 px-4 tabular-nums text-[#334155]">{g.items.length}</td>
                        <td className="py-3.5 px-4 tabular-nums text-[#334155]">
                          {g.arrivedCount}/{g.items.length}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-[#334155]">
                          {g.shippingCount > 0 ? `${g.shippingCount}/${g.items.length}` : '-'}
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td colSpan={5} className="bg-[#FAF8F9] p-4 sm:p-5">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[12.5px] font-bold text-[#1B3B73]">
                                  Detail Barang — {g.customerName} (Batch {selectedBatch})
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onCreateInvoiceShortcut(selectedBatch, g.customerName);
                                  }}
                                  className="h-8 px-3.5 rounded-full bg-[#E80F7D] text-white text-[12px] font-bold hover:bg-[#CE0C6F] transition-colors"
                                >
                                  Buat Invoice Customer
                                </button>
                              </div>

                              <div className="space-y-2.5">
                                {g.items.map((item) => (
                                  <div
                                    key={item.id}
                                    className="rounded-2xl bg-white border border-[#F0DFE6] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                                  >
                                    <div className="min-w-0 space-y-1">
                                      <div className="font-semibold text-[#1B3B73] text-[14px]">
                                        {item.itemName}
                                      </div>
                                      <div className="text-[12px] text-[#64748B] font-mono tabular-nums">
                                        {item.service} · Qty {item.qty} · Resi: {item.resi} · Tgl kirim:{' '}
                                        {item.shipDate || item.date}
                                      </div>
                                      {item.notes && (
                                        <div className="text-[12px] text-[#475569]">Note: {item.notes}</div>
                                      )}
                                      {item.proofPhotos && item.proofPhotos.length > 0 && (
                                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                          {item.proofPhotos.map((ph) => (
                                            <button
                                              key={ph.id}
                                              type="button"
                                              onClick={() =>
                                                setPreviewPhoto({ src: ph.dataUrl, alt: ph.name })
                                              }
                                              className="w-10 h-10 rounded-lg overflow-hidden border border-[#EBCAD6] hover:border-[#E80F7D] shrink-0"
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
                                      )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateItem(item.id, { arrivedIndo: !item.arrivedIndo })
                                        }
                                        className={`h-8 px-3 rounded-lg text-[12px] font-bold border inline-flex items-center gap-1 transition-colors ${
                                          item.arrivedIndo
                                            ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#156B3D]'
                                            : 'bg-white border-[#CBD5E1] text-[#64748B]'
                                        }`}
                                      >
                                        {item.arrivedIndo && <Check className="w-3.5 h-3.5" />}
                                        Arrived Indo
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateItem(item.id, { packingChecked: !item.packingChecked })
                                        }
                                        className={`h-8 px-3 rounded-lg text-[12px] font-bold border inline-flex items-center gap-1 transition-colors ${
                                          item.packingChecked
                                            ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#156B3D]'
                                            : 'bg-white border-[#CBD5E1] text-[#64748B]'
                                        }`}
                                      >
                                        {item.packingChecked && <Check className="w-3.5 h-3.5" />}
                                        Packing
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateItem(item.id, { siapShipping: !item.siapShipping })
                                        }
                                        className={`h-8 px-3 rounded-lg text-[12px] font-bold border inline-flex items-center gap-1 transition-colors ${
                                          item.siapShipping
                                            ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#156B3D]'
                                            : 'bg-white border-[#CBD5E1] text-[#64748B]'
                                        }`}
                                      >
                                        {item.siapShipping && <Check className="w-3.5 h-3.5" />}
                                        Siap Shipping
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setUnclaimedTarget(item)}
                                        className="h-8 px-3 rounded-lg text-[12px] font-bold border border-[#F2A88E] bg-[#FFEFE7] text-[#B8421F] hover:bg-[#FFE2D4] inline-flex items-center gap-1"
                                      >
                                        <Flag className="w-3 h-3" />
                                        Unclaimed
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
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

      {/* Mark Unclaimed Modal */}
      {unclaimedTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#1B3B73]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setUnclaimedTarget(null)}
        >
          <form
            onSubmit={confirmMarkUnclaimed}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md card-admin p-6 space-y-4 animate-modal-in"
          >
            <div>
              <h3 className="font-display text-[20px] font-bold text-[#1B3B73]">Tandai Barang Unclaimed</h3>
              <p className="text-[13px] text-[#64748B] mt-1">{unclaimedTarget.itemName}</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-semibold text-[#1B3B73]">Alasan (opsional)</label>
              <input
                type="text"
                value={unclaimedReason}
                onChange={(e) => setUnclaimedReason(e.target.value)}
                placeholder="Contoh: Tidak menulis kode Ikigai di paket"
                className="w-full h-11 rounded-xl border border-[#EBCAD6] px-3.5 text-[14px] text-[#1B3B73]"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <button type="submit" className="flex-1 h-11 rounded-xl font-bold text-[13.5px] btn-pink-primary">
                Pindahkan ke Unclaimed
              </button>
              <button
                type="button"
                onClick={() => setUnclaimedTarget(null)}
                className="h-11 px-4 rounded-xl border border-[#EBCAD6] text-[13.5px] font-semibold text-[#64748B]"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Photo Preview Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative max-w-lg w-full bg-white rounded-3xl p-3 space-y-2 animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/95 text-[#1B3B73] shadow flex items-center justify-center"
              aria-label="Tutup foto"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewPhoto.src}
              alt={previewPhoto.alt}
              className="w-full max-h-[75vh] object-contain rounded-2xl bg-[#FAF7F8]"
            />
            <p className="text-[12.5px] text-center text-[#64748B] truncate px-2">{previewPhoto.alt}</p>
          </div>
        </div>
      )}
    </div>
  );
}
