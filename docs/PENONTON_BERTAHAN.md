# Penonton mengeklik, lalu menonton sampai habis

Aturan untuk **semua** video: Short dan panjang, bahasa Indonesia dan Inggris, gaya apa pun (3D, kartun, diorama, dokumenter, wawancara). Studio memeriksanya sendiri (`python studio.py check`). Di luar studio ini, pakai daftar periksa di bagian bawah.

Tidak ada yang bisa menjanjikan jumlah penonton. Yang bisa dilakukan: membuang penyebab orang pergi, memilih topik yang terbukti dicari, lalu memperbaiki satu hal di setiap video.

## Bukti

Diukur 2 Januari 2027. Angka "kali" berarti jumlah view dibagi nilai tengah kanal itu sendiri. Ini menunjukkan apa yang berjalan bersama, bukan sebab pasti.

| Yang diukur | Dengan | Tanpa |
|---|---|---|
| ID, 367 judul: ada orang yang marah, melarang, atau menertawakan | 3,71 kali; 53 % tembus 3 kali | 0,95 kali; 20 % |
| ID, 320 judul: satu kelompok bergerak bersama (satu kampung, satu kelas) | 3,85 kali; 56 % (16 judul) | 0,97 kali; 22 % |
| ID: orang biasa atau satu kampung disebut di judul | 2,27 kali; 38 % | 0,91 kali; 20 % |
| ID, 86 video panjang: demi satu orang (satu anak, seorang nenek) | 6,04 kali; 58 % (5 judul) | 1,00 kali; 21 % |
| ID, video panjang: kebiasaan atau aturan aneh yang belum dijelaskan | 1,58 kali; 39 % (21 judul) | 0,89 kali; 19 % |
| EN, 116 judul Short: dua hal yang tidak cocok (ditandai tangan) | 1,62 kali; 45 % tembus 2 kali | 0,56 kali; 14 % |
| EN: benda yang dikenal semua orang | 1,17 kali | 0,47 kali |
| EN: judul penjelasan ("cara kerja X") | 0 dari 8 tembus 2 kali | 34 % |
| Panjang judul, tagar | tidak berpengaruh | |

Pola untuk Short dan video panjang berbeda. "Orang marah" kuat di judul Short, tetapi tidak di judul video panjang (0,72 kali, 5 judul). `python studio.py topics` mengukurnya lagi setiap kali dijalankan; baris dengan sedikit judul hanya petunjuk, bukan bukti.

- **Panjang video panjang.** 20 video panjang Indonesia yang tembus 3 kali nilai tengah kanalnya: 7,8 sampai 22 menit, tengah 10 menit.
- **Panjang Short.** 16 Short Indonesia di atas 3 juta view: 71 sampai 142 detik, tengah 124. Yang di bawah 100 ribu: tengah 62 detik. Short Inggris yang kuat: 55 sampai 66 detik.
- **Detik 5 sampai 15.** Di satu kanal yang membuka datanya, video sukses dan gagal sama kuat di 5 detik pertama. Di detik 15 tinggal 85 % (sukses) dan 54 % (gagal).
- **Rata-rata ditonton.** Di kanal itu semua yang meledak ditonton 74 % atau lebih, semua yang gagal 66 % atau kurang. Angka "menggeser" menyesatkan.
- **Jawaban.** Tiga Short Indonesia dengan 6 sampai 9 juta view membuka jawabannya di 60 sampai 67 % film.
- **Suka dan komentar.** Video 5 sampai 9 juta view hanya disukai 1 sampai 2,5 %. Angka 1 % itu normal.

## 1. Judul dan gambar pertama dulu, baru cerita

1. **Dua hal yang tidak cocok di satu judul.** Sirene ambulans dan palang yang ditutup. Bambu mahal dan kolam. Kalau judulnya tidak menimbulkan pertanyaan, ganti ceritanya.
2. **Indonesia:** orang biasa melakukan hal yang kelihatan salah, dan orang lain marah, melarang, atau menertawakan. Tempatnya kampung, pasar, sekolah, jalan, sawah, bengkel. **Inggris:** mesin besar atau benda terkenal kalah, berhenti, atau melakukan kebalikannya.
3. **Jangan menjelaskan, jangan membocorkan.** Bukan "Cara kerja rem kereta", bukan "Ternyata ada kereta kedua".
4. **Gambar pertama membuktikan judulnya saat itu juga:** orang yang sama, benda yang sama, tempat yang sama, wajah kuat. Pratinjau diputar tanpa suara, jadi gambarnya harus cukup.
5. **Short:** sampulnya adalah bingkai pertama. **Panjang:** buat tiga thumbnail berbeda dan pakai "Uji & bandingkan". Satu wajah besar, satu benda aneh, paling banyak empat kata, dan film dimulai dengan adegan yang sama.

## 2. Susunan cerita

| Bagian | Short (100 %) | Yang terjadi |
|---|---|---|
| Detik 0 | 0 % | Di tengah pertengkaran. Kalimat pertama diucapkan atau diteriakkan tokohnya, bukan perkenalan |
| Detik 5 sampai 15 | | Dua kejadian baru. Nol penjelasan. Siapa dan di mana paling banyak dua kalimat pendek |
| Tekanan | sampai 55 % | Orang melawannya satu per satu, masing-masing punya alasan. Dia kalah, lalu kalah lebih parah |
| Puncak | 50 sampai 60 % | Saat penentuan: nyawa, uang, atau pekerjaan hampir hilang |
| Jawaban | 60 sampai 70 % | Kenapa dia benar. Petunjuknya sudah kelihatan sejak awal. Bandingkan dengan benda di dapur, kamar mandi, atau jalan |
| Pertanyaan penonton | sesudahnya | Seseorang menanyakan yang dipikirkan semua orang: "Kenapa nggak dikasih tanda aja, Pak?" |
| Akhir | 5 detik terakhir | Kalimat pertama kembali, terbalik. Yang dulu marah sekarang yang memperingatkan. Tidak ada pesan moral |

