# Rencana Implementasi: Expense & Budget Visualizer

## Ikhtisar

Implementasi dilakukan secara inkremental dalam satu file JavaScript (`js/script.js`) mengikuti arsitektur MVC ringan yang telah didefinisikan di dokumen desain. Setiap task membangun di atas task sebelumnya, dimulai dari fondasi struktur dan storage, lalu logika inti, kemudian UI, dan diakhiri dengan pengkabelan semua komponen.

Tech stack: HTML5, CSS3, Vanilla JavaScript (ES2020+), Chart.js (CDN), fast-check (property-based testing).

## Tasks

- [x] 1. Buat struktur file proyek dan scaffolding HTML
  - Buat `index.html` dengan struktur semantik lengkap: form input transaksi, daftar transaksi (`#transaction-list`), tampilan saldo (`#total-balance`), canvas chart (`#expense-chart`), banner peringatan (`#budget-warning`), form kategori kustom, form batas pengeluaran, dan tombol toggle tema
  - Sertakan tag `<script>` untuk Chart.js via CDN dan `<script type="module">` untuk `js/script.js`
  - Tambahkan atribut ARIA dan elemen HTML semantik (`<main>`, `<section>`, `<label for>`, `role`, `aria-live`) untuk aksesibilitas dasar
  - Buat `css/style.css` dengan variabel CSS untuk kedua tema (light/dark), layout responsif menggunakan CSS Grid/Flexbox, dan media query untuk breakpoint 768px
  - Buat `js/script.js` sebagai file kosong dengan komentar struktur modul
  - _Requirements: 1.1, 9.1, 9.2, 9.3, 9.4_

- [x] 2. Implementasi modul Storage
  - [x] 2.1 Implementasi fungsi `storage.isAvailable()`, `storage.save(key, value)`, dan `storage.load(key, defaultValue)` di `js/script.js`
    - `isAvailable()`: coba tulis dan hapus item test ke localStorage, kembalikan boolean
    - `save(key, value)`: serialisasi value ke JSON string lalu simpan ke `localStorage[key]`
    - `load(key, defaultValue)`: baca dari `localStorage[key]`, parse JSON dengan try/catch; kembalikan `defaultValue` jika key tidak ada atau JSON korup
    - Gunakan kunci: `ebv_transactions`, `ebv_categories`, `ebv_theme`, `ebv_budget_limit`
    - _Requirements: 5.2, 5.4_

  - [ ]* 2.2 Tulis unit test untuk modul Storage
    - Test `save` + `load` round-trip untuk berbagai tipe data (array, string, number, null)
    - Test `load` dengan key yang tidak ada → kembalikan defaultValue
    - Test `load` dengan JSON korup → kembalikan defaultValue (tidak throw)
    - Test `isAvailable` saat localStorage tersedia
    - _Requirements: 5.2, 5.4_

  - [ ]* 2.3 Tulis property test untuk serialisasi transaksi round-trip (Property 1)
    - **Property 1: Serialisasi transaksi round-trip**
    - Generate daftar transaksi acak dengan fast-check (`fc.array(fc.record({...}))`)
    - Verifikasi: `storage.load(key, [])` setelah `storage.save(key, transactions)` menghasilkan array yang ekuivalen nilai per field (`id`, `name`, `amount`, `category`, `createdAt`)
    - Tag: `// Feature: expense-budget-visualizer, Property 1: serialisasi transaksi round-trip`
    - **Validates: Requirements 5.1, 5.2**

- [x] 3. Implementasi AppState dan fungsi setState
  - Definisikan objek `AppState` dengan field: `transactions: []`, `categories: []`, `theme: 'light'`, `budgetLimit: null`
  - Definisikan konstanta `DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun']`
  - Implementasi fungsi `setState(patch)` yang merge patch ke AppState, lalu memanggil `renderAll()` dan `persistAll()`
  - Implementasi fungsi `persistAll()` yang menyimpan semua field AppState ke localStorage via modul storage
  - Implementasi fungsi `loadAll()` yang membaca semua data dari localStorage dan mengisi AppState
  - _Requirements: 5.1, 5.3_

