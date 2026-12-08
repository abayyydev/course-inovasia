import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kebijakan Privasi | Course Inovasia",
  description:
    "Kebijakan privasi aplikasi Course Inovasia (Inovasia Digital Academy) mengenai pemrosesan, penyimpanan, dan penghapusan data pengguna.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-800 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-10">
        <div className="mb-8 border-b border-slate-200 pb-6">
          <Link
            href="/"
            className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-700 mb-4"
          >
            &larr; Kembali ke Beranda
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Kebijakan Privasi
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Aplikasi <span className="font-semibold text-slate-700">Course Inovasia</span>{" "}
            (Inovasia Digital Academy) &middot; Terakhir diperbarui: 8 Desember 2026
          </p>
        </div>

        <div className="space-y-7 text-sm sm:text-base leading-relaxed text-slate-700">
          <section>
            <p>
              Kebijakan privasi ini menjelaskan secara sederhana bagaimana aplikasi{" "}
              <strong>Course Inovasia</strong> memproses, menyimpan, dan melindungi
              data pribadi Anda saat menggunakan layanan pembelajaran kami melalui
              situs web maupun aplikasi Android.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">
              1. Data Apa yang Diproses?
            </h2>
            <p className="mb-2">
              Berdasarkan cara kerja aplikasi, kami memproses data berikut untuk
              menjalankan fitur pembelajaran:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Data Akun &amp; Autentikasi:</strong> ID pengguna, nomor
                WhatsApp (digunakan untuk masuk dan verifikasi kode OTP), serta
                token sesi login.
              </li>
              <li>
                <strong>Data Profil:</strong> Nama lengkap, alamat email,
                domisili, pekerjaan, institusi, dan foto profil yang Anda
                lengkapi atau perbarui.
              </li>
              <li>
                <strong>Data Pembelajaran:</strong> Daftar kelas yang Anda ikuti,
                progres materi/video, jawaban serta hasil kuis, pengumpulan
                tugas, dan data sertifikat.
              </li>
              <li>
                <strong>Data Pendaftaran Kelas:</strong> Nama, nomor telepon,
                email, dan domisili saat Anda mendaftar kelas baru.
              </li>
              <li>
                <strong>Preferensi Tampilan:</strong> Pengaturan antarmuka
                sederhana seperti status menu sidebar.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">
              2. Di Mana Data Disimpan?
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Server Backend (Katib Cloud):</strong> Data akun, profil,
                foto profil, progres kelas, kuis, tugas, pendaftaran kelas, dan
                sertifikat disimpan pada server backend (<code>katib.cloud</code>)
                melalui koneksi API terenkripsi (HTTPS).
              </li>
              <li>
                <strong>Penyimpanan Lokal di Perangkat Anda:</strong> Aplikasi
                menyimpan sesi login di <em>Cookies</em> (berlaku maksimal 6 jam)
                serta cache profil, daftar kelas, progres belajar, dan
                preferensi tampilan di <code>localStorage</code> browser atau
                WebView perangkat Anda agar aplikasi berjalan lebih cepat.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">
              3. Apakah Data Dibagikan ke Pihak Ketiga?
            </h2>
            <p className="mb-2">
              Aplikasi ini <strong>tidak memasang</strong> SDK pelacakan iklan
              atau analitik pihak ketiga (seperti Google Analytics atau Meta
              Pixel) di dalam kode aplikasi. Namun, untuk operasional layanan,
              data terhubung dengan:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Katib Cloud:</strong> Sebagai penyedia infrastruktur
                backend utama, penyimpanan data LMS, dan pengiriman OTP WhatsApp.
              </li>
              <li>
                <strong>Layanan Media &amp; Font Eksternal:</strong> Google
                Fonts untuk tampilan huruf, serta pemutar video/dokumen
                pembelajaran (seperti YouTube atau Google Drive/Docs) apabila
                materi kelas menautkannya.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">
              4. Hak Pengguna untuk Menghapus Data
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Data Lokal di Perangkat:</strong> Anda dapat menghapus
                data sesi dan cache lokal kapan saja dengan menekan tombol{" "}
                <strong>Logout</strong> di aplikasi, menghapus cookies/data
                situs di browser, atau menghapus data aplikasi melalui
                pengaturan Android.
              </li>
              <li>
                <strong>Data Akun di Server:</strong> Saat ini belum tersedia
                tombol penghapusan akun mandiri di dalam aplikasi. Anda berhak
                meminta penghapusan data akun secara permanen dengan menghubungi
                tim kami melalui email di bawah ini.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">
              5. Kontak Developer
            </h2>
            <p>
              Jika Anda memiliki pertanyaan terkait privasi atau ingin
              mengajukan permintaan penghapusan data akun, silakan hubungi kami
              melalui email:{" "}
              <a
                href="mailto:inovasiadigitalacademy@gmail.com"
                className="font-medium text-blue-600 hover:underline"
              >
                inovasiadigitalacademy@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
