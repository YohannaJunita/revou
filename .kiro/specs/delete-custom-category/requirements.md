# Requirements Document

## Introduction

Fitur **Delete Custom Category** menambahkan kemampuan bagi pengguna untuk menghapus kategori kustom yang telah mereka buat di aplikasi Expense & Budget Visualizer. Fitur ini mencakup tombol hapus yang muncul saat hover, dialog konfirmasi untuk mencegah penghapusan tidak sengaja, logika migrasi transaksi yang terdampak ke kategori "Lainnya", toast notification dengan opsi undo, serta visual yang konsisten dengan design system Glassmorphism + Soft UI yang sudah ada.

Kategori bawaan (`DEFAULT_CATEGORIES`: Food, Transport, Fun) tidak dapat dihapus. Hanya kategori yang tersimpan di `AppState.categories` (custom categories) yang dapat dihapus.

---

## Glossary

- **Category_Manager**: Modul/bagian aplikasi yang mengelola daftar kategori kustom, termasuk penambahan dan penghapusan.
- **Category_List**: Tampilan daftar kategori kustom yang ditampilkan di dalam kartu "Tambah Kategori Kustom" pada kolom kanan.
- **Delete_Button**: Ikon tombol hapus (ikon tempat sampah / 'x') yang muncul di samping nama setiap kategori kustom.
- **Confirmation_Modal**: Dialog konfirmasi yang muncul sebelum penghapusan kategori dieksekusi.
- **Toast_System**: Sistem notifikasi toast yang sudah ada (`showToast` function) di aplikasi.
- **Undo_Manager**: Mekanisme yang menyimpan snapshot state sebelum penghapusan untuk memungkinkan pemulihan.
- **AppState**: Objek state tunggal aplikasi yang menyimpan `transactions`, `categories`, `theme`, dan `budgetLimit`.
- **DEFAULT_CATEGORIES**: Array konstanta `['Food', 'Transport', 'Fun']` yang tidak dapat dimodifikasi pengguna.
- **Lainnya**: Kategori fallback yang digunakan untuk transaksi yang kategorinya telah dihapus.

---

## Requirements

### Requirement 1: Tampilan Tombol Hapus pada Daftar Kategori Kustom

**User Story:** Sebagai pengguna, saya ingin melihat tombol hapus di samping setiap kategori kustom yang saya buat, agar saya dapat dengan mudah mengidentifikasi dan memulai proses penghapusan kategori tersebut.

#### Acceptance Criteria

1. THE Category_Manager SHALL menampilkan daftar kategori kustom yang tersimpan di `AppState.categories` di dalam kartu "Tambah Kategori Kustom".
2. WHEN kategori kustom ditampilkan dalam daftar, THE Category_List SHALL menyertakan Delete_Button di samping setiap nama kategori.
3. WHILE kursor pengguna tidak berada di atas item kategori, THE Delete_Button SHALL memiliki opacity 0 atau warna yang tidak mencolok sehingga tampilan tetap bersih.
4. WHEN kursor pengguna menyorot (hover) sebuah item kategori, THE Delete_Button SHALL berubah menjadi terlihat jelas dengan warna merah lembut (soft red) yang sesuai dengan palet warna pastel aplikasi.
5. THE Delete_Button SHALL menggunakan warna yang mengacu pada CSS custom property `--color-error` yang sudah ada di design system.
6. THE Delete_Button SHALL memiliki ukuran touch target minimal 44×44 piksel sesuai standar aksesibilitas yang sudah diterapkan di aplikasi.
7. THE Delete_Button SHALL memiliki atribut `aria-label` yang deskriptif, contoh: "Hapus kategori [nama kategori]".
8. WHERE `AppState.categories` kosong (tidak ada kategori kustom), THE Category_List SHALL menampilkan pesan informatif bahwa belum ada kategori kustom yang dibuat.

---

### Requirement 2: Dialog Konfirmasi Penghapusan

**User Story:** Sebagai pengguna, saya ingin melihat dialog konfirmasi sebelum kategori dihapus, agar saya tidak kehilangan kategori secara tidak sengaja.