- [x] 4. Implementasi modul Validator
  - [x] 4.1 Implementasi `validateTransaction(name, amount, category)`
    - Return `{ valid: boolean, errors: string[] }`
    - `name`: invalid jika kosong atau hanya whitespace
    - `amount`: invalid jika bukan angka, atau ≤ 0
    - `category`: invalid jika kosong/tidak terpilih
    - Kumpulkan semua error sekaligus (bukan short-circuit)
    - _Requirements: 1.2, 1.3, 1.4, 1.5_

  - [x] 4.2 Implementasi `validateCategory(name, existingCategories)`
    - Return `{ valid: boolean, error: string | null }`
    - Invalid jika `name` kosong/whitespace-only
    - Invalid jika `name` sudah ada di `existingCategories` (perbandingan case-insensitive)
    - _Requirements: 6.2, 6.3_

  - [x] 4.3 Implementasi `validateBudgetLimit(value)`
    - Return `{ valid: boolean, error: string | null }`
    - Invalid jika bukan angka atau ≤ 0
    - _Requirements: 8.1_

  - [ ]* 4.4 Tulis unit test untuk semua fungsi validator
    - `validateTransaction`: field kosong, amount = 0, amount negatif, amount non-angka, semua valid, kombinasi beberapa error sekaligus
    - `validateCategory`: nama kosong, duplikat exact-match, duplikat case-insensitive, nama valid baru
    - `validateBudgetLimit`: nilai negatif, nilai nol, string non-angka, nilai valid
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 6.2, 6.3, 8.1_

  - [ ]* 4.5 Tulis property test untuk validator transaksi (Property 2)
    - **Property 2: Perilaku validator transaksi konsisten dengan validitas input**
    - Generate kombinasi `name`, `amount`, `category` acak dengan fast-check
    - Verifikasi: `valid: true` ↔ (name non-whitespace AND amount > 0 AND category non-empty)
    - Verifikasi: jika `valid: false`, maka `errors.length > 0`
    - Tag: `// Feature: expense-budget-visualizer, Property 2: perilaku validator transaksi konsisten`
    - **Validates: Requirements 1.2, 1.3, 1.4, 1.5**

  - [ ]* 4.6 Tulis property test untuk validator kategori (Property 6)
    - **Property 6: Perilaku validator kategori konsisten dengan validitas input**
    - Generate daftar kategori yang ada dan nama kategori baru secara acak
    - Verifikasi: `valid: false` jika nama kosong/whitespace atau sudah ada (case-insensitive)
    - Verifikasi: `valid: true` jika nama non-empty dan belum ada di daftar
    - Tag: `// Feature: expense-budget-visualizer, Property 6: perilaku validator kategori konsisten`
    - **Validates: Requirements 6.2, 6.3**

- [x] 5. Checkpoint — Pastikan semua test modul dasar lulus
  - Pastikan semua test lulus, tanyakan kepada pengguna jika ada pertanyaan.

- [x] 6. Implementasi logika kalkulasi saldo dan agregasi chart
  - [x] 6.1 Implementasi fungsi `calculateTotal(transactions)`
    - Hitung sum dari field `amount` seluruh transaksi; kembalikan 0 untuk array kosong
    - _Requirements: 3.4, 3.5_

  - [x] 6.2 Implementasi fungsi `aggregateByCategory(transactions)`
    - Kelompokkan transaksi per kategori, jumlahkan amount per kategori
    - Return format yang kompatibel dengan Chart.js: `{ labels: string[], data: number[] }`
    - _Requirements: 4.1, 4.5_

  - [x] 6.3 Implementasi fungsi `shouldShowWarning(total, budgetLimit)`
    - Return `true` jika `total > budgetLimit` dan `budgetLimit !== null`
    - Return `false` jika `budgetLimit` adalah `null`
    - _Requirements: 8.3, 8.4, 8.6_

  - [ ]* 6.4 Tulis unit test untuk fungsi kalkulasi
    - `calculateTotal`: daftar kosong → 0, satu transaksi, banyak transaksi dengan nilai desimal
    - `shouldShowWarning`: total > limit → true, total = limit → false, total < limit → false, limit null → false
    - _Requirements: 3.4, 3.5, 8.3, 8.4, 8.6_

  - [ ]* 6.5 Tulis property test untuk kalkulasi saldo (Property 3)
    - **Property 3: Saldo total adalah jumlah semua transaksi**
    - Generate daftar transaksi acak (termasuk array kosong)
    - Verifikasi: `calculateTotal(transactions) === transactions.reduce((sum, t) => sum + t.amount, 0)`
    - Verifikasi: `calculateTotal([]) === 0`
    - Tag: `// Feature: expense-budget-visualizer, Property 3: saldo total adalah jumlah semua transaksi`
    - **Validates: Requirements 3.4, 3.5**

  - [ ]* 6.6 Tulis property test untuk logika peringatan (Property 7)
    - **Property 7: Peringatan batas pengeluaran konsisten dengan state**
    - Generate `total` (non-negatif) dan `budgetLimit` (positif atau null) secara acak
    - Verifikasi: `shouldShowWarning(total, limit) === (limit !== null && total > limit)`
    - Tag: `// Feature: expense-budget-visualizer, Property 7: peringatan konsisten dengan state`
    - **Validates: Requirements 8.3, 8.4, 8.6**

  - [ ]* 6.7 Tulis property test untuk agregasi chart (Property 8)
    - **Property 8: Agregasi pie chart mencakup semua transaksi**
    - Generate daftar transaksi acak
    - Verifikasi (a): jumlah total semua nilai kategori dari `aggregateByCategory` sama dengan `calculateTotal`
    - Verifikasi (b): setiap transaksi terwakili tepat satu kali (tidak ada yang hilang atau terhitung ganda)
    - Tag: `// Feature: expense-budget-visualizer, Property 8: agregasi chart mencakup semua transaksi`
    - **Validates: Requirements 4.1, 4.5**

