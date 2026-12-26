import { useRef, useState } from 'react';
import { Check, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import {
  CsvDatasetType,
  downloadCsvTemplate,
  exportAllDataCsv,
  mapRowsToCustomers,
  mapRowsToInvoices,
  mapRowsToTrackingItems,
  parseCsvText,
} from '../../utils/csv';
import { CustomerRecord, InvoiceRecord, ShipmentItem } from '../../types/ikigai';
import { PinkSparkle } from '../Icons';

interface AdminCsvPanelProps {
  activeBatch: number;
  items: ShipmentItem[];
  invoices: InvoiceRecord[];
  customers: CustomerRecord[];
  onImportTracking: (items: ShipmentItem[], mode: 'merge' | 'replace') => void;
  onImportInvoices: (invoices: InvoiceRecord[], mode: 'merge' | 'replace') => void;
  onImportCustomers: (customers: CustomerRecord[], mode: 'merge' | 'replace') => void;
  onNotify: (msg: string) => void;
}

const DATASET_LABELS: Record<CsvDatasetType, string> = {
  all: 'Semua Data (Gabungan)',
  tracking: 'Tracking & Barang',
  invoices: 'Invoice',
  customers: 'Customer Terdaftar',
};

export function AdminCsvPanel({
  activeBatch,
  items,
  invoices,
  customers,
  onImportTracking,
  onImportInvoices,
  onImportCustomers,
  onNotify,
}: AdminCsvPanelProps) {
  const [importType, setImportType] = useState<CsvDatasetType>('all');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [pendingFileName, setPendingFileName] = useState<string | null>(null);
  const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<Record<string, string>[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const clearPending = () => {
    setPendingFileName(null);
    setParsedHeaders([]);
    setParsedRows([]);
    setError(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setError('Harap pilih file berformat .csv.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setError('Gagal membaca file CSV.');
    reader.onload = () => {
      const text = String(reader.result || '');
      const { headers, rows } = parseCsvText(text);
      if (headers.length === 0 || rows.length === 0) {
        setError('File CSV kosong atau tidak memiliki baris data.');
        return;
      }
      setPendingFileName(file.name);
      setParsedHeaders(headers);
      setParsedRows(rows);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleConfirmImport = () => {
    if (parsedRows.length === 0) return;
    setError(null);

    if (importType === 'all') {
      const trackingRows = parsedRows.filter((r) => {
        const ds = (r.dataset || '').trim().toLowerCase();
        return ds === 'tracking' || ds === 'unclaimed';
      });
      const invoiceRows = parsedRows.filter(
        (r) => (r.dataset || '').trim().toLowerCase() === 'invoice'
      );
      const customerRows = parsedRows.filter(
        (r) => (r.dataset || '').trim().toLowerCase() === 'customer'
      );

      if (trackingRows.length === 0 && invoiceRows.length === 0 && customerRows.length === 0) {
        setError('Pastikan file CSV gabungan memiliki kolom "dataset" (tracking, unclaimed, invoice, atau customer).');
        return;
      }

      const parts: string[] = [];
      if (trackingRows.length > 0) {
        const mappedT = mapRowsToTrackingItems(trackingRows, activeBatch);
        onImportTracking(mappedT, importMode);
        parts.push(`${mappedT.length} barang`);
      }
      if (invoiceRows.length > 0) {
        const mappedI = mapRowsToInvoices(invoiceRows, activeBatch);
        onImportInvoices(mappedI, importMode);
        parts.push(`${mappedI.length} invoice`);
      }
      if (customerRows.length > 0) {
        const mappedC = mapRowsToCustomers(customerRows);
        onImportCustomers(mappedC, importMode);
        parts.push(`${mappedC.length} customer`);
      }
      const msg = `Import gabungan berhasil: ${parts.join(', ')} (${importMode === 'merge' ? 'gabung/perbarui' : 'ganti semua'}).`;
      setSuccessMsg(msg);
      onNotify(msg);
    } else if (importType === 'tracking') {
      const mapped = mapRowsToTrackingItems(parsedRows, activeBatch);
      if (mapped.length === 0) {
        setError('Tidak ditemukan baris valid. Pastikan terdapat kolom "item_name" atau "nama_barang".');
        return;
      }
      onImportTracking(mapped, importMode);
      const msg = `${mapped.length} baris Tracking berhasil diimpor (${importMode === 'merge' ? 'gabung/perbarui' : 'ganti semua'}).`;
      setSuccessMsg(msg);
      onNotify(msg);
    } else if (importType === 'invoices') {
      const mapped = mapRowsToInvoices(parsedRows, activeBatch);
      if (mapped.length === 0) {
        setError('Tidak ditemukan baris valid. Pastikan terdapat kolom "customer_name" atau "customer".');
        return;
      }
      onImportInvoices(mapped, importMode);
      const msg = `${mapped.length} baris Invoice berhasil diimpor (${importMode === 'merge' ? 'gabung/perbarui' : 'ganti semua'}).`;
      setSuccessMsg(msg);
      onNotify(msg);
    } else {
      const mapped = mapRowsToCustomers(parsedRows);
      if (mapped.length === 0) {
        setError('Tidak ditemukan baris valid. Pastikan terdapat kolom "id", "name", atau "username".');
        return;
      }
      onImportCustomers(mapped, importMode);
      const msg = `${mapped.length} baris Customer berhasil diimpor (${importMode === 'merge' ? 'gabung/perbarui' : 'ganti semua'}).`;
      setSuccessMsg(msg);
      onNotify(msg);
    }

    clearPending();
  };

  const trackingCount = items.filter((i) => !i.isUnclaimed).length;
  const unclaimedCount = items.filter((i) => i.isUnclaimed).length;
  const totalExportRows = items.length + invoices.length + customers.length;

  return (
    <section className="card-admin p-5 sm:p-7 space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <PinkSparkle className="w-4 h-4" />
          <h2 className="font-display text-[19px] font-bold tracking-tight text-[#1B3B73] uppercase">
            EXPORT &amp; IMPORT DATA CSV
          </h2>
        </div>
        <p className="text-[13px] text-[#64748B] mt-1.5">
          Unduh cadangan data dalam format CSV (kompatibel dengan Excel &amp; Google Sheets), atau impor file CSV untuk
          menambahkan dan memperbarui data secara massal.
        </p>
      </div>

      {/* Single Unified Export */}
      <div className="space-y-3">
        <h3 className="text-[13px] font-extrabold uppercase tracking-wide text-[#1B3B73]">
          EXPORT DATA
        </h3>
        <button
          type="button"
          onClick={() => {
            exportAllDataCsv({ items, invoices, customers });
            onNotify(`Export 1 file CSV berhasil (${totalExportRows} total baris data).`);
          }}
          className="w-full text-left rounded-2xl border border-[#F0D5DF] bg-[#FFF8FA] hover:border-[#E80F7D] hover:bg-[#FFF0F6] px-5 py-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <div className="text-[14.5px] font-bold text-[#1B3B73]">
              Download Semua Data CSV (1 File)
            </div>
            <div className="text-[12.5px] text-[#64748B] tabular-nums">
              {trackingCount} tracking · {unclaimedCount} unclaimed · {invoices.length} invoice ·{' '}
              {customers.length} customer ({totalExportRows} baris)
            </div>
          </div>
          <span className="h-10 px-5 rounded-xl text-[13px] font-bold btn-pink-primary inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0">
            <Download className="w-4 h-4" />
            Export CSV
          </span>
        </button>
      </div>

      {/* Import Section */}
      <div className="pt-4 border-t border-[#F4E6EC] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[13px] font-extrabold uppercase tracking-wide text-[#1B3B73]">
            IMPORT DATA CSV
          </h3>
          <button
            type="button"
            onClick={() => downloadCsvTemplate(importType)}
            className="text-[12.5px] font-semibold text-[#E80F7D] hover:underline inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Unduh Template {DATASET_LABELS[importType]}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <label className="text-[12px] font-bold uppercase tracking-wide text-[#1B3B73]">
              Jenis Data
            </label>
            <select
              value={importType}
              onChange={(e) => {
                setImportType(e.target.value as CsvDatasetType);
                clearPending();
              }}
              aria-label="Jenis data import CSV"
              className="w-full h-11 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] font-medium text-[#1B3B73]"
            >
              <option value="all">Semua Data (File Gabungan)</option>
              <option value="tracking">Tracking &amp; Barang</option>
              <option value="invoices">Invoice</option>
              <option value="customers">Customer Terdaftar</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-bold uppercase tracking-wide text-[#1B3B73]">
              Mode Import
            </label>
            <select
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
              aria-label="Mode import CSV"
              className="w-full h-11 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14px] font-medium text-[#1B3B73]"
            >
              <option value="merge">Gabung / Perbarui data yang ada (Aman)</option>
              <option value="replace">Ganti seluruh data kategori ini</option>
            </select>
          </div>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Pilih file CSV"
        />

        {!pendingFileName ? (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full rounded-2xl border-[1.5px] border-dashed border-[#EBCAD6] bg-[#FFF9FB] hover:border-[#E80F7D] hover:bg-[#FFF3F8] px-5 py-6 text-center transition-colors flex flex-col items-center justify-center gap-1.5"
          >
            <Upload className="w-6 h-6 text-[#E80F7D]" />
            <span className="text-[14px] font-bold text-[#1B3B73]">
              Pilih File CSV untuk {DATASET_LABELS[importType]}
            </span>
            <span className="text-[12px] text-[#64748B]">
              Format UTF-8 (.csv) · Anda dapat meninjau pratinjau data sebelum diterapkan
            </span>
          </button>
        ) : (
          <div className="rounded-2xl border border-[#F0D5DF] bg-[#FFF8FA] p-4 space-y-3 animate-modal-in">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[14px] font-bold text-[#1B3B73]">{pendingFileName}</div>
                <div className="text-[12.5px] text-[#64748B] tabular-nums">
                  {parsedRows.length} baris ditemukan · {parsedHeaders.length} kolom
                </div>
              </div>
              <button
                type="button"
                onClick={clearPending}
                className="p-1.5 rounded-full text-[#64748B] hover:bg-white hover:text-[#1B3B73]"
                aria-label="Batalkan file"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#F0DFE6] bg-white">
              <table className="w-full text-left text-[12px] border-collapse">
                <thead>
                  <tr className="bg-[#FCEAF0] text-[#1B3B73] font-bold">
                    {parsedHeaders.slice(0, 6).map((h) => (
                      <th key={h} className="py-2 px-3 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4E6EC] text-[#334155]">
                  {parsedRows.slice(0, 5).map((r, idx) => (
                    <tr key={idx}>
                      {parsedHeaders.slice(0, 6).map((h) => (
                        <td key={h} className="py-2 px-3 whitespace-nowrap max-w-[180px] truncate">
                          {r[h] || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parsedRows.length > 5 && (
              <p className="text-[11.5px] text-[#64748B] tabular-nums">
                Menampilkan 5 baris pertama dari {parsedRows.length} baris.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleConfirmImport}
                className="h-10 px-5 rounded-xl text-[13px] font-bold btn-pink-primary"
              >
                Terapkan Import ({parsedRows.length} baris)
              </button>
              <button
                type="button"
                onClick={clearPending}
                className="h-10 px-4 rounded-xl border border-[#EBCAD6] bg-white text-[13px] font-semibold text-[#64748B] hover:text-[#1B3B73]"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-[#FEE4E2] border border-[#FECDCA] px-4 py-2.5 text-[13px] text-[#B42318]">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] px-4 py-2.5 text-[13px] text-[#156B3D] inline-flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>
    </section>
  );
}
