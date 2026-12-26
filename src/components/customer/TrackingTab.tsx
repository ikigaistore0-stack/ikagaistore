import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Clock, PackageCheck, Search, Truck, X } from 'lucide-react';
import { formatRupiah } from '../../data/seed';
import { CustomerTab, InvoiceRecord, ServiceType, ShipmentItem } from '../../types/ikigai';
import { ItemThumb, PinkSparkle } from '../Icons';

interface TrackingTabProps {
  items: ShipmentItem[];
  invoices: InvoiceRecord[];
  onNavigateTab: (tab: CustomerTab) => void;
}

const ITEMS_PER_PAGE = 5;

export function TrackingTab({ items, invoices, onNavigateTab }: TrackingTabProps) {
  const [query, setQuery] = useState('');
  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [serviceFilter, setServiceFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; alt: string } | null>(null);

  const availableBatches = useMemo(
    () => Array.from(new Set(items.filter((i) => !i.isUnclaimed).map((i) => i.batch))).sort((a, b) => b - a),
    [items]
  );

  const availableServices: ServiceType[] = ['HC BKK-JKT', 'F2F', 'Sharing Bagasi', 'WH Thai'];

  const trimmedQuery = query.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    if (!trimmedQuery) return [];
    return items.filter((item) => {
      if (item.isUnclaimed) return false;
      const matchId =
        (item.customerId && item.customerId.toLowerCase().includes(trimmedQuery)) ||
        item.customerName.toLowerCase().includes(trimmedQuery) ||
        item.resi.toLowerCase().includes(trimmedQuery);
      if (!matchId) return false;
      if (batchFilter !== 'all' && String(item.batch) !== batchFilter) return false;
      if (serviceFilter !== 'all' && item.service !== serviceFilter) return false;
      if (statusFilter === 'wh_thai' && item.arrivedIndo) return false;
      if (statusFilter === 'arrived_indo' && !item.arrivedIndo) return false;
      if (statusFilter === 'packing' && !item.packingChecked) return false;
      if (statusFilter === 'siap_shipping' && !item.siapShipping) return false;
      return true;
    });
  }, [items, trimmedQuery, batchFilter, serviceFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
  const pageItems = filteredItems.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  const showingLabel =
    filteredItems.length === 0
      ? 'Menampilkan 0–0'
      : `Menampilkan ${startIdx + 1}–${Math.min(startIdx + ITEMS_PER_PAGE, filteredItems.length)}`;

  const sampleIds = ['CACA3171', 'TADA2001', 'TEST001'];

  const findInvoiceForItem = (item: ShipmentItem) =>
    invoices.find(
      (inv) =>
        inv.batch === item.batch &&
        inv.status !== 'BATAL' &&
        ((item.customerId && inv.customerId === item.customerId) || inv.itemIds.includes(item.id))
    );

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-display text-[36px] sm:text-[42px] font-bold tracking-tight text-[#1B3B73] leading-tight flex items-start gap-1.5">
          <span>Track Your Order</span>
          <PinkSparkle className="w-5 h-5 mt-1" />
        </h1>
        <p className="text-[15px] text-[#64748B] mt-2">
          Pantau pesanan dan informasi pengiriman jastip IKIGAI dalam satu halaman.
        </p>
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.55fr_1fr_1fr_1fr] gap-3">
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Masukkan Customer ID kamu, contoh: CACA3171"
            aria-label="Masukkan Customer ID kamu"
            className="w-full h-12 rounded-2xl bg-white border border-[#EBCAD6] px-4 text-[14px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D] transition-colors"
          />
        </div>

        <select
          value={batchFilter}
          onChange={(e) => {
            setBatchFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter Batch"
          className="h-12 rounded-2xl bg-white border border-[#EBCAD6] px-4 text-[14px] font-medium text-[#1B3B73] focus:border-[#E80F7D]"
        >
          <option value="all">Semua Batch</option>
          {availableBatches.map((b) => (
            <option key={b} value={String(b)}>
              Batch {b}
            </option>
          ))}
        </select>

        <select
          value={serviceFilter}
          onChange={(e) => {
            setServiceFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter Service"
          className="h-12 rounded-2xl bg-white border border-[#EBCAD6] px-4 text-[14px] font-medium text-[#1B3B73] focus:border-[#E80F7D]"
        >
          <option value="all">Semua Service</option>
          {availableServices.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter Status"
          className="h-12 rounded-2xl bg-white border border-[#EBCAD6] px-4 text-[14px] font-medium text-[#1B3B73] focus:border-[#E80F7D]"
        >
          <option value="all">Semua Status</option>
          <option value="wh_thai">WH Thai / Transit</option>
          <option value="arrived_indo">Arrived Indo</option>
          <option value="packing">Sudah Packing</option>
          <option value="siap_shipping">Siap Shipping</option>
        </select>
      </div>

      {/* Meta Count */}
      <div className="flex items-center justify-between text-[13px] text-[#64748B] px-1">
        <span className="tabular-nums">{filteredItems.length} pesanan ditemukan</span>
        <span className="tabular-nums">{showingLabel}</span>
      </div>

      {/* Empty or Results */}
      {!trimmedQuery ? (
        <div className="rounded-3xl border-[1.5px] border-dashed border-[#EBCAD6] bg-white/80 px-6 py-12 text-center space-y-4">
          <p className="text-[15px] text-[#5B6777]">
            Masukkan Customer ID kamu untuk melihat pesananmu. Belum punya? Buka tab{' '}
            <button
              type="button"
              onClick={() => onNavigateTab('daftar')}
              className="font-bold text-[#1B3B73] underline underline-offset-4 hover:text-[#E80F7D] transition-colors"
            >
              DAFTAR ID
            </button>
            .
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[12px] text-[#7A8596]">
            <span>Coba contoh ID:</span>
            {sampleIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setQuery(id)}
                className="font-mono font-medium px-2.5 py-1 rounded-lg bg-[#FCEAF0] text-[#1B3B73] hover:bg-[#E80F7D] hover:text-white transition-colors"
              >
                {id}
              </button>
            ))}
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-3xl border-[1.5px] border-dashed border-[#EBCAD6] bg-white/80 px-6 py-12 text-center space-y-2">
          <Search className="w-6 h-6 mx-auto text-[#C08DA2]" />
          <p className="text-[15px] font-semibold text-[#1B3B73]">
            Pesanan untuk &ldquo;{query}&rdquo; tidak ditemukan
          </p>
          <p className="text-[13px] text-[#64748B]">
            Periksa kembali penulisan Customer ID atau ubah filter batch/service di atas.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pageItems.map((item) => {
            const invoice = findInvoiceForItem(item);
            const steps = [
              { label: 'WH Thai', done: item.arrivedWhThai, icon: Clock },
              { label: 'Arrived Indo', done: item.arrivedIndo, icon: CheckCircle2 },
              { label: 'Packing', done: item.packingChecked, icon: PackageCheck },
              { label: 'Siap Shipping', done: item.siapShipping, icon: Truck },
            ];
            return (
              <article key={item.id} className="card-ikigai p-5 sm:p-6 relative">
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
                  <ItemThumb src={item.photoUrl} alt={item.itemName} className="w-24 h-24 sm:w-28 sm:h-28" />

                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-display text-[17px] font-bold text-[#1B3B73] highlighter-lime">
                          {item.service}
                        </span>
                        <h3 className="text-[17px] font-bold text-[#1B3B73] mt-1">{item.itemName}</h3>
                        <p className="text-[12.5px] text-[#64748B] mt-0.5 font-mono tabular-nums">
                          {item.customerId || '—'} · {item.customerName} · Resi: {item.resi}
                        </p>
                      </div>
                      <span className="px-3.5 py-1 rounded-full bg-[#1B3B73] text-white text-[12px] font-bold whitespace-nowrap shrink-0">
                        Batch {item.batch}
                      </span>
                    </div>

                    {/* Step Progression */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      {steps.map((st) => (
                        <div
                          key={st.label}
                          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold border ${
                            st.done
                              ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#156B3D]'
                              : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]'
                          }`}
                        >
                          {st.done ? <Check className="w-3.5 h-3.5 shrink-0" /> : <st.icon className="w-3.5 h-3.5 shrink-0" />}
                          <span className="truncate">{st.label}</span>
                        </div>
                      ))}
                    </div>

                    {/* Bottom Meta */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F3E6EC] text-[12.5px] text-[#64748B]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>Qty: {item.qty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Tgl kirim: {item.shipDate || item.date}</span>
                        {item.notes && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#475569]">Note: {item.notes}</span>
                          </>
                        )}
                      </div>
                      {invoice && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap tabular-nums ${
                            invoice.status === 'LUNAS'
                              ? 'bg-[#DCFCE7] text-[#156B3D]'
                              : invoice.status === 'BATAL'
                              ? 'bg-[#F1F5F9] text-[#64748B]'
                              : 'bg-[#FEE4E2] text-[#B42318]'
                          }`}
                        >
                          {invoice.id} · {invoice.status} ({formatRupiah(invoice.total)})
                        </span>
                      )}
                    </div>

                    {item.proofPhotos && item.proofPhotos.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-[11.5px] font-semibold text-[#94A3B8]">Foto &amp; Bukti:</span>
                        {item.proofPhotos.map((ph) => (
                          <button
                            key={ph.id}
                            type="button"
                            onClick={() => setZoomPhoto({ src: ph.dataUrl, alt: ph.name })}
                            className="w-11 h-11 rounded-lg overflow-hidden border border-[#EBCAD6] hover:border-[#E80F7D] transition-colors shrink-0"
                            title={ph.name}
                          >
                            <img src={ph.dataUrl} alt={ph.name} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {zoomPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setZoomPhoto(null)}
        >
          <div
            className="relative max-w-lg w-full bg-white rounded-3xl p-3 space-y-2 animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomPhoto(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/95 text-[#1B3B73] shadow flex items-center justify-center"
              aria-label="Tutup foto"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={zoomPhoto.src}
              alt={zoomPhoto.alt}
              className="w-full max-h-[75vh] object-contain rounded-2xl bg-[#FAF7F8]"
            />
            <p className="text-[12.5px] text-center text-[#64748B] truncate px-2">{zoomPhoto.alt}</p>
          </div>
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-center gap-4 pt-3">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="h-10 px-5 rounded-full bg-white border border-[#EBCAD6] text-[13.5px] font-semibold text-[#64748B] hover:border-[#E80F7D] hover:text-[#1B3B73] disabled:opacity-45 disabled:hover:border-[#EBCAD6] transition-colors whitespace-nowrap"
        >
          Sebelumnya
        </button>
        <span className="text-[13.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
          Halaman {safePage} dari {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          className="h-10 px-5 rounded-full bg-white border border-[#EBCAD6] text-[13.5px] font-semibold text-[#64748B] hover:border-[#E80F7D] hover:text-[#1B3B73] disabled:opacity-45 disabled:hover:border-[#EBCAD6] transition-colors whitespace-nowrap"
        >
          Berikutnya
        </button>
      </div>
    </section>
  );
}
