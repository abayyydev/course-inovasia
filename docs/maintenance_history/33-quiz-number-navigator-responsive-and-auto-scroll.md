# Riwayat Maintenance: 33 - Quiz Number Navigator Responsive & Auto-Scroll

## Kategori
User Experience, Mobile Layout & Interaction Refinement

## Tanggal Pembaruan
10 November 2026

## File Terdampak
- `components/course/quiz/StudentQuizModal.tsx`
- `app/globals.css`
- `docs/integration_history/33-quiz-number-navigator-responsive-and-auto-scroll.md`
- `docs/maintenance_history/33-quiz-number-navigator-responsive-and-auto-scroll.md`

---

## Deskripsi Masalah Awal (Root Cause)
1. **Navigasi Terpotong Tanpa Sinkronisasi Posisi**:
   Pada kuis dengan jumlah butir soal banyak, panel nomor soal hanya menggunakan `overflow-x-auto no-scrollbar`. Ketika pengguna mengklik tombol "Berikutnya", nomor soal yang aktif berada di luar batas layar tanpa auto-scroll, memaksa pengguna melakukan scrolling manual setiap kali berpindah pertanyaan.
2. **Ketiadaan Kontrol Geser Alternatif**:
   Pengguna desktop tanpa trackpad kesulitan menggeser baris nomor yang panjang jika scrollbar disembunyikan seluruhnya.

---

## Tindakan Pemeliharaan (Maintenance Actions)

### 1. Auto-Scroll Terhadap Indeks Soal Aktif
- Menyematkan array ref `numberBtnRefs` pada setiap tombol butir soal di `StudentQuizModal.tsx`.
- Menambahkan hook `useEffect` reaktif yang memanggil `scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })` setiap kali `currentQuestionIndex` berubah.

### 2. Penambahan Kontrol Geser Panah (Left & Right Buttons)
- Menambahkan tombol geser kiri dan kanan dengan ikon `chevron_left` dan `chevron_right` di samping baris nomor soal.
- Tombol menggeser kontainer secara mulus sebesar 160px per klik.

### 3. Peningkatan Keterbacaan & Status Soal
- Tombol nomor soal aktif diberikan penegasan visual: warna cyan mencolok, bayangan glow, dan cincin fokus (`ring-2 ring-[#00BCD4] ring-offset-2`).
- Butir soal yang telah terisi jawaban diberikan lencana centang hijau (`✓`) di pojok atas, memudahkan siswa menyisir soal yang belum terselesaikan.
- Utilitas CSS `.custom-scrollbar` disempurnakan dengan `height: 5px;` untuk mendukung scrollbar horizontal tipis yang modern.

---

## Hasil Verifikasi & Pengujian
- **Auto-Follow Active Question**: Nomor butir soal aktif selalu terpusat di tengah layar saat siswa menekan tombol "Berikutnya", "Sebelumnya", atau memilih nomor langsung.
- **Responsivitas Layar Kecil**: Tampilan proporsional di resolusi mobile (360px) hingga layar lebar desktop.
- **Production Build**: Lulus build `npm run build` tanpa kendala.
