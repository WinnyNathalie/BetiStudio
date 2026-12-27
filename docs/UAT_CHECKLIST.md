# Uji penerimaan BetiStudio oleh pemilik — 09F.1

Semua kasus dimulai dengan **NOT TESTED**. Hasil otomatis ada di [laporan teknis](reviews/PHASE_09F_1_FINAL_REMEDIATION.md). Isi lembar ini hanya dari pengujian pemilik pada versi yang ditinjau. Buat salinan lembar per perangkat.

Penguji ____ · Tanggal ____ · Commit ____ · Perangkat, OS dan browser ____ · Ukuran layar ____ · Profil uji ____

Gunakan profil browser uji terpisah dan salinan data. Jangan hapus data profil utama. Simpan bukti berisi foto pribadi di perangkat saja. Tuliskan kode bukti lokal, langkah terakhir dan pesan galat bila ada. Gunakan titik saat memasukkan desimal jika kolom angka mengharuskannya.

## Urutan sesi yang disarankan

| Sesi | Prioritas | Tujuan | Urutan |
|---|---|---|---|
| A | P0 | Integritas dan pemulihan | Siapkan proyek lewat 01–02, lalu 06, 07 dan 18 |
| B | P1 | Pengeditan inti | 03, 04, 05 |
| C | P0 dan P1 | Produk Toko Kaleng Sumatera | 10, 08, 09, 11 |
| D | P0 dan P1 | Produktivitas dan hasil katalog | 12, 13, 19 |
| E | P0 dan P1 | Cadangan, offline, kegunaan dan performa | 14, 15, 16, 17 |

P0 menyangkut risiko kehilangan data atau kesalahan keluaran. Hentikan skenario terkait bila data terancam. P1 menilai kualitas penggunaan. Pilih satu status per kasus. PASS berarti harapan terpenuhi, FAIL berarti ada selisih, BLOCKED berarti terhalang, NOT TESTED berarti belum dicoba.

## Data uji toko

Gunakan merek **Toko Kaleng Sumatera**. Tabel ini contoh pasangan uji untuk membedakan hasil. Untuk UAT-19, periksa spesifikasi asli tiap produk sebelum mengisi ukuran.

| Urutan | Varian | Dimensi contoh |
|---|---|---|
| 1 | Gold | Diameter 15 cm \| Tinggi 5 cm |
| 2 | Red | Diameter 15 cm \| Tinggi 5 cm |
| 3 | Orange | Diameter 10 cm \| Tinggi 5 cm |
| 4 | Champagne | Diameter 15 cm \| Tinggi 9 cm |
| 5 | Burgundy | Diameter 15 cm \| Tinggi 5 cm |
| Tambahan | Green | Diameter 7 cm \| Tinggi 5 cm |
| Pelengkap | Raspberry, Tosca, Sage, Violet | Ikuti ukuran produk masing-masing |

Siapkan sumber Cover dengan kaleng bulat tertutup. Untuk Detail, gunakan foto kaleng kosong terbuka di kiri belakang dan tutup yang serasi bersandar diagonal di kanan depan. Periksa interior perak, bibir atas sewarna produk, tepi bawah perak serta bayangan alami. Aplikasi memakai komposisi foto sumber. Foto tertutup perlu pasangan foto terbuka terpisah.

## UAT-01 — Startup dan navigasi

**P1** · Memastikan aplikasi bisa dibuka dan semua bagian utama terjangkau.

- **Prasyarat** — Profil uji baru, koneksi aktif.
- **Data uji** — Alamat aplikasi uji dan contoh bawaan.

1. Buka Home dan catat bila ada pesan galat.
2. Kunjungi Projects, Presets, lalu Settings.
3. Buka contoh dan kembali ke Home. Ulangi dengan Tab dan Enter.

**Hasil yang diharapkan** — Halaman dan fokus berpindah sesuai pilihan. Tidak ada layar kosong atau dialog yang menjebak pengguna.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-02 — Impor foto dan pembuatan proyek

**P0** · Menguji penyimpanan lokal dan identitas setiap foto.

- **Prasyarat** — Profil uji dengan ruang kosong. Folder sumber tetap tersedia untuk pembanding.
- **Data uji** — JPG lanskap, PNG transparan, WebP potret dan dua file bernama sama dengan isi berbeda.