- [x] 7. Implementasi logika mutasi daftar transaksi
  - [x] 7.1 Implementasi fungsi `addTransaction(name, amount, category)`
    - Buat objek Transaction baru dengan `crypto.randomUUID()` sebagai `id` dan `new Date().toISOString()` sebagai `createdAt`
    - Tambahkan ke `AppState.transactions` via `setState`
    - _Requirements: 1.6, 1.7_

  - [x] 7.2 Implementasi fungsi `deleteTransaction(id)`
    - Filter `AppState.transactions` untuk menghapus transaksi dengan `id` yang cocok
    - Update state via `setState`
    - _Requirements: 2.4, 2.5_

  - [ ]* 7.3 Tulis property test untuk penambahan transaksi (Property 4)
    - **Property 4: Penambahan transaksi valid menambah daftar**
    - Generate daftar transaksi awal dan satu transaksi baru secara acak
    - Verifikasi (a): panjang daftar bertambah tepat satu setelah `addTransaction`
    - Verifikasi (b): transaksi baru dapat ditemukan dalam daftar berdasarkan `id`
    - Tag: `// Feature: expense-budget-visualizer, Property 4: penambahan transaksi valid menambah daftar`
    - **Validates: Requirements 1.6, 2.1**

  - [ ]* 7.4 Tulis property test untuk penghapusan transaksi (Property 5)
    - **Property 5: Penghapusan transaksi menghilangkan item dari daftar**
    - Generate daftar transaksi tidak kosong secara acak, pilih satu id untuk dihapus
    - Verifikasi (a): transaksi dengan id tersebut tidak ada lagi setelah `deleteTransaction`
    - Verifikasi (b): panjang daftar berkurang tepat satu
    - Tag: `// Feature: expense-budget-visualizer, Property 5: penghapusan transaksi menghilangkan item`
    - **Validates: Requirements 2.4, 2.5**

- [x] 8. Implementasi fungsi render (View layer)
  - [x] 8.1 Implementasi `renderBalance()`
    - Baca `AppState.transactions`, hitung total via `calculateTotal`, update teks elemen `#total-balance`
    - _Requirements: 3.1, 3.2, 3.3, 3.5_

  - [x] 8.2 Implementasi `renderTransactionList()`
    - Baca `AppState.transactions`, render ulang seluruh isi `#transaction-list`
    - Setiap item menampilkan nama, jumlah, kategori, dan tombol hapus dengan `data-id` attribute
    - Tampilkan pesan kosong jika tidak ada transaksi
    - _Requirements: 2.1, 2.2, 2.3, 2.6_

  - [x] 8.3 Implementasi `renderChart()`
    - Gunakan `aggregateByCategory(AppState.transactions)` untuk mendapatkan data
    - Jika `chartInstance` sudah ada, update data dan panggil `chartInstance.update()`; jika belum, buat instance baru
    - Tampilkan pesan kosong jika tidak ada transaksi
    - Tambahkan error handler untuk Chart.js tidak tersedia (CDN gagal)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [x] 8.4 Implementasi `renderCategoryOptions()`
    - Gabungkan `DEFAULT_CATEGORIES` dan `AppState.categories`, render sebagai `<option>` di `#category-select`
    - _Requirements: 6.4, 6.5_

  - [x] 8.5 Implementasi `renderWarning()`
    - Hitung total via `calculateTotal`, evaluasi via `shouldShowWarning`
    - Tampilkan atau sembunyikan elemen `#budget-warning` sesuai hasil
    - _Requirements: 8.3, 8.4, 8.5, 8.6_

  - [x] 8.6 Implementasi `renderTheme()`
    - Terapkan class `dark` atau `light` ke `document.body` berdasarkan `AppState.theme`
    - _Requirements: 7.2, 7.4, 7.5_

  - [x] 8.7 Implementasi `renderAll()`
    - Panggil semua fungsi render di atas secara berurutan
    - _Requirements: 5.3_