#### Acceptance Criteria

1. WHEN pengguna mengklik Delete_Button pada sebuah kategori kustom, THE Confirmation_Modal SHALL muncul sebelum penghapusan dieksekusi.
2. THE Confirmation_Modal SHALL menampilkan pesan: "Hapus kategori ini? Transaksi yang menggunakan kategori ini mungkin akan kehilangan labelnya."
3. THE Confirmation_Modal SHALL menyediakan dua tombol aksi: tombol konfirmasi "Hapus" dan tombol pembatalan "Batal".
4. WHEN pengguna mengklik tombol "Batal" pada Confirmation_Modal, THE Confirmation_Modal SHALL tertutup tanpa melakukan perubahan apapun pada `AppState`.
5. WHEN pengguna menekan tombol Escape pada keyboard saat Confirmation_Modal terbuka, THE Confirmation_Modal SHALL tertutup tanpa melakukan perubahan apapun pada `AppState`.
6. THE Confirmation_Modal SHALL menggunakan desain yang konsisten dengan design system Glassmorphism + Soft UI yang sudah ada (glass background, border radius, backdrop blur).
7. WHEN Confirmation_Modal terbuka, THE Confirmation_Modal SHALL mendapatkan focus secara otomatis untuk mendukung navigasi keyboard.
8. THE Confirmation_Modal SHALL memiliki atribut `role="dialog"` dan `aria-modal="true"` untuk aksesibilitas screen reader.

---

### Requirement 3: Logika Penghapusan Kategori dan Migrasi Transaksi

**User Story:** Sebagai pengguna, saya ingin kategori kustom yang saya hapus benar-benar dihilangkan dari sistem, dan transaksi yang menggunakan kategori tersebut tetap tercatat dengan kategori pengganti, agar data pengeluaran saya tidak hilang.

#### Acceptance Criteria

1. WHEN pengguna mengkonfirmasi penghapusan pada Confirmation_Modal, THE Category_Manager SHALL menghapus nama kategori tersebut dari `AppState.categories`.
2. WHEN sebuah kategori dihapus dari `AppState.categories`, THE Category_Manager SHALL memperbarui semua transaksi di `AppState.transactions` yang memiliki field `category` sama dengan nama kategori yang dihapus, dengan mengubah nilai `category` transaksi tersebut menjadi `'Lainnya'`.
3. WHEN penghapusan kategori dan migrasi transaksi selesai, THE Category_Manager SHALL memanggil `setState` dengan patch yang memuat `categories` dan `transactions` yang sudah diperbarui secara bersamaan dalam satu pemanggilan.
4. WHEN `setState` dipanggil setelah penghapusan, THE AppState SHALL menyimpan perubahan ke localStorage melalui `persistAll()` secara otomatis.
5. THE Category_Manager SHALL memastikan bahwa `DEFAULT_CATEGORIES` (`['Food', 'Transport', 'Fun']`) tidak dapat dihapus melalui mekanisme ini.
6. WHEN kategori yang dihapus tidak digunakan oleh transaksi manapun, THE Category_Manager SHALL tetap berhasil menghapus kategori tersebut tanpa error.
7. WHEN kategori yang dihapus digunakan oleh satu atau lebih transaksi, THE Category_Manager SHALL memigrasikan seluruh transaksi terdampak ke kategori `'Lainnya'` sebelum menghapus kategori dari daftar.

---

### Requirement 4: Feedback Toast Notification Setelah Penghapusan

**User Story:** Sebagai pengguna, saya ingin mendapatkan konfirmasi visual setelah berhasil menghapus kategori, agar saya tahu bahwa aksi saya berhasil dieksekusi.

#### Acceptance Criteria

