import { useRef, useState } from 'react';
import { Check, Plus, Trash2, UploadCloud, X } from 'lucide-react';
import { TERMS_AND_CONDITIONS } from '../../data/seed';
import { CustomerTab, ProofPhoto, ServiceType, ShipmentItem } from '../../types/ikigai';
import { PinkSparkle } from '../Icons';

interface SubmitFormTabProps {
  activeBatch: number;
  onSubmitOrder: (payload: {
    service: ServiceType;
    customerId: string;
    username?: string;
    shipDate?: string;
    itemName: string;
    qty: string;
    resi: string;
    notes?: string;
    proofPhotos?: ProofPhoto[];
    batch?: number;
  }) => ShipmentItem;
  onNavigateTab: (tab: CustomerTab) => void;
}

interface ItemRow {
  id: string;
  itemName: string;
  qty: string;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const maxDim = 960;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SubmitFormTab({ activeBatch, onSubmitOrder, onNavigateTab }: SubmitFormTabProps) {
  const [service, setService] = useState<ServiceType>('F2F');
  const [customerId, setCustomerId] = useState('');
  const [username, setUsername] = useState('');
  const [shipDate, setShipDate] = useState(getTodayIso);
  const [resi, setResi] = useState('');
  const [itemRows, setItemRows] = useState<ItemRow[]>([
    { id: 'row-1', itemName: '', qty: '1' },
  ]);
  const [proofPhotos, setProofPhotos] = useState<ProofPhoto[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [notes, setNotes] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [error, setError] = useState('');
  const [submittedItems, setSubmittedItems] = useState<ShipmentItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddRow = () => {
    setItemRows((prev) => [
      ...prev,
      { id: `row-${Date.now()}-${prev.length}`, itemName: '', qty: '1' },
    ]);
  };

  const handleRemoveRow = (rowId: string) => {
    setItemRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== rowId) : prev));
  };

  const handleRowChange = (rowId: string, field: 'itemName' | 'qty', value: string) => {
    setItemRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [field]: value } : r))
    );
  };

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');
    setUploadBusy(true);
    try {
      const files = Array.from(fileList).slice(0, Math.max(0, 6 - proofPhotos.length));
      if (files.length === 0) {
        setError('Maksimal 6 foto & bukti per pesanan.');
        return;
      }
      const nextPhotos: ProofPhoto[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          setError(`File "${file.name}" bukan gambar. Gunakan format JPG, PNG, atau WEBP.`);
          continue;
        }
        if (file.size > 10 * 1024 * 1024) {
          setError(`Ukuran "${file.name}" terlalu besar (maksimal 10 MB per foto).`);
          continue;
        }
        const dataUrl = await compressImageToDataUrl(file);
        nextPhotos.push({
          id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          dataUrl,
        });
      }
      if (nextPhotos.length > 0) {
        setProofPhotos((prev) => [...prev, ...nextPhotos].slice(0, 6));
      }
    } catch {
      setError('Gagal memproses file foto. Silakan coba lagi.');
    } finally {
      setUploadBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = (photoId: string) => {
    setProofPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!customerId.trim()) {
      setError('Customer ID wajib diisi.');
      return;
    }
    if (!shipDate) {
      setError('Tanggal kirim barang wajib diisi.');
      return;
    }
    const validRows = itemRows.filter((r) => r.itemName.trim().length > 0);
    if (validRows.length === 0) {
      setError('Minimal 1 nama barang wajib diisi.');
      return;
    }
    if (!agreed) {
      setError('Harap centang persetujuan Terms & Condition.');
      return;
    }

    const createdList: ShipmentItem[] = [];
    for (const row of validRows) {
      const created = onSubmitOrder({
        service,
        customerId: customerId.trim().toUpperCase(),
        username: username.trim() || undefined,
        shipDate,
        itemName: row.itemName.trim(),
        qty: row.qty.trim() || '1',
        resi: resi.trim() || '-',
        notes: notes.trim() || undefined,
        proofPhotos,
        batch: activeBatch,
      });
      createdList.push(created);
    }

    setSubmittedItems(createdList);
    setResi('');
    setNotes('');
    setProofPhotos([]);
    setItemRows([{ id: `row-${Date.now()}`, itemName: '', qty: '1' }]);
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

      {submittedItems.length > 0 ? (
        <div className="card-ikigai p-6 sm:p-8 text-center space-y-4 animate-modal-in">
          <div className="w-14 h-14 rounded-2xl bg-[#DCFCE7] text-[#156B3D] flex items-center justify-center mx-auto">
            <Check className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-[24px] font-bold text-[#1B3B73]">Form Berhasil Dikirim!</h2>
            <p className="text-[14px] text-[#64748B]">
              {submittedItems.length} barang untuk ID{' '}
              <span className="font-mono font-bold text-[#E80F7D]">{submittedItems[0].customerId}</span> telah masuk ke{' '}
              <strong>Batch {submittedItems[0].batch}</strong> (tgl kirim {submittedItems[0].shipDate || submittedItems[0].date}).
            </p>
            <div className="pt-2 max-w-md mx-auto text-left rounded-2xl bg-[#FFF8FA] border border-[#F2E3E8] px-4 py-3 text-[13px] text-[#334155] space-y-1">
              {submittedItems.map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1B3B73] truncate">{it.itemName}</span>
                  <span className="font-mono text-[12px] text-[#64748B] shrink-0">x{it.qty}</span>
                </div>
              ))}
              {submittedItems[0].proofPhotos && submittedItems[0].proofPhotos.length > 0 && (
                <div className="text-[12px] text-[#156B3D] pt-1 font-medium">
                  {submittedItems[0].proofPhotos.length} foto &amp; bukti terlampir
                </div>
              )}
            </div>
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
              onClick={() => setSubmittedItems([])}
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

          {/* 03. Detail Pesanan */}
          <div className="space-y-4 pt-4 border-t border-[#F4E6EC]">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <PinkSparkle className="w-4 h-4" />
                <h2 className="font-display text-[20px] font-bold text-[#1B3B73]">03. Detail Pesanan</h2>
              </div>
              <span className="text-[12.5px] font-semibold text-[#64748B]">Batch {activeBatch}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-bold text-[#1B3B73]">
                  Tanggal Kirim Barang <span className="text-[#E80F7D]">*</span>
                </label>
                <input
                  type="date"
                  value={shipDate}
                  onChange={(e) => setShipDate(e.target.value)}
                  className="w-full h-12 rounded-2xl border border-[#EBCAD6] bg-white px-4 text-[14.5px] text-[#1B3B73] focus:border-[#E80F7D]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[13.5px] font-bold text-[#1B3B73]">Nomor Resi</label>
                <input
                  type="text"
                  value={resi}
                  onChange={(e) => setResi(e.target.value)}
                  placeholder="Contoh: TH06623231351C"
                  className="w-full h-12 rounded-2xl border border-[#EBCAD6] px-4 text-[14.5px] font-mono text-[#1B3B73] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
                />
              </div>
            </div>

            {/* Nama Barang + Jumlah (bisa tambah lebih dari 1) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[13.5px] font-bold text-[#1B3B73]">
                  Nama Barang &amp; Jumlah <span className="text-[#E80F7D]">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="h-8 px-3 rounded-full border border-[#EBCAD6] bg-white text-[12px] font-bold text-[#1B3B73] hover:border-[#E80F7D] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 text-[#E80F7D]" />
                  Tambah barang
                </button>
              </div>

              <div className="space-y-2.5">
                {itemRows.map((row, idx) => (
                  <div key={row.id} className="flex items-center gap-2.5">
                    <input
                      type="text"
                      value={row.itemName}
                      onChange={(e) => handleRowChange(row.id, 'itemName', e.target.value)}
                      placeholder={
                        idx === 0
                          ? 'Contoh: Gentlewoman Tote Bag'
                          : `Nama barang ${idx + 1}`
                      }
                      aria-label={`Nama barang ${idx + 1}`}
                      className="flex-1 min-w-0 h-12 rounded-2xl border border-[#EBCAD6] px-4 text-[14.5px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
                    />
                    <input
                      type="number"
                      min="1"
                      value={row.qty}
                      onChange={(e) => handleRowChange(row.id, 'qty', e.target.value)}
                      placeholder="Qty"
                      aria-label={`Jumlah barang ${idx + 1}`}
                      className="w-24 sm:w-28 h-12 rounded-2xl border border-[#EBCAD6] px-3.5 text-center text-[14.5px] font-semibold text-[#1B3B73] tabular-nums focus:border-[#E80F7D] shrink-0"
                    />
                    {itemRows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        className="w-10 h-10 rounded-xl border border-[#F2E3E8] text-[#94A3B8] hover:text-[#B42318] hover:bg-[#FEE4E2] flex items-center justify-center shrink-0 transition-colors"
                        aria-label={`Hapus baris barang ${idx + 1}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-[12px] text-[#64748B]">
                Masukkan nama barang dan jumlah (pcs/box) untuk resi ini.
              </p>
            </div>
          </div>

          {/* 04. Foto & Bukti (Upload) */}
          <div className="space-y-3 pt-4 border-t border-[#F4E6EC]">
            <div className="flex items-center gap-2">
              <PinkSparkle className="w-4 h-4" />
              <h2 className="font-display text-[20px] font-bold text-[#1B3B73]">04. Foto &amp; Bukti</h2>
            </div>
            <p className="text-[13.5px] text-[#64748B]">
              Upload foto barang, screenshot order, atau bukti resi pengiriman (maksimal 6 foto, JPG/PNG/WEBP).
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => processFiles(e.target.files)}
              className="hidden"
              aria-label="Upload foto dan bukti"
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                processFiles(e.dataTransfer.files);
              }}
              className={`rounded-2xl border-[1.5px] border-dashed px-5 py-7 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-[#E80F7D] bg-[#FFF0F6]'
                  : 'border-[#EBCAD6] bg-[#FFF9FB] hover:border-[#E80F7D] hover:bg-[#FFF5F9]'
              }`}
            >
              <UploadCloud className="w-7 h-7 mx-auto text-[#E80F7D] mb-2" />
              <div className="text-[14px] font-bold text-[#1B3B73]">
                {uploadBusy ? 'Memproses foto...' : 'Klik untuk upload atau seret foto ke sini'}
              </div>
              <div className="text-[12px] text-[#64748B] mt-1 tabular-nums">
                {proofPhotos.length}/6 foto terunggah · Maks 10 MB per file
              </div>
            </div>

            {proofPhotos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                {proofPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative rounded-2xl overflow-hidden border border-[#F0DFE6] bg-white"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.name}
                      className="w-full h-28 object-cover"
                    />
                    <div className="px-2.5 py-1.5 text-[11.5px] text-[#475569] truncate">
                      {photo.name}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.id)}
                      aria-label={`Hapus ${photo.name}`}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 text-[#1B3B73] hover:bg-[#FEE4E2] hover:text-[#B42318] shadow flex items-center justify-center transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 05. Note */}
          <div className="space-y-3 pt-4 border-t border-[#F4E6EC]">
            <div className="flex items-center gap-2">
              <PinkSparkle className="w-4 h-4" />
              <h2 className="font-display text-[20px] font-bold text-[#1B3B73]">05. Note</h2>
            </div>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tulis catatan tambahan (misal: bubble wrap tebal, split box, fragile, atau permintaan khusus lainnya)..."
              className="w-full rounded-2xl border border-[#EBCAD6] px-4 py-3 text-[14px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
            />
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
            disabled={uploadBusy}
            className="w-full h-13 rounded-2xl text-[15px] font-bold btn-pink-primary disabled:opacity-60"
          >
            Kirim Form Pesanan
          </button>
        </form>
      )}
    </section>
  );
}