- [-] 9. Implementasi event handlers dan inisialisasi aplikasi
  - [-] 9.1 Implementasi `handleAddTransaction(event)`
    - Ambil nilai dari form, panggil `validateTransaction`
    - Jika valid: panggil `addTransaction`, reset form
    - Jika tidak valid: tampilkan pesan error inline di dekat field yang bermasalah; hapus error saat pengguna mulai mengetik
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

  - [-] 9.2 Implementasi `handleDeleteTransaction(id)` sebagai event listener delegasi di `#transaction-list`
    - Gunakan event delegation (satu listener di parent) untuk menangani klik tombol hapus
    - _Requirements: 2.4, 2.5_

  - [-] 9.3 Implementasi `handleAddCategory(event)`
    - Ambil nilai dari form kategori, panggil `validateCategory` dengan `allCategories`
    - Jika valid: tambahkan ke `AppState.categories` via `setState`
    - Jika tidak valid: tampilkan pesan error inline
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [-] 9.4 Implementasi `handleSetBudgetLimit(event)`
    - Ambil nilai dari form batas, panggil `validateBudgetLimit`
    - Jika valid: update `AppState.budgetLimit` via `setState`
    - Jika tidak valid: tampilkan pesan error inline
    - _Requirements: 8.1, 8.2_

  - [-] 9.5 Implementasi `handleThemeToggle()`
    - Toggle `AppState.theme` antara `'light'` dan `'dark'` via `setState`
    - _Requirements: 7.1, 7.2, 7.3_

  - [x] 9.6 Implementasi fungsi inisialisasi `init()`
    - Cek `storage.isAvailable()`; jika tidak tersedia, tampilkan pesan fatal dan lanjutkan dalam mode in-memory
    - Panggil `loadAll()` untuk mengisi AppState dari localStorage
    - Daftarkan semua event listener (form submit, tombol hapus, tombol toggle tema)
    - Panggil `renderAll()` untuk render tampilan awal
    - Panggil `init()` di dalam event listener `DOMContentLoaded`
    - _Requirements: 5.1, 5.3, 5.4, 7.4, 7.5, 8.5_

- [~] 10. Checkpoint — Pastikan semua fitur inti berfungsi dan semua test lulus
  - Pastikan semua test lulus, tanyakan kepada pengguna jika ada pertanyaan.

- [~] 11. Implementasi CSS responsif dan aksesibilitas
  - Implementasi variabel CSS untuk tema light dan dark (warna background, teks, border, accent)
  - Implementasi layout responsif: dua kolom di desktop (≥768px), satu kolom di mobile (<768px)
  - Pastikan semua elemen interaktif memiliki ukuran touch target minimal 44×44px
  - Pastikan rasio kontras warna teks vs background ≥ 4.5:1 untuk kedua tema
  - Tambahkan transisi CSS yang smooth untuk pergantian tema
  - Pastikan `#transaction-list` dapat di-scroll jika konten melebihi tinggi container
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [~] 12. Checkpoint akhir — Verifikasi integrasi menyeluruh dan semua test lulus
  - Pastikan semua test lulus, tanyakan kepada pengguna jika ada pertanyaan.

## Catatan

- Task bertanda `*` bersifat opsional dan dapat dilewati untuk MVP yang lebih cepat
- Setiap task mereferensikan persyaratan spesifik untuk keterlacakan
- Property test menggunakan fast-check dengan minimum 100 iterasi per property
- Unit test dan property test bersifat komplementer, bukan pengganti satu sama lain
- Semua perubahan state harus melalui `setState()` — jangan mutasi `AppState` secara langsung
- Gunakan event delegation untuk daftar transaksi agar performa tetap baik saat daftar panjang
