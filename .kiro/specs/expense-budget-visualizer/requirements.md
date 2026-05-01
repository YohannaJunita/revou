# Dokumen Persyaratan (Requirements Document)

## Pendahuluan

Expense & Budget Visualizer adalah aplikasi web berbasis browser yang memungkinkan pengguna mencatat, mengelola, dan memvisualisasikan pengeluaran pribadi mereka. Aplikasi ini dibangun menggunakan HTML5, CSS3, dan Vanilla JavaScript murni, dengan Chart.js sebagai satu-satunya library eksternal untuk visualisasi grafik. Semua data disimpan secara lokal di browser menggunakan Local Storage API sehingga tidak memerlukan koneksi server.

Aplikasi ini dirancang agar responsif, ringan, dan mudah digunakan di perangkat desktop maupun mobile.

---

## Glosarium

- **Aplikasi**: Expense & Budget Visualizer secara keseluruhan.
- **Pengguna**: Individu yang menggunakan Aplikasi melalui browser.
- **Transaksi**: Satu catatan pengeluaran yang terdiri dari nama item, jumlah, dan kategori.
- **Kategori**: Pengelompokan transaksi berdasarkan jenis pengeluaran (contoh: Makanan, Transportasi, Hiburan).
- **Kategori_Bawaan**: Kategori yang tersedia secara default: Food (Makanan), Transport (Transportasi), Fun (Hiburan).
- **Kategori_Kustom**: Kategori tambahan yang dibuat oleh Pengguna.
- **Saldo_Total**: Jumlah akumulasi seluruh pengeluaran yang tercatat.
- **Form_Input**: Antarmuka formulir untuk memasukkan data Transaksi baru.
- **Daftar_Transaksi**: Komponen antarmuka yang menampilkan seluruh Transaksi yang tersimpan.
- **Pie_Chart**: Grafik lingkaran yang menampilkan distribusi pengeluaran per Kategori menggunakan Chart.js.
- **Local_Storage**: Browser Local Storage API yang digunakan untuk menyimpan data Transaksi secara persisten di sisi klien.
- **Validator**: Komponen logika yang memverifikasi keabsahan data masukan dari Form_Input.
- **Tema**: Tampilan visual Aplikasi, terdiri dari mode terang (light) dan mode gelap (dark).
- **Batas_Pengeluaran**: Nilai ambang batas jumlah pengeluaran yang ditetapkan sebagai acuan peringatan visual.

---

## Persyaratan

### Persyaratan 1: Pencatatan Transaksi Pengeluaran

**User Story:** Sebagai Pengguna, saya ingin mengisi formulir untuk mencatat pengeluaran saya, sehingga saya dapat menyimpan riwayat transaksi secara terstruktur.

#### Kriteria Penerimaan

1. THE Form_Input SHALL menampilkan field Nama Item, Jumlah (Amount), dan Kategori kepada Pengguna.
2. WHEN Pengguna menekan tombol simpan, THE Validator SHALL memeriksa bahwa field Nama Item, Jumlah, dan Kategori tidak kosong.
3. IF field Nama Item, Jumlah, atau Kategori kosong saat tombol simpan ditekan, THEN THE Validator SHALL menampilkan pesan kesalahan yang menjelaskan field mana yang belum diisi.
4. WHEN Pengguna mengisi field Jumlah, THE Validator SHALL memastikan nilai yang dimasukkan adalah angka positif lebih besar dari nol.
5. IF Pengguna memasukkan nilai non-angka atau angka negatif pada field Jumlah, THEN THE Validator SHALL menampilkan pesan kesalahan yang menyatakan bahwa jumlah harus berupa angka positif.
6. WHEN semua field terisi dengan valid dan Pengguna menekan tombol simpan, THE Aplikasi SHALL menyimpan Transaksi baru ke Local_Storage.
7. WHEN Transaksi berhasil disimpan, THE Form_Input SHALL mengosongkan semua field secara otomatis.

---

### Persyaratan 2: Pengelolaan Daftar Transaksi

**User Story:** Sebagai Pengguna, saya ingin melihat dan menghapus transaksi yang sudah dicatat, sehingga saya dapat mengelola riwayat pengeluaran saya.

#### Kriteria Penerimaan

