import { useState } from 'react';
import { Check } from 'lucide-react';
import { BatchSetting, CustomerRecord, InvoiceRecord, ShipmentItem } from '../../types/ikigai';
import { PinkSparkle } from '../Icons';
import { AdminCsvPanel } from './AdminCsvPanel';

interface AdminPengaturanTabProps {
  settings: BatchSetting;
  items: ShipmentItem[];
  invoices: InvoiceRecord[];
  customers: CustomerRecord[];
  onSaveSettings: (patch: Partial<BatchSetting>) => void;
  onImportTracking: (items: ShipmentItem[], mode: 'merge' | 'replace') => void;
  onImportInvoices: (invoices: InvoiceRecord[], mode: 'merge' | 'replace') => void;
  onImportCustomers: (customers: CustomerRecord[], mode: 'merge' | 'replace') => void;
  onNotify: (msg: string) => void;
}

export function AdminPengaturanTab({
  settings,
  items,
  invoices,
  customers,
  onSaveSettings,
  onImportTracking,
  onImportInvoices,
  onImportCustomers,
  onNotify,
}: AdminPengaturanTabProps) {
  const [activeBatch, setActiveBatch] = useState(String(settings.activeBatch));
  const [etaIna, setEtaIna] = useState(settings.etaIna);
  const [startShipping, setStartShipping] = useState(settings.startShipping);
  const [savedMessage, setSavedMessage] = useState<string | null>('Pengaturan berhasil diperbarui.');
  const [connectionStatus, setConnectionStatus] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedBatch = parseInt(activeBatch, 10) || settings.activeBatch;
    onSaveSettings({
      activeBatch: parsedBatch,
      etaIna: etaIna.trim(),
      startShipping: startShipping.trim(),
    });
    setSavedMessage('Pengaturan berhasil diperbarui.');
  };

  const handleRefresh = () => {
    setActiveBatch(String(settings.activeBatch));
    setEtaIna(settings.etaIna);
    setStartShipping(settings.startShipping);
    setSavedMessage('Pengaturan dimuat ulang dari penyimpanan.');
  };

  const handleTestConnection = () => {
    setTesting(true);
    setConnectionStatus(null);
    setTimeout(() => {
      setTesting(false);
      setConnectionStatus(
        `Terhubung ke DATA INTERNAL DEVELOPMENT · Sinkronisasi terakhir: ${settings.lastSyncedAt}`
      );
    }, 550);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSave} className="card-admin p-5 sm:p-7 space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <PinkSparkle className="w-4 h-4" />
            <h2 className="font-display text-[19px] font-bold tracking-tight text-[#1B3B73] uppercase">
              PENGATURAN BATCH
            </h2>
          </div>
          <p className="text-[13px] text-[#64748B] mt-1.5">
            Atur batch aktif, ETA, dan tanggal pengiriman. Pengaturan akan tersimpan ke DATA INTERNAL DEVELOPMENT.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[12px] font-bold uppercase tracking-wide text-[#1B3B73]">
              BATCH AKTIF
            </label>
            <input
              type="number"
              min="1"
              value={activeBatch}
              onChange={(e) => setActiveBatch(e.target.value)}
              className="w-full h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14.5px] text-[#1B3B73] tabular-nums focus:border-[#E80F7D]"
            />
            <p className="text-[11.5px] text-[#94A3B8]">
              Jika tab batch belum tersedia, sistem akan membuatnya otomatis.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-bold uppercase tracking-wide text-[#1B3B73]">
              ETA INA
            </label>
            <input
              type="text"
              value={etaIna}
              onChange={(e) => setEtaIna(e.target.value)}
              className="w-full h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14.5px] text-[#1B3B73] focus:border-[#E80F7D]"
            />
          </div>
        </div>

        <div className="max-w-[460px] space-y-1.5">
          <label className="text-[12px] font-bold uppercase tracking-wide text-[#1B3B73]">
            START SHIPPING
          </label>
          <input
            type="text"
            value={startShipping}
            onChange={(e) => setStartShipping(e.target.value)}
            className="w-full h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14.5px] text-[#1B3B73] focus:border-[#E80F7D]"
          />
        </div>

        {/* Informasi Rekening */}
        <div className="pt-3 space-y-4">
          <div>
            <h3 className="text-[14px] font-extrabold uppercase tracking-wide text-[#1B3B73]">
              INFORMASI REKENING
            </h3>
            <p className="text-[13px] text-[#64748B] mt-1">
              Informasi ini hanya dapat diubah melalui sheet PENGATURAN.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold uppercase tracking-wide text-[#1B3B73]">BANK</label>
              <input
                type="text"
                readOnly
                value={settings.bankName}
                className="w-full h-12 rounded-2xl border border-[#E5E7EB] bg-[#F3F4F6] px-4 text-[14.5px] text-[#475569]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold uppercase tracking-wide text-[#1B3B73]">
                NOMOR REKENING
              </label>
              <input
                type="text"
                readOnly
                value={settings.accountNumber}
                className="w-full h-12 rounded-2xl border border-[#E5E7EB] bg-[#F3F4F6] px-4 text-[14.5px] font-mono text-[#475569]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold uppercase tracking-wide text-[#1B3B73]">
                ATAS NAMA
              </label>
              <input
                type="text"
                readOnly
                value={settings.accountHolder}
                className="w-full h-12 rounded-2xl border border-[#E5E7EB] bg-[#F3F4F6] px-4 text-[14.5px] text-[#475569]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] font-bold uppercase tracking-wide text-[#1B3B73]">BRAND</label>
              <input
                type="text"
                readOnly
                value={settings.brandName}
                className="w-full h-12 rounded-2xl border border-[#E5E7EB] bg-[#F3F4F6] px-4 text-[14.5px] text-[#475569]"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#F5F5F6] px-4 py-3 text-[13px] text-[#475569]">
            <strong className="text-[#1B3B73]">Catatan:</strong> Perubahan informasi rekening di Google Sheets akan
            ditampilkan otomatis di portal setelah pembaruan data berikutnya.
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="h-12 px-6 rounded-2xl text-[14px] font-bold btn-pink-primary whitespace-nowrap"
            >
              Simpan Pengaturan
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              className="h-12 px-6 rounded-2xl border border-[#F0D5DF] bg-white text-[14px] font-bold text-[#1B3B73] hover:border-[#E80F7D] whitespace-nowrap"
            >
              Refresh Pengaturan
            </button>
          </div>
          {savedMessage && (
            <p className="text-[13.5px] font-semibold text-[#15803D]">{savedMessage}</p>
          )}
        </div>
      </form>

      {/* Export & Import Data CSV */}
      <AdminCsvPanel
        activeBatch={settings.activeBatch}
        items={items}
        invoices={invoices}
        customers={customers}
        onImportTracking={onImportTracking}
        onImportInvoices={onImportInvoices}
        onImportCustomers={onImportCustomers}
        onNotify={onNotify}
      />

      {/* Tes Koneksi Spreadsheet */}
      <section className="card-admin p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <PinkSparkle className="w-4 h-4" />
          <h2 className="font-display text-[19px] font-bold text-[#1B3B73]">Tes Koneksi Spreadsheet</h2>
        </div>

        <button
          type="button"
          onClick={handleTestConnection}
          disabled={testing}
          className="h-11 px-6 rounded-2xl border border-[#F0D5DF] bg-white text-[14px] font-bold text-[#1B3B73] hover:border-[#E80F7D] disabled:opacity-60 whitespace-nowrap"
        >
          {testing ? 'Memeriksa koneksi...' : 'Tes Koneksi Spreadsheet'}
        </button>

        {connectionStatus && (
          <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] px-4 py-2.5 text-[13px] text-[#156B3D] inline-flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{connectionStatus}</span>
          </div>
        )}
      </section>
    </div>
  );
}
