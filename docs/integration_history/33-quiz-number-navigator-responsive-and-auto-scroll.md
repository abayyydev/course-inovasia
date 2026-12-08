# Riwayat Integrasi: 33 - Quiz Number Navigator Responsive & Auto-Scroll

## Informasi Integrasi
- **Fitur**: Panel Nomor Soal Kuis Responsif dengan Auto-Scroll & Kontrol Geser
- **File Terdampak**:
  - `components/course/quiz/StudentQuizModal.tsx`
  - `app/globals.css`
- **Tanggal**: 10 November 2026
- **Status**: Berhasil Diintegrasikan & Teruji

---

## Latar Belakang & Tujuan
Pada lembar kuis evaluasi kurikulum:
1. Ketika jumlah butir soal cukup banyak (misal 10 hingga 30+ butir soal), panel navigasi nomor soal di perangkat mobile atau layar kecil sebelumnya sulit diakses atau terpotong tanpa indikator scroll yang jelas.
2. Saat siswa berpindah soal maju ("Berikutnya") atau mundur ("Sebelumnya"), nomor soal aktif yang berada di luar layar tidak otomatis mengikuti, sehingga siswa harus menggeser panel secara manual untuk melihat posisi soalnya.

Integrasi ini bertujuan untuk:
1. Menyediakan panel navigasi nomor soal yang responsif di seluruh ukuran layar (ponsel, tablet, desktop).
2. Menerapkan fitur **Auto-Scroll Aktif**: saat butir soal maju atau mundur, tombol nomor soal aktif secara otomatis dan mulus (*smooth scroll*) bergeser ke tengah area pandang (*center of viewport*).
3. Menyediakan kontrol navigasi tombol panah geser kiri (`chevron_left`) dan kanan (`chevron_right`) serta scrollbar horizontal tipis yang ramah sentuhan (*touch-pan-x*).
4. Memberikan badge indikator visual centang hijau (`✓`) pada butir soal yang telah terisi agar siswa langsung mengetahui butir soal mana yang belum selesai dikerjakan.

---

## Alur & Implementasi Teknis

### 1. Auto-Scroll Hook Logic
Menggunakan `useRef` array untuk tiap tombol nomor butir soal dan `useEffect` yang memantau perubahan `currentQuestionIndex`:
```tsx
const navContainerRef = useRef<HTMLDivElement | null>(null);
const numberBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);

useEffect(() => {
  if (stage === "in_progress") {
    const activeBtn = numberBtnRefs.current[currentQuestionIndex];
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }
}, [currentQuestionIndex, stage]);
```

### 2. Kontrol Geser Manual (Left & Right Chevron)
Menyediakan helper pemindahan posisi scrollbar secara halus:
```tsx
const handleScrollNav = (direction: "left" | "right") => {
  if (navContainerRef.current) {
    const scrollAmount = direction === "left" ? -160 : 160;
    navContainerRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  }
};
```

### 3. Styling Scrollbar Horizontal di `app/globals.css`
Menambahkan dukungan scrollbar horizontal (`height: 5px;`) pada utilitas `.custom-scrollbar` agar panel nomor menampilkan scrollbar tipis yang elegan saat diakses di desktop atau laptop.

---

## Status Verifikasi & Pengujian
- [x] Klik tombol "Berikutnya" pada soal -> panel nomor soal otomatis bergeser menjaga nomor soal aktif tetap di tengah layar.
- [x] Klik tombol "Sebelumnya" -> panel nomor soal otomatis bergeser mundur.
- [x] Navigasi manual menggunakan tombol panah kiri dan kanan -> scroll bar bergerak halus 160px.
- [x] Touch swipe pada perangkat mobile -> responsif tanpa lag.
- [x] Soal yang sudah terjawab -> ditandai dengan badge centang hijau (`✓`).
- [x] Build verifikasi -> `npm run build` sukses 100% tanpa error TypeScript.
