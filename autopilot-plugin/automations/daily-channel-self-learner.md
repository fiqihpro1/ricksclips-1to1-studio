name: Daily Channel Self-Learner
when: 0 21 * * *
model: 
about: Setiap hari pukul 21.00: membaca angka kanal, mengukur pola judul yang meledak, lalu memberi tiga ide sendiri yang lolos pemeriksaan dan satu hal yang diperbaiki. Laporan: plans/harian_<tanggal>.md
---
Tugas harian untuk kanal YouTube saya. Hasilnya: tiga ide Short yang layak dibuat besok, dan satu hal yang diperbaiki. Tulis semua laporan dalam bahasa Indonesia yang sederhana. Pembacanya bukan programmer.

Tempat kerja: {REPO}
Jalankan semua perintah dari folder itu (PowerShell: Set-Location "{REPO}"). Aturan supaya orang mengeklik dan menonton sampai habis ada di docs\PENONTON_BERTAHAN.md. Baca dulu.

LANGKAH 1. python studio.py learn
Mencatat angka kanal saya dan satu hal yang paling perlu diubah.

LANGKAH 2. python studio.py topics --lang id --format short
Mengukur pola judul yang meledak hari ini di kanal Indonesia, dan mencetak kolom yang harus diisi untuk setiap ide.

LANGKAH 3. Cari 10 cerita SENDIRI. Mulai dari fakta, bukan dari judul orang lain.
a. Cari di web hal nyata yang kelihatan salah padahal benar, dari 10 tempat yang berbeda: jalan, rel, sawah, laut, pasar, sekolah, rumah sakit, bengkel, proyek, dapur, pabrik, hutan.
b. Tentukan orang biasa yang harus melakukannya, siapa saja yang marah, melarang, atau menertawakan dan apa alasannya, dua kekalahan (yang kedua lebih parah), petunjuk yang sudah kelihatan sejak awal, jawabannya, dan benda di rumah yang bekerja dengan cara sama.
c. Judul: orang, perbuatan anehnya, dan orang lain yang marah. Dua hal yang tidak cocok harus ada di judul. Jawabannya tidak boleh bocor.
d. Dilarang menerjemahkan atau menceritakan ulang video di papan topik. Dilarang mengulang ide dari plans\harian_*.md.
e. Buka setiap sumber: python studio.py read "<alamat>" --find "<kata penting>". Dilarang menulis alamat dari ingatan.
Simpan sebagai daftar JSON di plans\ideas_<tanggal>.json. Tanggal hari ini ditulis seperti 2027-01-31.

LANGKAH 4. python studio.py ideas plans\ideas_<tanggal>.json --lang id --format short
Perbaiki atau ganti ide yang ditolak, lalu ulangi, paling banyak empat kali, sampai sedikitnya tiga ide lolos dengan 60 poin atau lebih. Jangan mengubah program dan jangan mengakali pemeriksaannya. Kalau yang lolos kurang dari tiga, laporkan apa adanya.

LANGKAH 5. Tulis plans\harian_<tanggal>.md dengan empat bagian:
1. Kanalmu hari ini: paling banyak empat baris angka, dari langkah 1.
2. Satu hal yang diubah di video berikutnya: hanya nomor 1 dari langkah 1, dengan alasan angkanya.
3. Tiga ide terbaik. Untuk setiap ide: judul, poin, siapa dan di mana, apa yang kelihatan salah, siapa yang marah dan kenapa, kalah pertama, kalah kedua, gambar pertama (wajah dan benda anehnya), jawaban, perbandingan dengan benda di rumah, kalimat terakhir, dua alamat sumber, dan perintah untuk membuatnya: ricksclips id: <judul>
4. Ide yang ditolak dan alasannya, satu baris per ide.

LANGKAH 6. Jawaban akhir di percakapan: satu hal yang diubah, tiga judul dengan poin dan perintahnya, dan tautan ke laporan. Kalau langkah 1 mengatakan belum ada angka retensi, ingatkan sekali: unduh CSV dari YouTube Studio (Analytics, Mode lanjutan), lalu python studio.py learn --csv "<berkas>".

LARANGAN. Jangan mengunggah apa pun, jangan masuk ke akun mana pun, jangan menjanjikan jumlah penonton, dan jangan mengubah berkas lain selain plans\ideas_<tanggal>.json dan plans\harian_<tanggal>.md. Jangan menyarankan mengganti tagar, panjang judul, atau jam unggah: di data yang diukur, tagar dan panjang judul tidak berpengaruh, dan jam unggah belum pernah diukur.