1. THE Daftar_Transaksi SHALL menampilkan seluruh Transaksi yang tersimpan di Local_Storage, termasuk nama item, jumlah, dan kategori setiap Transaksi.
2. WHEN jumlah Transaksi melebihi kapasitas tampilan layar, THE Daftar_Transaksi SHALL dapat di-scroll oleh Pengguna untuk melihat seluruh Transaksi.
3. THE Daftar_Transaksi SHALL menampilkan tombol hapus pada setiap item Transaksi.
4. WHEN Pengguna menekan tombol hapus pada sebuah Transaksi, THE Aplikasi SHALL menghapus Transaksi tersebut dari Local_Storage.
5. WHEN sebuah Transaksi dihapus, THE Daftar_Transaksi SHALL memperbarui tampilan secara otomatis tanpa memuat ulang halaman.
6. WHEN Local_Storage tidak mengandung Transaksi, THE Daftar_Transaksi SHALL menampilkan pesan yang menyatakan bahwa belum ada transaksi yang dicatat.

---

### Persyaratan 3: Tampilan Saldo Total

**User Story:** Sebagai Pengguna, saya ingin melihat total pengeluaran saya secara langsung, sehingga saya dapat memantau akumulasi pengeluaran dengan cepat.

#### Kriteria Penerimaan

1. THE Aplikasi SHALL menampilkan Saldo_Total di bagian atas halaman yang terlihat tanpa perlu menggulir.
2. WHEN sebuah Transaksi baru berhasil disimpan, THE Aplikasi SHALL memperbarui nilai Saldo_Total secara otomatis.
3. WHEN sebuah Transaksi dihapus, THE Aplikasi SHALL memperbarui nilai Saldo_Total secara otomatis.
4. THE Aplikasi SHALL menghitung Saldo_Total sebagai jumlah dari nilai Jumlah seluruh Transaksi yang tersimpan di Local_Storage.
5. WHEN Local_Storage tidak mengandung Transaksi, THE Aplikasi SHALL menampilkan Saldo_Total sebagai nol.

---

### Persyaratan 4: Visualisasi Grafik Pengeluaran

**User Story:** Sebagai Pengguna, saya ingin melihat distribusi pengeluaran saya dalam bentuk grafik, sehingga saya dapat memahami pola pengeluaran per kategori secara visual.

#### Kriteria Penerimaan

1. THE Aplikasi SHALL menampilkan Pie_Chart yang merepresentasikan distribusi total pengeluaran per Kategori.
2. THE Pie_Chart SHALL menggunakan library Chart.js untuk merender grafik.
3. WHEN sebuah Transaksi baru berhasil disimpan, THE Pie_Chart SHALL memperbarui tampilannya secara otomatis untuk mencerminkan data terbaru.
4. WHEN sebuah Transaksi dihapus, THE Pie_Chart SHALL memperbarui tampilannya secara otomatis untuk mencerminkan data terbaru.
5. THE Pie_Chart SHALL menampilkan label nama Kategori dan persentase kontribusi setiap Kategori terhadap total pengeluaran.
6. WHEN Local_Storage tidak mengandung Transaksi, THE Pie_Chart SHALL menampilkan kondisi kosong atau pesan yang menyatakan belum ada data untuk ditampilkan.

---

### Persyaratan 5: Persistensi Data dengan Local Storage

**User Story:** Sebagai Pengguna, saya ingin data pengeluaran saya tetap tersimpan setelah menutup browser, sehingga saya tidak kehilangan riwayat transaksi.

#### Kriteria Penerimaan

1. WHEN Pengguna menutup dan membuka kembali Aplikasi di browser yang sama, THE Aplikasi SHALL memuat seluruh Transaksi yang sebelumnya tersimpan dari Local_Storage.
2. THE Aplikasi SHALL menyimpan seluruh data Transaksi dalam format JSON di Local_Storage.
3. WHEN Aplikasi dimuat, THE Aplikasi SHALL membaca data dari Local_Storage dan menampilkan Daftar_Transaksi, Saldo_Total, dan Pie_Chart berdasarkan data yang tersimpan.
4. IF Local_Storage tidak tersedia di browser Pengguna, THEN THE Aplikasi SHALL menampilkan pesan yang menyatakan bahwa fitur penyimpanan tidak didukung oleh browser tersebut.

---

### Persyaratan 6: Kategori Kustom

**User Story:** Sebagai Pengguna, saya ingin menambahkan kategori pengeluaran sendiri, sehingga saya dapat menyesuaikan pengelompokan transaksi sesuai kebutuhan saya.

#### Kriteria Penerimaan

