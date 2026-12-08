/**
 * 🛡️ Helper Validasi & Pengurutan Kurikulum Siswa (Defense-in-Depth)
 *
 * ATURAN MUTLAK:
 * 1. Jika Section berstatus 'draft' (atau inactive / 0), maka SELURUH section beserta
 *    SEMUA materi di dalamnya WAJIB disembunyikan sepenuhnya dari siswa,
 *    meskipun materi di dalam section tersebut berstatus 'published'.
 * 2. Section dan materi diurutkan ascending berdasarkan `order_index` (fallback ke ID numerik).
 */

export function isSectionPublished(sec: any): boolean {
  if (!sec) return false;
  // Periksa field status eksplisit (case-insensitive: 'draft', 'Draft', 'DRAFT', 'inactive', '0')
  if (sec.status !== undefined && sec.status !== null && sec.status !== "") {
    const s = String(sec.status).trim().toLowerCase();
    if (s === "draft" || s === "0" || s === "inactive") return false;
  }
  // Periksa field publish_status jika tersedia
  if (sec.publish_status !== undefined && sec.publish_status !== null && sec.publish_status !== "") {
    const ps = String(sec.publish_status).trim().toLowerCase();
    if (ps === "draft" || ps === "0" || ps === "inactive") return false;
  }
  // Periksa field is_published boolean / numeric
  if (sec.is_published !== undefined && sec.is_published !== null) {
    if (sec.is_published === 0 || sec.is_published === false || sec.is_published === "0") return false;
  }
  return true;
}

export function isMaterialPublished(mat: any): boolean {
  if (!mat) return false;
  // Periksa field status eksplisit ('draft', 'inactive')
  if (mat.status !== undefined && mat.status !== null && mat.status !== "") {
    const s = String(mat.status).trim().toLowerCase();
    if (s === "draft" || s === "inactive") return false;
  }
  // Periksa field publish_status eksplisit
  if (mat.publish_status !== undefined && mat.publish_status !== null && mat.publish_status !== "") {
    const ps = String(mat.publish_status).trim().toLowerCase();
    if (ps === "draft" || ps === "0" || ps === "inactive") return false;
  }
  // Periksa is_published
  if (mat.is_published !== undefined && mat.is_published !== null) {
    if (mat.is_published === 0 || mat.is_published === false || mat.is_published === "0") return false;
  }
  // Pastikan memiliki isi atau ID materi
  return Boolean(mat.content_html || mat.file_url || mat.material_id);
}

/**
 * Filter dan urutkan section beserta materi di dalamnya.
 * CATATAN PENTING: Jika sebuah section berstatus 'draft', section tersebut
 * langsung dibuang, sehingga seluruh materi di dalamnya (apapun statusnya)
 * tidak akan pernah sampai ke antarmuka pengguna ataupun perhitungan progres.
 */
export function filterAndSortCurriculum<T = any>(rawSections: T[]): T[] {
  if (!Array.isArray(rawSections)) return [];

  return rawSections
    // 🛡️ LANGKAH 1: Buang section berstatus draft (seluruh materi di dalamnya otomatis tersembunyi)
    .filter(isSectionPublished)
    // 🛡️ LANGKAH 2: Urutkan section berdasarkan order_index
    .sort(
      (a: any, b: any) =>
        (a.order_index ?? Number(a.section_id)) - (b.order_index ?? Number(b.section_id))
    )
    // 🛡️ LANGKAH 3: Saring dan urutkan materi yang ada di dalam section ter-publish
    .map((sec: any) => {
      const rawMaterials = sec.materials || sec.videos || [];
      const filteredMaterials = (Array.isArray(rawMaterials) ? rawMaterials : [])
        .filter(isMaterialPublished)
        .sort(
          (a: any, b: any) =>
            (a.order_index ?? Number(a.material_id || a.id)) -
            (b.order_index ?? Number(b.material_id || b.id))
        );

      return {
        ...sec,
        materials: filteredMaterials,
      };
    });
}
