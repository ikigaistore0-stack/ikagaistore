import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { CustomerRecord, CustomerTab } from '../../types/ikigai';
import { PinkSparkle } from '../Icons';

interface DaftarIdTabProps {
  onRegister: (payload: {
    username: string;
    whatsapp: string;
    prefix?: string;
    isReturning: boolean;
  }) => CustomerRecord;
  onNavigateTab: (tab: CustomerTab) => void;
}

export function DaftarIdTab({ onRegister, onNavigateTab }: DaftarIdTabProps) {
  const [username, setUsername] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [prefix, setPrefix] = useState('');
  const [isReturning, setIsReturning] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<CustomerRecord | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim()) {
      setError('Username wajib diisi.');
      return;
    }
    if (whatsapp.replace(/\D/g, '').length < 8) {
      setError('Masukkan nomor WhatsApp yang valid (minimal 8 digit).');
      return;
    }
    if (prefix.trim() && (prefix.trim().replace(/[^a-zA-Z]/g, '').length < 3 || prefix.trim().replace(/[^a-zA-Z]/g, '').length > 6)) {
      setError('Awalan ID harus 3 sampai 6 huruf.');
      return;
    }
    const rec = onRegister({
      username: username.trim(),
      whatsapp: whatsapp.trim(),
      prefix: prefix.trim() || undefined,
      isReturning,
    });
    setCreated(rec);
    setUsername('');
    setWhatsapp('');
    setPrefix('');
    setIsReturning(false);
  };

  const handleCopy = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-display text-[36px] sm:text-[42px] font-bold tracking-tight text-[#1B3B73] leading-tight flex items-start gap-1.5">
          <span>Daftar Customer ID</span>
          <PinkSparkle className="w-5 h-5 mt-1" />
        </h1>
        <p className="text-[15px] text-[#64748B] mt-2">
          Belum punya Customer ID? Daftar di sini. ID dipakai untuk submit pesanan dan mengecek tracking.
        </p>
      </div>

      {created ? (
        <div className="card-ikigai p-6 sm:p-8 text-center space-y-5 animate-modal-in">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#DCFCE7] text-[#156B3D] mx-auto">
            <Check className="w-7 h-7" />
          </div>
          <div>
            <p className="text-[13.5px] font-semibold text-[#156B3D]">Customer ID berhasil dibuat!</p>
            <div className="mt-2 font-mono text-[32px] font-bold tracking-wider text-[#1B3B73] tabular-nums">
              {created.id}
            </div>
            <p className="text-[13px] text-[#64748B] mt-1">
              Simpan ID ini untuk mengisi Submit Form dan mengecek status paketmu.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="h-11 px-5 rounded-xl border border-[#EBCAD6] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] inline-flex items-center gap-2"
            >
              {copied ? <Check className="w-4 h-4 text-[#156B3D]" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Tersalin!' : 'Salin ID'}
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('submit')}
              className="h-11 px-6 rounded-xl font-bold text-[13.5px] btn-pink-primary"
            >
              Lanjut Submit Form
            </button>
            <button
              type="button"
              onClick={() => setCreated(null)}
              className="h-11 px-4 rounded-xl text-[13.5px] font-semibold text-[#64748B] hover:text-[#1B3B73]"
            >
              Daftar ID Lain
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card-ikigai p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2">
            <PinkSparkle className="w-4 h-4" />
            <h2 className="font-display text-[20px] font-bold text-[#1B3B73]">Data Kamu</h2>
          </div>

          {error && (
            <div className="rounded-xl bg-[#FEE4E2] border border-[#FECDCA] px-4 py-3 text-[13.5px] text-[#B42318]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="block text-[13.5px] font-bold text-[#1B3B73]">
                Username (X / IG / sosmed lain) <span className="text-[#E80F7D]">*</span>
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: @ikigai.curated"
                className="w-full h-12 rounded-2xl border border-[#EBCAD6] px-4 text-[14.5px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[13.5px] font-bold text-[#1B3B73]">
                Nomor WhatsApp <span className="text-[#E80F7D]">*</span>
              </label>
              <input
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Contoh: 08123456789"
                className="w-full h-12 rounded-2xl border border-[#EBCAD6] px-4 text-[14.5px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
              />
              <p className="text-[12px] text-[#64748B] leading-snug">
                4 angka terakhir dipakai di ID. Nomor lengkap hanya dilihat admin IKIGAI.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-[13.5px] font-bold text-[#1B3B73]">Awalan ID (opsional)</label>
            <input
              type="text"
              maxLength={6}
              value={prefix}
              onChange={(e) => setPrefix(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
              placeholder="3 sampai 6 huruf, kosongkan untuk otomatis dari username"
              className="w-full h-12 rounded-2xl border border-[#EBCAD6] px-4 text-[14.5px] text-[#1B3B73] placeholder:text-[#94A3B8] focus:border-[#E80F7D]"
            />
            <p className="text-[12px] text-[#64748B]">
              ID dibuat dari awalan + 4 angka terakhir WhatsApp + 2 karakter acak.
            </p>
          </div>

          <label className="flex items-center gap-3.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isReturning}
              onChange={(e) => setIsReturning(e.target.checked)}
              className="w-6 h-6 rounded-lg border-2 border-[#C7B8C0] accent-[#E80F7D]"
            />
            <span className="text-[14.5px] text-[#1B3B73]">
              Aku customer lama (sudah pernah order di batch sebelumnya)
            </span>
          </label>

          <button
            type="submit"
            className="w-full h-13 rounded-2xl text-[15px] font-bold btn-pink-primary"
          >
            Buat Customer ID
          </button>
        </form>
      )}
    </section>
  );
}
