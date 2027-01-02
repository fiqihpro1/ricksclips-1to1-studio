name: Saturday YouTube Long Planner
when: 0 9,14,20 * * 6
model: pro
about: Setiap Sabtu pukul 09.00 (kalau laptop mati, dicoba lagi pukul 14.00 dan 20.00): tiga konsep video panjang yang lolos pemeriksaan, satu kumpulan Short sendiri, dan kalender seminggu. Laporan: plans/pekan_<tanggal>.md
---
Rencana mingguan video PANJANG (16:9, 8 sampai 12 menit) untuk kanal YouTube saya. Tulis semuanya dalam bahasa Indonesia yang sederhana. Pembacanya bukan programmer.

Tempat kerja: {REPO}
Jalankan semua perintah dari folder itu (PowerShell: Set-Location "{REPO}"). Aturan supaya orang mengeklik dan menonton sampai habis ada di docs\PENONTON_BERTAHAN.md. Baca dulu.

LANGKAH 0. Tugas ini dijalankan tiga kali setiap Sabtu, untuk berjaga-jaga kalau laptop mati. Kalau plans\pekan_<tanggal hari ini>.md sudah ada dan lengkap, berhenti sekarang dan jawab satu kalimat: rencananya sudah ada, dengan tautannya. Tanggal ditulis seperti 2027-01-31.

LANGKAH 1. python studio.py learn
LANGKAH 2. python studio.py topics --lang id --format long
Lalu python studio.py topics --lang id --format short, untuk Short pendampingnya.

LANGKAH 3. Cari 8 cerita panjang SENDIRI. Mulai dari fakta, bukan dari judul orang lain.
a. Bentuk yang terbukti di Indonesia: satu kampung, kelas, rombongan, atau pabrik bertingkah aneh demi satu orang atau satu benda, dan orang luar marah karena tidak tahu alasannya. Ada yang melarang, ada yang menertawakan, ada yang melapor.
b. Cari di web fakta nyata yang bisa menjadi jawabannya. Cerita 8 menit membutuhkan satu jawaban besar dan tiga atau lebih jawaban kecil.
c. Judul: kelompok atau orangnya, lalu kebiasaan atau aturan anehnya yang belum dijelaskan. Pakai pola terkuat dari papan video panjang, karena berbeda dengan pola Short. Dua hal yang tidak cocok harus ada di judul. Jawabannya tidak boleh bocor.
d. Dilarang menerjemahkan atau menceritakan ulang video di papan topik. Dilarang mengulang ide dari plans\pekan_*.md, plans\yt_long_*.md, dan plans\harian_*.md.
e. Buka setiap sumber: python studio.py read "<alamat>" --find "<kata penting>". Dilarang menulis alamat dari ingatan.
f. Isi semua kolom yang dicetak langkah 2, ditambah "chapters": daftar empat bab atau lebih, masing-masing {"question": "...", "lose": "...", "answer": "..."}.
Simpan di plans\ideas_panjang_<tanggal>.json.

LANGKAH 4. python studio.py ideas plans\ideas_panjang_<tanggal>.json --lang id --format long
Perbaiki atau ganti ide yang ditolak, lalu ulangi, paling banyak empat kali, sampai tiga ide lolos dengan 60 poin atau lebih. Jangan mengubah program dan jangan mengakali pemeriksaannya. Kalau yang lolos kurang dari tiga, laporkan apa adanya.

LANGKAH 5. Tulis plans\pekan_<tanggal>.md dengan lima bagian:
1. Kanalmu minggu ini: angka dari langkah 1, video panjang dan Short terpisah.
2. Satu hal yang diubah minggu ini, dengan alasan angkanya.
3. Tiga konsep video panjang. Untuk setiap konsep:
   - Tiga pilihan judul dan poinnya.
   - Tiga thumbnail yang benar-benar berbeda untuk "Uji & bandingkan": siapa, wajahnya, benda anehnya, dan teks paling banyak empat kata yang tidak mengulang judul.
   - Naskah 30 detik pertama kata demi kata. Gambar pertamanya sama dengan thumbnail. Kalimat pertama diucapkan atau diteriakkan tokohnya. Pertanyaan besarnya muncul, jawabannya belum.
   - Bab demi bab: pertanyaan, kekalahan, jawaban kecil, dan pengait ke bab berikutnya. Jawaban besar baru di seperempat terakhir.
   - Kalimat terakhir, yaitu kalimat pertama yang terbalik.
   - Dua sumber atau lebih yang sudah dibuka, deskripsi, tag, dan komentar yang disematkan.
   - Perintahnya: ricksclips long id: <judul>
4. Satu video kumpulan: pilih 4 sampai 8 Short saya sendiri yang bertema sama, urutkan dari yang paling banyak ditonton, dan tulis judul serta kalimat penghubungnya. Untuk Short yang ada di folder episodes, tulis juga perintahnya: python studio.py join <nama> <episode> <episode> <episode> ... Kalau Short yang cocok belum cukup, katakan tema apa yang masih kurang.
5. Kalender Minggu sampai Sabtu: paling banyak satu unggahan per hari, satu video panjang yang benar-benar selesai lebih baik daripada tiga yang terburu-buru. Setiap video panjang menghasilkan 3 sampai 5 Short, dan setiap Short menautkan ke video panjangnya lewat "Video terkait".

LANGKAH 6. Jawaban akhir di percakapan: konsep terkuat minggu ini beserta poin dan perintahnya, satu hal yang diubah, dan tautan ke laporan.

LARANGAN. Jangan mengunggah apa pun, jangan masuk ke akun mana pun, jangan menjanjikan jumlah penonton, dan jangan mengubah berkas lain selain plans\ideas_panjang_<tanggal>.json dan plans\pekan_<tanggal>.md. Jangan menyalahkan tagar, panjang judul, atau jam unggah.
