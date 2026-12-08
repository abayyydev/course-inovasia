# MAINTENANCE HISTORY: OPTIMISTIC UI — ASSIGNMENT LIVE UPDATE

**Kategori:** State Management / User Experience  
**Tanggal:** 2026-10-09  
**File Terdampak:**
- `hooks/useAssignments.ts`

---

## 1. Deskripsi Masalah (Root Cause)

Setelah user menambah atau mengedit assignment, data **tidak langsung muncul di tabel** tanpa melakukan reload halaman.

Root cause ada di fungsi `submitAssignment` dalam `hooks/useAssignments.ts`:

```ts
// SEBELUM — Pola lama yang menyebabkan masalah
if (!res.ok) throw new Error(result.error || "Gagal menyimpan data ke server");

// Jeda 1.5 detik agar database Katib selesai memproses sebelum ditarik ulang
await new Promise(resolve => setTimeout(resolve, 1500));
await fetchAssignments(currentPage, searchQuery); // ← fetch ulang dari server
```

**Masalah:** `fetchAssignments` memicu `setLoading(true)` yang menyebabkan tabel berkedip (flash), dan pada kondisi server Katib yang lambat, data terbaru belum tentu tersedia dalam jendela 1.5 detik tersebut — sehingga tabel kadang kosong atau menampilkan data lama hingga reload manual.

---

## 2. Tindakan Perbaikan

**Solusi: Optimistic UI dengan Rollback Pattern**

State React diperbarui **sebelum** menunggu respons server, sehingga UI terasa instan. Jika server gagal, state dikembalikan ke snapshot sebelumnya.

### Mode `add` — Insert Optimistik
```ts
// 1. Simpan snapshot
const previousAssignments = [...assignments];
const previousTotalRecords = totalRecords;

// 2. Sisipkan item sementara ke atas list (ID = -1 sebagai placeholder)
const optimisticItem: AssignmentData = { assignment_id: -1, ...payload, reviewed: 'no', ... };
setAssignments(prev => [optimisticItem, ...prev]);
setTotalRecords(prev => prev + 1);

// 3. Kirim ke server
const res = await fetch(url, { ... });

// 4a. Server gagal → rollback
if (!res.ok) {
    setAssignments(previousAssignments);
    setTotalRecords(previousTotalRecords);
    throw new Error(...);
}

// 4b. Server sukses → ganti ID -1 dengan ID asli dari respons
const newId = result?.data?.assignment_id || result?.assignment_id || null;
if (newId) {
    setAssignments(prev => prev.map(item => item.assignment_id === -1 ? { ...item, assignment_id: newId } : item));
} else {
    fetchAssignments(currentPage, searchQuery); // background refetch jika ID tidak dikembalikan
}
```

### Mode `edit` — Update Optimistik
```ts
// Perbarui baris yang cocok langsung di state
setAssignments(prev =>
    prev.map(item =>
        item.assignment_id === data.assignment_id
            ? { ...item, project_title, git_repo_url, deployment_url, description, date }
            : item
    )
);

// Server gagal → rollback ke snapshot
if (!res.ok) {
    setAssignments(previousAssignments);
    setTotalRecords(previousTotalRecords);
    throw new Error(...);
}
```

### Mode `delete` — Tidak Berubah
Delete sudah menggunakan optimistic update (`setAssignments(prev => prev.filter(...))`) sebelum perubahan ini, sehingga tidak perlu modifikasi.

---

## 3. Hasil Verifikasi

- [x] Data assignment **langsung muncul di tabel** setelah form di-submit tanpa delay atau reload
- [x] Edit assignment **langsung memperbarui baris** yang bersangkutan secara real-time
- [x] Jika server mengembalikan error, state **rollback otomatis** ke kondisi sebelum aksi
- [x] Toast notifikasi tetap berfungsi normal untuk sukses/error
- [x] Tidak ada regresi pada fitur delete (sudah optimistic sebelumnya)
- [x] Tidak diperlukan dependensi library baru