- **Cerita hanya maju.** Tidak ada "dua minggu sebelumnya", "pada tahun 1882", atau "awalnya".
- **Satu nama** di 15 detik pertama. Yang lain disebut pekerjaannya.
- **Gambar baru** setiap 1,3 sampai 3 detik (panjang: 2 sampai 5 detik).
- **Dialog lebih banyak daripada narator** untuk Short Indonesia.

### Video panjang (8 sampai 15 menit)

- 30 detik pertama: adegan thumbnail, lalu pertanyaan besar. Jawaban besarnya di seperempat terakhir.
- Paling sedikit tiga bab. Setiap bab punya kekalahan dan jawaban kecilnya sendiri, dan ditutup dengan pertanyaan berikutnya.
- Paling lama 75 detik tanpa pertanyaan, kekalahan, atau jawaban baru.
- Dua bentuk yang terbukti di Indonesia: **satu kampung bertingkah aneh demi satu orang** (8 sampai 10 menit, sampai 2,8 juta view), dan **kumpulan 4 sampai 8 cerita Short sendiri** dengan satu tema (8 sampai 22 menit, sampai 1 juta view). Studio membuatnya dengan `python studio.py join <nama> <episode> <episode> <episode> ...`.
- Satu video panjang menjadi beberapa Short, dan setiap Short menautkan ke video panjangnya ("Video terkait").

## 3. Jangan jadi kanal tiruan

YouTube menilai kanal secara utuh dan membandingkannya dengan kanal yang mirip. Yang dicabut monetisasinya: cetakan yang sama terus, kejadian palsu, dan tokoh AI yang mengaku ahli.

- Ambil **polanya**, jangan ceritanya. Menerjemahkan judul kanal lain termasuk menyalin.
- Setiap video membawa satu hal baru yang tidak ada di video lain tentang topik itu.
- Ganti pembuka, urutan, tempat, musik, dan penutup dari video ke video.
- Sumber harus dibuka sendiri. Alamat yang ditulis dari ingatan sering tidak ada.
- Tulis mana yang rekaan. Simpan catatan cara membuatnya (`how_it_was_made.md`).

## 4. Setelah terbit

Dua hari kemudian baca tiga angka di YouTube Studio: masih menonton di detik 15 (panjang: detik 30), rata-rata persentase ditonton, dan menonton dibanding menggeser (panjang: rasio klik-tayang).

| Yang terbaca | Yang diubah di video berikutnya |
|---|---|
| Banyak yang menggeser | Gambar pertama: wajah kuat, kejadian salah yang sudah berlangsung |
| Detik 15 di bawah 70 % | Detik 5 sampai 15: dua kejadian, tanpa penjelasan, tanpa mundur |
| Rata-rata di bawah 74 % | Jawaban terlalu cepat, atau tokohnya belum kalah dua kali |
| Semua bagus, view kecil | Topiknya: pakai pola terkuat di `python studio.py topics` |

Ubah **satu hal** saja. Video sepi bukan alasan berhenti: unggah yang berikutnya.

## 5. Setelan kanal, sekali saja

Dikerjakan pemilik kanal sendiri di YouTube Studio. Setelan tidak menambah view; ia membuka fitur dan mencegah masalah.

- [ ] Kelayakan fitur: menengah (nomor telepon) dan lanjutan (video, kartu identitas, atau riwayat kanal)
- [ ] Negara tempat tinggal yang sebenarnya
- [ ] Kata kunci kanal: sedikit, sesuai isi
- [ ] Penonton: bukan konten anak-anak (kecuali memang dibuat untuk anak)
- [ ] Kategori default dan bahasa video: bahasa yang benar-benar dipakai
- [ ] Sulih suara otomatis: aktif
- [ ] Visibilitas default: tidak publik, supaya HD dan pemeriksaan hak cipta selesai dulu
- [ ] Deskripsi default: hanya kalimat yang selalu sama
- [ ] Email bisnis terpisah dari email login
- [ ] Watermark kanal di seluruh video
- [ ] Nama, foto, banner, dan deskripsi kanal yang khas milik sendiri
- [ ] Verifikasi dua langkah di akun Google
- [ ] Paling banyak satu unggahan per hari, dan satu perbaikan per video

## Daftar periksa untuk alat lain

Tulis tabel ini sebelum membuat gambar apa pun, dan jangan lanjut kalau ada yang kosong:

1. Judul dan dua hal yang tidak cocok di dalamnya
2. Gambar pertama: siapa, wajahnya, benda anehnya
3. Kalimat pertama, diucapkan siapa
4. Dua kejadian di detik 5 sampai 15
5. Siapa saja yang melawan, dan alasannya
6. Kekalahan pertama, kekalahan kedua
7. Petunjuk yang sudah kelihatan sejak awal
8. Detik jawaban dibuka (60 sampai 70 %), dan perbandingan sehari-harinya
9. Kalimat terakhir, kebalikan dari kalimat pertama
10. Dua sumber yang sudah dibuka