1. Pilih Edit photo atau Import photo. Batalkan sekali, lalu impor satu foto per proyek.
2. Beri nama berbeda dan tunggu Saved locally.
3. Muat ulang dan buka tiap proyek dari Projects. Cocokkan orientasi, isi dan nama.

**Hasil yang diharapkan** — Batal tidak membuat proyek. Tiap proyek terbuka dengan sumber yang tepat dan file asli tidak berubah. Catat pemilih berkas yang ditampilkan OS.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-03 — Edit foto dasar

**P1** · Menilai respons kontrol dan warna.

- **Prasyarat** — Proyek tersimpan.
- **Data uji** — Foto terang dan foto dengan bayangan.

1. Geser Exposure dan Contrast sambil mengamati foto serta histogram.
2. Ubah saturasi, bandingkan sebelum dan sesudah, lalu reset sebagian kontrol.
3. Simpan, muat ulang dan bandingkan hasil akhir dengan tangkapan lokal.

**Hasil yang diharapkan** — Perubahan mengikuti kontrol. Tampilan sebelum edit tetap asli. Nilai akhir dan tampilan setelah muat ulang konsisten.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-04 — Warna lanjutan, kurva, LUT dan mask

**P1** · Memastikan kombinasi edit global dan lokal dapat digunakan ulang.

- **Prasyarat** — Proyek salinan yang sudah tersimpan.
- **Data uji** — Foto beberapa warna, LUT .cube valid dan preset lokal.

1. Terapkan preset. Ubah HSL satu warna dan titik kurva.
2. Impor LUT, bandingkan intensitas rendah dan tinggi, lalu buat mask kuas serta radial di dua area.
3. Nonaktifkan dan aktifkan efek secara bergantian. Muat ulang setelah tersimpan dan ekspor.

**Hasil yang diharapkan** — Efek lokal mengikuti area mask. Kurva, intensitas LUT dan mask tetap sesuai. Tidak ada perubahan tak terduga pada proyek lain.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-05 — Crop, rotasi dan geometri

**P1** · Memeriksa orientasi dan proporsi hingga hasil ekspor.

- **Prasyarat** — Proyek salinan.
- **Data uji** — Foto berisi lingkaran dan garis lurus dekat tepi.

1. Pilih crop 1:1 dan pindahkan area potong.
2. Putar 90°, luruskan sedikit, cek sudut pada zoom 1:1 dan gunakan Undo sekali.
3. Ekspor dan ukur rasio. Bandingkan batas potongan dengan pratinjau akhir.

**Hasil yang diharapkan** — Area yang dipilih dan orientasinya konsisten. Lingkaran tetap bulat tanpa regangan maupun potongan tambahan.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-06 — Undo, redo, autosave dan pemulihan

**P0** · Memulihkan edit setelah konflik metadata tanpa mengembalikan nama lama.

- **Prasyarat** — Dua tab profil uji pada alamat sama. Hanya gunakan salinan proyek dan unduh cadangan dulu.
- **Data uji** — Proyek A dan B, Exposure awal 0.

1. Di A ubah Exposure, lakukan Undo dan Redo. Tunggu Saved locally, lalu muat ulang.
2. Biarkan editor A terbuka. Di tab kedua ubah nama proyek A dan tunggu tersimpan. Kembali ke editor lama, ubah Exposure menjadi 0,6 dan periksa peringatan konflik.
3. Unduh cadangan edit yang belum tersimpan. Buka kembali proyek dari tab baru. Pastikan draf ditawarkan. Pilih Restore edits dan tunggu Saved locally.
4. Muat ulang. Periksa nama terbaru, nilai 0,6 dan proyek B. Ulangi pada salinan lain dengan Dismiss, lalu batalkan dan akhirnya konfirmasi Discard draft.

**Hasil yang diharapkan** — Undo dan Redo bekerja selama sesi. Nama baru bertahan. Draf pulih hanya pada A, hilang setelah disimpan atau sengaja dibuang, dan tetap tersedia setelah Dismiss atau batal. Jika konflik tidak dapat dipicu, tandai BLOCKED dan catat tahapnya.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-07 — Manajemen dan organisasi proyek

**P0** · Menjaga keterkaitan proyek, foto dan metadata.

- **Prasyarat** — Dua salinan proyek tersimpan.
- **Data uji** — Folder Katalog, tag Uji dan dua proyek dengan foto berbeda.

