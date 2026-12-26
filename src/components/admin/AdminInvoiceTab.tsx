import { useMemo, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { formatRupiah } from '../../data/seed';
import { exportInvoicesCsv } from '../../utils/csv';
import { BatchSetting, InvoiceRecord, InvoiceStatus, ShipmentItem } from '../../types/ikigai';
import { PinkSparkle } from '../Icons';

interface AdminInvoiceTabProps {
  selectedBatch: number;
  onChangeBatch: (batch: number) => void;
  availableBatches: number[];
  items: ShipmentItem[];
  invoices: InvoiceRecord[];
  settings: BatchSetting;
  preselectedCustomer?: string;
  onCreateInvoice: (payload: {
    batch: number;
    customerId: string | null;
    customerName: string;
    weightKg: number;
    feeHcBox: number;
    feeWh: number;
    dp: number;
    baseItemFee: number;
    itemIds: string[];
  }) => InvoiceRecord;
  onUpdateInvoiceStatus: (invoiceId: string, status: InvoiceStatus) => void;
  onRefresh: () => void;
}

type StatusFilter = 'all' | 'BELUM LUNAS' | 'LUNAS' | 'BATAL';

export function AdminInvoiceTab({
  selectedBatch,
  onChangeBatch,
  availableBatches,
  items,
  invoices,
  settings,
  preselectedCustomer = '',
  onCreateInvoice,
  onUpdateInvoiceStatus,
  onRefresh,
}: AdminInvoiceTabProps) {
  const [customerChoice, setCustomerChoice] = useState(preselectedCustomer);
  const [weightKg, setWeightKg] = useState('');
  const [feeHcBox, setFeeHcBox] = useState('0');
  const [feeWh, setFeeWh] = useState('0');
  const [dp, setDp] = useState('0');
  const [showPreview, setShowPreview] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [activeInvoice, setActiveInvoice] = useState<InvoiceRecord | null>(null);
  const [copiedBilling, setCopiedBilling] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const batchCustomers = useMemo(() => {
    const batchItems = items.filter((i) => !i.isUnclaimed && i.batch === selectedBatch);
    const names = Array.from(new Set(batchItems.map((i) => i.customerName)));
    return names.sort((a, b) => a.localeCompare(b));
  }, [items, selectedBatch]);

  const previewItems = useMemo(
    () =>
      customerChoice
        ? items.filter(
            (i) => !i.isUnclaimed && i.batch === selectedBatch && i.customerName === customerChoice
          )
        : [],
    [items, selectedBatch, customerChoice]
  );

  const computedWeightFee = Math.round((parseFloat(weightKg) || 0) * 150000);
  const computedTotal = Math.max(
    0,
    computedWeightFee + (Number(feeHcBox) || 0) + (Number(feeWh) || 0) - (Number(dp) || 0)
  );

  const batchSummary = useMemo(() => {
    const map = new Map<number, { count: number; total: number; lunas: number; belum: number }>();
    for (const inv of invoices) {
      if (inv.status === 'BATAL') continue;
      const cur = map.get(inv.batch) || { count: 0, total: 0, lunas: 0, belum: 0 };
      cur.count += 1;
      cur.total += inv.total;
      if (inv.status === 'LUNAS') cur.lunas += inv.total;
      else cur.belum += inv.total;
      map.set(inv.batch, cur);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([batch, data]) => ({ batch, ...data }));
  }, [invoices]);

  const counts = useMemo(
    () => ({
      all: invoices.length,
      belum: invoices.filter((i) => i.status === 'BELUM LUNAS').length,
      lunas: invoices.filter((i) => i.status === 'LUNAS').length,
      batal: invoices.filter((i) => i.status === 'BATAL').length,
    }),
    [invoices]
  );

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.id.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        `batch ${inv.batch}`.includes(q) ||
        String(inv.batch) === q
      );
    });
  }, [invoices, statusFilter, search]);

  const handleCreateInvoice = () => {
    if (!customerChoice) return;
    const matchedCustomerId = previewItems[0]?.customerId || null;
    const created = onCreateInvoice({
      batch: selectedBatch,
      customerId: matchedCustomerId,
      customerName: customerChoice,
      weightKg: parseFloat(weightKg) || 0,
      feeHcBox: Number(feeHcBox) || 0,
      feeWh: Number(feeWh) || 0,
      dp: Number(dp) || 0,
      baseItemFee: computedWeightFee,
      itemIds: previewItems.map((i) => i.id),
    });
    setFeedback(`Invoice ${created.id} untuk ${created.customerName} berhasil dibuat.`);
    setShowPreview(false);
    setWeightKg('');
    setFeeHcBox('0');
    setFeeWh('0');
    setDp('0');
    setCustomerChoice('');
  };

  const handleCopyBillingText = async (inv: InvoiceRecord) => {
    const text = [
      `INVOICE ${settings.brandName} — ${inv.id}`,
      `Batch: Batch ${inv.batch}`,
      `Customer: ${inv.customerName}`,
      `Total Tagihan: ${formatRupiah(inv.total)}`,
      `Status: ${inv.status}`,
      '',
      `Transfer ke:`,
      `${settings.bankName} — ${settings.accountNumber}`,
      `a/n ${settings.accountHolder}`,
      '',
      `Harap konfirmasi setelah transfer. Terima kasih!`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBilling(true);
      setTimeout(() => setCopiedBilling(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Buat Invoice Card */}
      <section className="card-admin p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <PinkSparkle className="w-4 h-4" />
          <h2 className="font-display text-[19px] font-bold text-[#1B3B73]">Buat Invoice</h2>
        </div>

        {feedback && (
          <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] px-4 py-2.5 text-[13px] text-[#156B3D] flex items-center justify-between">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback(null)} aria-label="Tutup">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="space-y-3">
          <select
            value={String(selectedBatch)}
            onChange={(e) => {
              onChangeBatch(Number(e.target.value));
              setCustomerChoice('');
              setShowPreview(false);
            }}
            aria-label="Pilih batch invoice"
            className="w-full h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] font-medium text-[#1B3B73]"
          >
            {availableBatches.map((b) => (
              <option key={b} value={String(b)}>
                Batch {b}
              </option>
            ))}
          </select>

          <select
            value={customerChoice}
            onChange={(e) => {
              setCustomerChoice(e.target.value);
              setShowPreview(false);
            }}
            aria-label="Pilih customer"
            className="w-full h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] font-medium text-[#1B3B73]"
          >
            <option value="">Pilih customer</option>
            {batchCustomers.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[#1B3B73]">Berat (kg)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="0.0"
              className="w-full h-11 rounded-2xl border border-[#EBCAD6] px-4 text-[14px] text-[#1B3B73] tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[#1B3B73]">Fee HC Box</label>
            <input
              type="number"
              min="0"
              value={feeHcBox}
              onChange={(e) => setFeeHcBox(e.target.value)}
              className="w-full h-11 rounded-2xl border border-[#EBCAD6] px-4 text-[14px] text-[#1B3B73] tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[#1B3B73]">Fee WH</label>
            <input
              type="number"
              min="0"
              value={feeWh}
              onChange={(e) => setFeeWh(e.target.value)}
              className="w-full h-11 rounded-2xl border border-[#EBCAD6] px-4 text-[14px] text-[#1B3B73] tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[13px] font-semibold text-[#1B3B73]">DP</label>
            <input
              type="number"
              min="0"
              value={dp}
              onChange={(e) => setDp(e.target.value)}
              className="w-full h-11 rounded-2xl border border-[#EBCAD6] px-4 text-[14px] text-[#1B3B73] tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={!customerChoice}
            onClick={() => setShowPreview(true)}
            className="h-11 px-5 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] disabled:opacity-50"
          >
            Tampilkan barang
          </button>
        </div>

        {showPreview && customerChoice && (
          <div className="rounded-2xl bg-[#FFF6F9] border border-[#F3D5E2] p-4 space-y-3 animate-modal-in">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[13.5px] font-bold text-[#1B3B73]">
                Ringkasan Barang — {customerChoice} ({previewItems.length} item)
              </div>
              <div className="text-[15px] font-bold text-[#E80F7D] tabular-nums">
                Estimasi Total: {formatRupiah(computedTotal)}
              </div>
            </div>
            <ul className="space-y-1 text-[13px] text-[#475569] list-disc pl-5">
              {previewItems.map((it) => (
                <li key={it.id}>
                  {it.itemName} (Qty {it.qty} · {it.service})
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={handleCreateInvoice}
              className="h-10 px-5 rounded-xl text-[13px] font-bold btn-pink-primary"
            >
              Terbitkan Invoice
            </button>
          </div>
        )}
      </section>

      {/* Daftar Invoice Card */}
      <section className="card-admin p-5 sm:p-7 space-y-5">
        <div className="flex items-center gap-2">
          <PinkSparkle className="w-4 h-4" />
          <h2 className="font-display text-[19px] font-bold text-[#1B3B73]">Daftar invoice</h2>
        </div>

        {/* Batch Summary Table */}
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[580px] border-collapse text-left">
            <thead>
              <tr className="bg-[#FCEAF0] text-[#1B3B73] text-[13px] font-bold">
                <th className="py-3 px-4 rounded-l-xl">Batch</th>
                <th className="py-3 px-4">Invoice</th>
                <th className="py-3 px-4">Total tagihan</th>
                <th className="py-3 px-4">Sudah lunas</th>
                <th className="py-3 px-4 rounded-r-xl">Belum lunas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4E6EC] text-[14px]">
              {batchSummary.map((row) => (
                <tr key={row.batch}>
                  <td className="py-3.5 px-4 font-bold text-[#1B3B73]">Batch {row.batch}</td>
                  <td className="py-3.5 px-4 tabular-nums text-[#334155]">{row.count}</td>
                  <td className="py-3.5 px-4 tabular-nums font-medium text-[#1B3B73]">
                    {formatRupiah(row.total)}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-block px-3 py-1 rounded-full bg-[#DCFCE7] text-[#156B3D] text-[12.5px] font-bold tabular-nums">
                      {formatRupiah(row.lunas)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-block px-3 py-1 rounded-full bg-[#FEE4E2] text-[#B42318] text-[12.5px] font-bold tabular-nums">
                      {formatRupiah(row.belum)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Search & Filter */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRefresh}
              className="h-10 px-5 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D]"
            >
              Muat ulang
            </button>
            <button
              type="button"
              onClick={() => exportInvoicesCsv(filteredInvoices)}
              className="h-10 px-4 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-[#E80F7D]" />
              Export CSV
            </button>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama / batch, contoh: elvira 23"
            className="w-full h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] text-[#1B3B73] placeholder:text-[#94A3B8]"
          />

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `Semua (${counts.all})` },
                { id: 'BELUM LUNAS', label: `Belum lunas (${counts.belum})` },
                { id: 'LUNAS', label: `Lunas (${counts.lunas})` },
                { id: 'BATAL', label: `Batal (${counts.batal})` },
              ] as { id: StatusFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`h-9 px-4 rounded-full text-[13px] font-bold whitespace-nowrap transition-colors tabular-nums ${
                  statusFilter === tab.id
                    ? 'bg-[#E80F7D] text-white shadow-[0_3px_10px_rgba(232,15,125,0.22)]'
                    : 'bg-white border border-[#EBCAD6] text-[#1B3B73] hover:border-[#E80F7D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Invoice Rows Table */}
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[650px] border-collapse text-left">
            <thead>
              <tr className="bg-[#FCEAF0] text-[#1B3B73] text-[13px] font-bold">
                <th className="py-3 px-4 rounded-l-xl">Nomor</th>
                <th className="py-3 px-4">Batch</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">PIC</th>
                <th className="py-3 px-4 rounded-r-xl">Pembayaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4E6EC] text-[14px]">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#64748B]">
                    Tidak ada invoice yang cocok.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => setActiveInvoice(inv)}
                    className="cursor-pointer hover:bg-[#FFF9FB] transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-[13px] font-medium text-[#1B3B73]">
                      {inv.id}
                    </td>
                    <td className="py-3.5 px-4 text-[#334155]">Batch {inv.batch}</td>
                    <td className="py-3.5 px-4 font-medium text-[#1B3B73]">{inv.customerName}</td>
                    <td className="py-3.5 px-4 font-medium tabular-nums text-[#1B3B73]">
                      {formatRupiah(inv.total)}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569]">{inv.pic}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[11.5px] font-bold whitespace-nowrap ${
                          inv.status === 'LUNAS'
                            ? 'bg-[#DCFCE7] text-[#156B3D]'
                            : inv.status === 'BATAL'
                            ? 'bg-[#F1F5F9] text-[#64748B]'
                            : 'bg-[#FEE4E2] text-[#B42318]'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Invoice Detail Modal */}
      {activeInvoice && (
        <div
          className="fixed inset-0 z-50 bg-[#1B3B73]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setActiveInvoice(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md card-admin p-6 space-y-4 animate-modal-in"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-mono text-[18px] font-bold text-[#1B3B73]">{activeInvoice.id}</h3>
                <p className="text-[13px] text-[#64748B]">
                  Batch {activeInvoice.batch} · {activeInvoice.customerName} · {activeInvoice.createdAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="p-1.5 rounded-full text-[#64748B] hover:bg-[#FCEAF0]"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#FFF6F9] p-4 space-y-2 text-[13.5px]">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Berat</span>
                <span className="font-semibold text-[#1B3B73] tabular-nums">{activeInvoice.weightKg} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Fee HC Box</span>
                <span className="font-semibold text-[#1B3B73] tabular-nums">{formatRupiah(activeInvoice.feeHcBox)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Fee WH</span>
                <span className="font-semibold text-[#1B3B73] tabular-nums">{formatRupiah(activeInvoice.feeWh)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">DP</span>
                <span className="font-semibold text-[#1B3B73] tabular-nums">-{formatRupiah(activeInvoice.dp)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#F0D5DF] text-[15px] font-bold">
                <span className="text-[#1B3B73]">Total Tagihan</span>
                <span className="text-[#E80F7D] tabular-nums">{formatRupiah(activeInvoice.total)}</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-[12.5px] text-[#475569]">
              Transfer ke <strong>{settings.bankName}</strong>{' '}
              <span className="font-mono font-semibold">{settings.accountNumber}</span> a/n{' '}
              <strong>{settings.accountHolder}</strong>
            </div>

            <div className="space-y-2">
              <div className="text-[12px] font-semibold text-[#64748B]">Ubah Status Pembayaran</div>
              <div className="grid grid-cols-3 gap-2">
                {(['BELUM LUNAS', 'LUNAS', 'BATAL'] as InvoiceStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      onUpdateInvoiceStatus(activeInvoice.id, st);
                      setActiveInvoice({ ...activeInvoice, status: st });
                    }}
                    className={`h-9 rounded-xl text-[11.5px] font-bold border transition-colors ${
                      activeInvoice.status === st
                        ? st === 'LUNAS'
                          ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#156B3D]'
                          : st === 'BATAL'
                          ? 'bg-[#E2E8F0] border-[#CBD5E1] text-[#334155]'
                          : 'bg-[#FEE4E2] border-[#FCA5A5] text-[#B42318]'
                        : 'bg-white border-[#EBCAD6] text-[#64748B] hover:border-[#E80F7D]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleCopyBillingText(activeInvoice)}
              className="w-full h-11 rounded-xl border border-[#EBCAD6] text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] inline-flex items-center justify-center gap-2"
            >
              {copiedBilling ? <Check className="w-4 h-4 text-[#156B3D]" /> : <Copy className="w-4 h-4" />}
              {copiedBilling ? 'Format Tagihan Tersalin!' : 'Salin Format Tagihan'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