1. THE Aplikasi SHALL menyediakan antarmuka bagi Pengguna untuk menambahkan Kategori_Kustom baru.
2. WHEN Pengguna menambahkan Kategori_Kustom, THE Validator SHALL memastikan nama kategori tidak kosong dan belum ada dalam daftar Kategori yang tersimpan.
3. IF nama Kategori_Kustom yang dimasukkan sudah ada atau kosong, THEN THE Validator SHALL menampilkan pesan kesalahan yang sesuai.
4. WHEN Kategori_Kustom berhasil ditambahkan, THE Aplikasi SHALL menyimpan Kategori_Kustom tersebut ke Local_Storage dan menampilkannya sebagai pilihan di Form_Input.
5. THE Aplikasi SHALL memuat Kategori_Kustom yang tersimpan dari Local_Storage setiap kali Aplikasi dibuka.

---

### Persyaratan 7: Mode Gelap dan Mode Terang

**User Story:** Sebagai Pengguna, saya ingin dapat mengganti tema tampilan antara mode terang dan mode gelap, sehingga saya dapat menggunakan Aplikasi dengan nyaman di berbagai kondisi pencahayaan.

#### Kriteria Penerimaan

1. THE Aplikasi SHALL menyediakan tombol toggle untuk beralih antara Tema mode terang dan mode gelap.
2. WHEN Pengguna menekan tombol toggle Tema, THE Aplikasi SHALL mengganti Tema yang aktif secara instan tanpa memuat ulang halaman.
3. WHEN Pengguna mengganti Tema, THE Aplikasi SHALL menyimpan preferensi Tema ke Local_Storage.
4. WHEN Aplikasi dimuat, THE Aplikasi SHALL membaca preferensi Tema dari Local_Storage dan menerapkan Tema yang sesuai secara otomatis.
5. WHEN Local_Storage tidak mengandung preferensi Tema, THE Aplikasi SHALL menerapkan Tema mode terang sebagai default.

---

### Persyaratan 8: Peringatan Batas Pengeluaran

**User Story:** Sebagai Pengguna, saya ingin mendapatkan peringatan visual ketika total pengeluaran saya melebihi batas tertentu, sehingga saya dapat mengontrol pengeluaran saya.

#### Kriteria Penerimaan

1. THE Aplikasi SHALL menyediakan antarmuka bagi Pengguna untuk menetapkan nilai Batas_Pengeluaran.
2. WHEN Pengguna menetapkan Batas_Pengeluaran, THE Aplikasi SHALL menyimpan nilai tersebut ke Local_Storage.
3. WHILE Saldo_Total melebihi Batas_Pengeluaran yang ditetapkan, THE Aplikasi SHALL menampilkan peringatan visual yang jelas kepada Pengguna.
4. WHEN Saldo_Total kembali berada di bawah atau sama dengan Batas_Pengeluaran, THE Aplikasi SHALL menyembunyikan peringatan visual tersebut secara otomatis.
5. WHEN Aplikasi dimuat dan Batas_Pengeluaran tersimpan di Local_Storage, THE Aplikasi SHALL memeriksa kondisi peringatan dan menampilkan atau menyembunyikan peringatan sesuai kondisi Saldo_Total saat itu.
6. WHEN Batas_Pengeluaran belum ditetapkan oleh Pengguna, THE Aplikasi SHALL tidak menampilkan peringatan apapun.

---

### Persyaratan 9: Tampilan Responsif dan Aksesibel

**User Story:** Sebagai Pengguna, saya ingin Aplikasi dapat digunakan dengan nyaman di perangkat mobile maupun desktop, sehingga saya dapat mencatat pengeluaran kapan saja dan di mana saja.

#### Kriteria Penerimaan

1. THE Aplikasi SHALL menyesuaikan tata letak antarmuka secara otomatis berdasarkan lebar layar perangkat Pengguna.
2. WHEN lebar layar perangkat kurang dari 768 piksel, THE Aplikasi SHALL menampilkan tata letak satu kolom yang optimal untuk layar mobile.
3. THE Aplikasi SHALL memastikan seluruh elemen interaktif (tombol, field input, dropdown) dapat diakses dan digunakan dengan sentuhan jari pada perangkat layar sentuh.
4. THE Aplikasi SHALL menggunakan elemen HTML semantik yang sesuai untuk mendukung aksesibilitas dasar bagi pengguna dengan kebutuhan khusus.
5. THE Aplikasi SHALL memastikan kontras warna antara teks dan latar belakang memenuhi rasio kontras minimum 4.5:1 pada kedua Tema (mode terang dan mode gelap).