1. Tandai favorit, beri tag dan pindahkan satu proyek ke Katalog.
2. Cari atau filter, duplikasi dan ubah nama salinan.
3. Pindahkan salinan ke tempat sampah, muat ulang lalu pulihkan. Buka semua proyek.

**Hasil yang diharapkan** — Tag, favorit dan folder proyek asal sesuai. Salinan dapat dipulihkan tanpa memengaruhi foto atau isi proyek lain.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-08 — Pembuatan Product Cover

**P1** · Memeriksa desain sampul dan keterbacaan saat diperkecil.

- **Prasyarat** — Product Studio dapat dibuka. Gunakan salinan template.
- **Data uji** — Foto kaleng tertutup, identitas merek dan ukuran yang sesuai.

1. Pilih Cover 1:1, latar putih, garis tipis bersudut membulat. Isi merek, produk dan dimensi.
2. Atur posisi gambar dengan Center dan offset manual. Geser, putar dan kunci satu teks. Coba nama panjang dan tumpuk dua teks.
3. Perbaiki posisi dan panjang teks. Ekspor JPG dan lihat pada ukuran katalog serta 100%.

**Hasil yang diharapkan** — Center memusatkan bingkai sumber. Setelah dikoreksi, peringatan yang relevan hilang. Tulisan terbaca, kaleng tidak terpotong atau meregang. Catat keputusan visual untuk font.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-09 — Pembuatan Clean Product Detail

**P0** · Menghindari penambahan elemen promosi pada foto detail.

- **Prasyarat** — Brand Kit default aktif dengan watermark, logo transparan dan tanggal.
- **Data uji** — Foto asli terbuka sesuai acuan Detail di atas.

1. Isi semua teks Cover lalu pilih Clean Detail.
2. Periksa pratinjau dan ekspor JPG. Ulangi dengan duplikat Detail.
3. Bandingkan tiap hasil dengan sumber pada 100%, termasuk area tepi, bayangan dan cap fisik.

**Hasil yang diharapkan** — Hasil 1:1 berlatar putih. Tidak ada merek, nama produk, ukuran, label, watermark, logo atau tanggal tambahan. Geometri, tanda fisik, bibir kaleng, dasar dan pantulan sesuai aslinya.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-10 — Brand Kit dan palet

**P1** · Memastikan asosiasi kit dan perpindahan template dapat dipahami.

- **Prasyarat** — Profil uji dan profil kedua tanpa kit yang sama.
- **Data uji** — Dua kit, logo PNG transparan, warna merek dan template salinan.

1. Buat dua kit dengan palet berbeda dan tentukan default.
2. Tautkan kit kedua ke Cover, simpan, buka kembali dan ekspor JSON.
3. Impor JSON di profil yang sama dan profil kedua. Periksa kit serta logo sebelum mengekspor.

**Hasil yang diharapkan** — Kit yang tersedia terpilih kembali. Tanpa ID yang cocok, periksa kit default. JSON tidak membawa aset logo. Gunakan UAT-14 untuk pemindahan lengkap.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-11 — Background Cleanup pada logam reflektif

**P1** · Menilai apakah koreksi latar aman untuk foto yang dipakai.

- **Prasyarat** — Template baru dan satu salinannya.
- **Data uji** — Foto champagne atau silver dengan area putih, kilau logam dan bayangan lembut.

1. Pastikan cleanup awal mati. Ekspor acuan.
2. Aktifkan, baca peringatan dan bandingkan sebelum/sesudah pada beberapa tingkat perlindungan. Ekspor lalu buka kembali template tersimpan.
3. Pilih Reset cleanup dan bandingkan ekspor baru dengan acuan.

**Hasil yang diharapkan** — Setelan yang sengaja disimpan bertahan dan reset mengembalikan acuan. Catat bagian logam atau bayangan yang ikut berubah. Biarkan mati jika ada kerusakan visual.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-12 — Varian batch dan pergantian template

**P0** · Memastikan isian selalu mengikuti foto yang tepat selama dialog terbuka.

- **Prasyarat** — Dua Cover dengan nilai awal berbeda, Portrait, Detail dan dua kit.
- **Data uji** — Lima varian pertama pada tabel, dua nama file sama dan tambahan Green.