1. WHEN penghapusan kategori berhasil dieksekusi, THE Toast_System SHALL menampilkan toast notification dengan pesan: "Kategori berhasil dihapus! 🗑️".
2. THE Toast_System SHALL menampilkan toast tersebut menggunakan fungsi `showToast` yang sudah ada dengan tipe `'success'`.
3. THE Toast_System SHALL menampilkan tombol "Urungkan" (Undo) di dalam toast notification penghapusan kategori.
4. WHEN pengguna mengklik tombol "Urungkan" pada toast notification, THE Undo_Manager SHALL memulihkan `AppState.categories` dan `AppState.transactions` ke kondisi sebelum penghapusan.
5. WHEN pengguna mengklik tombol "Urungkan", THE Toast_System SHALL menutup toast notification yang sedang aktif.
6. WHEN durasi toast notification habis (default 3000ms) tanpa pengguna mengklik "Urungkan", THE Undo_Manager SHALL menghapus snapshot state yang tersimpan untuk penghapusan tersebut.
7. THE Toast_System SHALL memastikan tombol "Urungkan" dapat diakses melalui keyboard (focusable dan dapat diaktifkan dengan Enter/Space).

---

### Requirement 5: Pembaruan UI Setelah Penghapusan

**User Story:** Sebagai pengguna, saya ingin seluruh tampilan aplikasi diperbarui secara otomatis setelah kategori dihapus, agar informasi yang ditampilkan selalu akurat dan konsisten.

#### Acceptance Criteria

1. WHEN penghapusan kategori berhasil, THE Category_Manager SHALL memicu `renderAll()` melalui mekanisme `setState` yang sudah ada.
2. WHEN `renderAll()` dipanggil setelah penghapusan, THE Category_List SHALL tidak lagi menampilkan kategori yang telah dihapus.
3. WHEN `renderAll()` dipanggil setelah penghapusan, THE Category_Manager SHALL memperbarui dropdown `#category-select` pada form transaksi sehingga kategori yang dihapus tidak lagi tersedia sebagai pilihan.
4. WHEN transaksi dimigrasikan ke kategori `'Lainnya'`, THE Category_Manager SHALL memperbarui tampilan daftar transaksi (`#transaction-list`) sehingga badge kategori transaksi terdampak menampilkan `'Lainnya'`.
5. WHEN transaksi dimigrasikan ke kategori `'Lainnya'`, THE Category_Manager SHALL memperbarui chart distribusi pengeluaran (`#expense-chart`) untuk merefleksikan perubahan kategori.
6. WHEN pengguna mengklik "Urungkan" dan state dipulihkan, THE Category_Manager SHALL memicu `renderAll()` sehingga seluruh UI kembali ke kondisi sebelum penghapusan.

---

### Requirement 6: Aksesibilitas dan Konsistensi Design System

**User Story:** Sebagai pengguna, saya ingin fitur hapus kategori dapat digunakan dengan keyboard dan screen reader, serta tampilannya konsisten dengan desain aplikasi yang sudah ada.

#### Acceptance Criteria

1. THE Delete_Button SHALL dapat diakses dan diaktifkan menggunakan keyboard (Tab untuk fokus, Enter atau Space untuk mengaktifkan).
2. THE Confirmation_Modal SHALL menjebak fokus keyboard (focus trap) di dalam modal selama modal terbuka, sehingga pengguna tidak dapat berpindah ke elemen di belakang modal.
3. WHEN Confirmation_Modal ditutup, THE Confirmation_Modal SHALL mengembalikan fokus keyboard ke Delete_Button yang sebelumnya diaktifkan.
4. THE Delete_Button SHALL menggunakan warna `--color-error` (`#ef4444` pada tema light, `#f87171` pada tema dark) sebagai warna ikon, sesuai dengan palet warna pastel yang sudah ada.
5. THE Confirmation_Modal SHALL menggunakan variabel CSS `--glass-bg`, `--glass-border`, `--glass-blur`, `--shadow-glass`, dan `--radius-xl` yang sudah didefinisikan di design system.
6. WHILE tema dark aktif (`body.theme-dark`), THE Delete_Button dan Confirmation_Modal SHALL menggunakan nilai CSS custom property tema dark yang sesuai secara otomatis.
7. THE Category_List SHALL menggunakan transisi CSS yang konsisten dengan elemen lain di aplikasi (durasi 0.25s, easing ease) untuk animasi kemunculan dan hilangnya Delete_Button saat hover.
