# Spesifikasi Dokumentasi: Sinkronisasi Article Reader & Typography

## 1. Ringkasan Modul & Tujuan
Dokumentasi ini merangkum standardisasi antarmuka dan manipulasi DOM pembaca artikel materi kursus (*Article Reader*) pada komponen `components/course/tabs/DynamicMaterialsTab.tsx` agar memiliki keselarasan tampilan, styling typography, syntax highlighting tokens, interaktivitas caption gambar, dan fitur 1-click code copying yang setara dengan output *Article Builder* dari `inovasia-digital-academy-admin`.

---

## 2. Rincian Endpoint & Sumber Data Materi
Materi artikel dibaca dari endpoint API Katib LMS saat kurikulum kursus dimuat:

- **Method**: `GET`
- **Endpoint Path**: `/api/course/overview/:slug` atau `/api/course/materials/:slug`
- **Authorization**: Session Token / Bearer Token (`NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN`)
- **Struktur Field Artikel**:
  - `mat.type`: `"article"`
  - `mat.content_html`: Konten HTML artikel dari TipTap Article Builder Katib.
  - `mat.title`: Judul bab/materi.

---

## 3. Alur Pemrosesan Konten HTML & Proxy Gambar

### A. Proxy Gambar Katib Cloud (`formatArticleHtml`)
Seluruh tag gambar `<img>` yang berasal dari cloud Katib (`*.katib.cloud`) tetap di-proxy secara otomatis agar dapat dimuat dengan aman tanpa terhalang autentikasi eksternal atau CORS:
```typescript
const formatArticleHtml = (htmlContent: string) => {
  if (!htmlContent) {
    return '<p class="italic text-slate-400">Konten materi kosong.</p>';
  }

  return htmlContent.replace(
    /<img([^>]+)src=["'](https?:\/\/[^"']*\.katib\.cloud\/[^"']*)["']([^>]*)>/gi,
    (_match, before, url, after) => {
      const proxied = `/api/proxy-image?url=${encodeURIComponent(url)}`;
      return `<img${before}src="${proxied}"${after}>`;
    }
  );
};
```

---

## 4. Manipulasi DOM Artikel (`useRef` & `useEffect`)

Pembaca artikel menggunakan `articleContentRef = useRef<HTMLDivElement>(null)` dan `useEffect` yang dipicu setiap pergantian `[activeChapter]`.

### A. Transformasi Alt-Text Gambar Menjadi Caption
- Mengambil seluruh elemen `img` dalam ref container.
- Mengekstrak teks dari atribut `alt`.
- Bila atribut `alt` tersedia, atribut `style.marginBottom` di-set menjadi `"0"`, dan disisipkan elemen caption:
```html
<p class="custom-caption text-center text-xs md:text-sm text-slate-400 dark:text-slate-500 italic mt-2 mb-8 px-4">
  [Teks Alt Gambar]
</p>
```

### B. Tombol 1-Click "Copy Code" pada Blok Kode
- Mengiterasi seluruh blok `<pre>`.
- Mengatur `pre.style.position = "relative"` dan menyematkan class `"group/code"`.
- Menyisipkan tombol aksi:
```html
<button type="button" class="copy-code-btn absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/85 hover:bg-slate-700/90 text-slate-300 hover:text-white text-xs font-medium backdrop-blur-md border border-slate-700/60 shadow-md transition-all cursor-pointer z-10 select-none opacity-80 hover:opacity-100 group-hover/code:opacity-100">
  <span class="material-symbols-outlined text-[15px]">content_copy</span>
  <span class="copy-label">Salin</span>
</button>
```
- Salin teks murni dari elemen `<code>` (atau klon `pre` tanpa tombol salin) menggunakan `navigator.clipboard.writeText` dengan fallback `document.execCommand("copy")`.
- Memberikan feedback visual instan: ikon berubah menjadi `check`, label menjadi `Tersalin!`, warna hijau emerald (`text-emerald-400`), bertahan selama 2000 ms.

---

## 5. Token Typography & Syntax Highlighting

Container pembungkus artikel (`dangerouslySetInnerHTML`) mengaplikasikan class Tailwind Typography:

1. **Headings (H1 - H6)**:
   - Ketebalan font mulai dari `font-black`, `font-extrabold`, hingga `font-bold`.
   - Margin atas dan bawah proporsional serta `tracking-tight`.
2. **Blok Kode & Tokens**:
   - Background `#0f111a`, border `#1e293b`, font monospace, shadow-xl, dan rounded-2xl.
   - Syntax tokens highlight.js: `hljs-comment`, `hljs-quote`, `hljs-keyword`, `hljs-string`, `hljs-number`, `hljs-function`, `hljs-title`, `hljs-params`, `hljs-built_in`, `hljs-attr`, `hljs-type`.
3. **Tabel**:
   - Full width, border collapse, rounded corners, zebra/bordered cell table dengan background header slate yang kontras.
4. **Task List / Checklist**:
   - `[data-type='taskList']`, flex item, checkbox cyan `#00BCD4`, dan strikethrough saat `[data-checked='true']`.
5. **Elemen Inline & Block**:
   - Blockquote dengan border cyan `#00BCD4` dan background soft tint.
   - Inline code `:not(pre)>code` dengan pill background dan warna cyan.
   - Support untuk `mark`, `sub`, `sup`, `u`, dan anchor link dengan underline-offset.