1. Pilih Batch edit, ZIP dan Cover A. Isi per foto. Kosongkan judul Gold dengan sengaja dan biarkan satu merek mengikuti template.
2. Pilih Cover B, Portrait, Detail, Cover A, No template, lalu Cover B. Ganti kit, preset dan output Projects lalu kembali ke ZIP.
3. Hapus Orange dari tengah. Tambah Green dengan nama file identik. Periksa semua baris dan isi Green dengan judul panjang.
4. Coba Reset photo fields di satu baris. Isi kembali, batalkan Reset all batch fields, lalu ekspor untuk UAT-13. Di percobaan terpisah konfirmasi reset semua.

**Hasil yang diharapkan** — Nilai eksplisit termasuk teks kosong bertahan, nilai bawaan mengikuti template terbaru. Detail menyembunyikan isian. Green mulai dari nilai bawaan. Batal tidak mengubah apa pun. Reset hanya berdampak sesuai lingkup. Menutup batch mengakhiri sesi.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-13 — Ekspor tunggal dan ZIP

**P0** · Memeriksa isi file unduhan untuk setiap varian.

- **Prasyarat** — Gunakan urutan akhir yang dicatat di UAT-12.
- **Data uji** — Cover, Detail, foto potret dan lanskap serta daftar pasangan foto dan ukuran.

1. Ekspor satu Cover dan Detail, lalu buat dan unduh ZIP masing-masing dari batch terpisah.
2. Ekstrak seluruh JPEG. Cocokkan warna foto dengan merek, judul termasuk yang sengaja kosong, dimensi dan rasio satu per satu.
3. Jalankan lagi dengan beberapa foto. Bila bisa, hentikan setelah satu selesai dan gunakan Review remaining photos. Periksa hasil sisa serta nama berkas.

**Hasil yang diharapkan** — Tidak ada file tertimpa, salah pasangan, terpotong tak sengaja atau tertukar setelah percobaan ulang. Setiap Detail bersih. Nilai visual dibandingkan pada ukuran setara karena kualitas JPEG bisa berbeda.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-14 — Cadangan dan pemulihan workspace

**P0** · Menguji pemindahan data tanpa merusak data tujuan.

- **Prasyarat** — Dua profil uji terpisah dan semua edit sudah tersimpan. Tutup editor lain.
- **Data uji** — Foto, proyek, folder, favorit, snapshot, preset, kit, logo, palet dan template.

1. Unduh .beti satu proyek dan .betiworkspace lengkap. Simpan salinan lokal.
2. Pulihkan workspace di profil kosong. Bandingkan isi dan ekspor foto yang sama.
3. Ubah nama di tujuan dan pulihkan lagi dengan Preserve. Batalkan Replace. Coba impor .beti sebagai proyek terpisah.

**Hasil yang diharapkan** — Foto, edit, snapshot dan aset yang didukung ikut berpindah. Preserve tidak menimpa nama baru. Membatalkan Replace aman. Draf sesi tidak termasuk cadangan workspace.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-15 — Akses offline dan muat ulang

**P1** · Memastikan pekerjaan lokal dapat dilanjutkan setelah persiapan cache.

- **Prasyarat** — Build produksi lokal pada alamat tetap, buka online hingga cache siap.
- **Data uji** — Proyek tersimpan dan foto lokal.

1. Buka editor online, tunggu siap lalu putuskan jaringan di profil uji.
2. Muat ulang, buka proyek, edit dan ekspor ke perangkat.
3. Muat ulang lagi setelah tersimpan dan sambungkan jaringan.

**Hasil yang diharapkan** — Aplikasi dan font termuat dari cache yang telah siap. Edit bertahan dan ekspor lokal dapat dibuka. Catat jika browser membatasi cache.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-16 — Responsivitas dan kemudahan penggunaan

**P1** · Memastikan kontrol mudah dijangkau di layar kecil dan besar.

- **Prasyarat** — Desktop serta HP Android bila tersedia.
- **Data uji** — Foto potret, batch lima foto dan nama panjang.

1. Uji Home, Projects dan editor dalam orientasi tegak dan mendatar. Periksa maskot dan kontras hover atau fokus.
2. Coba sentuhan, zoom, geser, Tab dan Enter sesuai perangkat. Buka keyboard layar saat mengisi dimensi.
3. Buka dialog batch dan cek tombol reset, ekspor serta tutup. Bila tersedia, periksa tombol pemulihan.

