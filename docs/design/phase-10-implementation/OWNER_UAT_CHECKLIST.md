# Uji penerimaan pemilik · 10G

Gunakan salinan foto yang diizinkan dan profil browser uji. Simpan cadangan di luar browser. Catat perangkat, versi browser, ukuran layar, skala OS dan zoom browser. Biarkan pengujian fisik kosong sampai pemilik mencobanya. Lampirkan bukti lokal tanpa menyertakan data pribadi ke GitHub.

[Semua kasus fungsional 09F.1](../../UAT_CHECKLIST.md) tetap berlaku. Gunakan [jalur terbaru](PRODUCT_LEARNING.md) jika nama menu berubah. Ulangi baris ini untuk setiap perangkat.

| Kasus | Prasyarat | Langkah | Harapan | Hasil aktual | Lulus/gagal | Catatan | Bukti |
|---|---|---|---|---|---|---|---|
| A Edit harian | JPG lokal | Edit photo, ubah Light dan Color, tunggu Saved locally, muat ulang | Edit bertahan, asli tetap utuh | | | | |
| B Preset | Proyek terbuka | Coba tiga preset, Revert, Escape lalu terapkan satu dan Undo | Pratinjau sementara dan Undo sekali | | | | |
| C Cover asli | Foto kaleng champagne reflektif 15 × 5 cm | Product Studio, pilih Cover, isi nama, diameter dan tinggi. Periksa cleanup mati lalu bandingkan salinan dengan cleanup hidup | Teks terbaca, pantulan silver dan bayangan tidak rusak pada hasil pilihan | | | | |
| D Detail asli | Foto kedua | Pilih Clean Detail dan ekspor JPG | Persegi, proporsi benar, tanpa teks dan watermark tak diinginkan | | | | |
| E1 Varian | Gold, Red, Orange, Green, Champagne, Raspberry, Tosca, Sage, Burgundy, Violet | Tambahkan ke Batch, isi diameter × tinggi 15 × 5, 15 × 9, 10 × 5 atau 7 × 5 cm sesuai produk. Hapus baris tengah dan tambah nama berulang | Nama, ukuran dan warna mengikuti foto | | | | |
| E2 ZIP | Antrean E1 | Ganti Cover ke Detail lalu kembali. Batalkan proses, coba lagi lalu buka seluruh ZIP | Tidak ada unduhan saat batal. Jumlah, penamaan dan gambar benar | | | | |
| F Resep | Nilai kontras sudah berubah | Tempel Exposure: +0.30. Coba input rusak, Merge dan Replace pada salinan | Input rusak ditolak. Hanya Merge mempertahankan kontras lama | | | | |
| G Masking | Foto dengan bagian gelap | Buat Brush, Linear, Radial, Color Range dan Luminance Range. Periksa overlay saat Fit dan 1:1 | Posisi sesuai, alat tampil sesuai masker | | | | |
| H Retouch | Foto bernoda | Heal lalu Clone di Fit dan 1:1. Pindah panel, kembali, Undo | Sumber dan sasaran tepat, Undo dapat mengembalikan | | | | |
| I Pemulihan | Profil uji terisolasi yang bisa menyimulasikan gagal simpan | Saat Not saved, interupsi tab uji dan buka kembali. Unduh draf lalu pulihkan jika aman | Tidak ada penimpaan otomatis saat konflik | | | | |
| J Cadangan | Workspace uji, satu .beti dan JSON preset | Ekspor lalu impor di profil kedua. Coba Preserve dan batalkan Replace. Uji Replace terkonfirmasi hanya pada salinan | Cadangan lengkap menjaga aset, pembatalan aman | | | | |
| K Merek | Logo transparan | Brand Kit, cek 500/600/700, tanggal, jarak dan opacity lalu unduh | Logo tidak terdistorsi dan hasil sesuai preview | | | | |
| L Original | Foto 6000 × 4000 tanpa crop atau frame | Export → Original resolution → Download. Periksa dimensi dan waktu | JPEG 6000 × 4000 dapat dibuka | | | | |
| M Marketplace | Foto 1600 × 2400 | Bandingkan 1080 tanpa frame dengan ZIP profil marketplace | 720 × 1080 dan profil persegi sesuai dimensi pilihan | | | | |
| N Keyboard | Tanpa mouse | Tab, Shift+Tab, Enter, panah dan Escape dalam dialog. Uji konflik pintasan di Help | Fokus terlihat, terkunci dalam dialog dan kembali saat ditutup | | | | |
| O Laptop | Layar fisik | Ulangi A, C, E dan M pada 80/100/125/150% zoom | Aksi utama dapat dijangkau, tanpa teks penting terpotong | | | | |
| P DPI tinggi | Layar fisik DPI tinggi bila tersedia | Bandingkan 1:1, pan dan Retouch pada skala OS berbeda | Piksel dan sasaran tetap selaras | | | | |
| Q Android | HP dan browser asli | Uji pilih foto, pembatalan, pinch, instalasi, buka offline dan Share bila tersedia | Tidak ada proyek ganda. Catat penyedia galeri dan dukungan native | | | | |