**Hasil yang diharapkan** — Kontrol dapat disentuh atau difokuskan, teks tidak tertutup permanen dan dialog dapat digulir. Catat ukuran layar, pemilih foto Android dan perangkat yang belum diuji.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-17 — Performa dan pengeditan lama

**P1** · Menilai kelancaran dalam sesi kerja nyata.

- **Prasyarat** — Catat perangkat, ruang bebas dan jam mulai.
- **Data uji** — Foto 12 MP dan maksimal 24 MP dalam batas aplikasi, lima foto batch.

1. Catat waktu impor pertama. Geser slider selama beberapa detik sambil mengamati pembaruan.
2. Selama sekitar 20 menit ulangi edit, mask, buka proyek dan ekspor batch.
3. Lepas slider, tunggu hasil akhir dan Saved locally, lalu muat ulang. Catat waktu dan gangguan.

**Hasil yang diharapkan** — Ada umpan balik selama geser panjang. Hasil stabil sama setelah muat ulang. Catat jeda, panas, penggunaan memori bila tersedia dan setiap kejadian macet.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-18 — Penanganan kesalahan dan perlindungan data

**P0** · Melindungi edit yang lebih baru dari draf lama dan masukan rusak.

- **Prasyarat** — Profil uji dengan cadangan terpisah. Jangan habiskan ruang perangkat.
- **Data uji** — Dua tab proyek salinan, file gambar rusak dan salinan arsip tidak valid.

1. Coba impor gambar dan arsip rusak. Buka kembali proyek valid.
2. Buka proyek yang sama di dua tab. Simpan Exposure 1,1 di tab pertama. Di tab lama coba simpan 0,5. Amankan salinan lokal sebelum membuka kembali.
3. Pada konflik unduh Download draft .beti dan impor sebagai salinan. Periksa kedua versi.

**Hasil yang diharapkan** — Kesalahan terlihat dan tidak merusak proyek valid. Edit 1,1 tetap tersimpan. Versi 0,5 dapat diperiksa terpisah tanpa pemulihan langsung yang menimpa versi baru.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## UAT-19 — Alur katalog Toko Kaleng Sumatera

**P1** · Menilai kelayakan satu katalog lengkap sebelum dipakai toko.

- **Prasyarat** — Gunakan salinan foto asli yang diizinkan dan template yang sudah diperiksa.
- **Data uji** — Kesepuluh warna, ukuran aktual, pasangan foto tertutup dan terbuka, kit dan palet toko.

1. Catat warna, ukuran asli dan jumlah target. Buat Cover dan Detail tiap produk dari sumber yang sesuai.
2. Unduh seluruh ZIP, cocokkan setiap pasangan dengan daftar, lalu tinjau sampel pada layar HP dan desktop.
3. Periksa keterbacaan font, warna asli, siluet, bayangan, posisi tutup dan kebersihan Detail. Cadangkan workspace. Catat koreksi per warna.

**Hasil yang diharapkan** — Setiap produk lengkap, akurat dan terbaca tanpa branding tambahan di Detail. Laporkan kekurangan foto sebagai BLOCKED untuk bagian terkait. Tidak ada unggahan ke toko.

- Hasil aktual — ____
- Status — **NOT TESTED** (PASS / FAIL / BLOCKED / NOT TESTED)
- Catatan atau bukti — ____

## Ringkasan penerimaan rilis

| PASS | FAIL | BLOCKED | NOT TESTED | Total |
|---:|---:|---:|---:|---:|
| 0 | 0 | 0 | 19 | 19 |

- Temuan P0 dan data yang terdampak — ____
- Temuan P1, pilihan font dan penilaian visual per produk — ____
- Perangkat, data atau alur yang belum teruji — ____
- Perbaikan dan kasus yang harus diulang — ____
- Tautan hasil tinjauan independen — ____
- Keputusan pemilik (belum diputuskan / perlu perbaikan / diterima dengan catatan / diterima) — **belum diputuskan**
- Nama pemilik dan tanggal — ____

Tinjau setiap kegagalan dan hambatan sebelum mengambil keputusan. Persetujuan UAT tidak otomatis mengizinkan penggabungan, publikasi atau deployment.

## Tambahan 10G

Pertahankan semua kasus di atas. Gunakan [lembar uji 10G](design/phase-10-implementation/OWNER_UAT_CHECKLIST.md) beserta [panduan 17 latihan](design/phase-10-implementation/PRODUCT_LEARNING.md) untuk jalur alat terbaru.
