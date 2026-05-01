# Dokumen Desain: Expense & Budget Visualizer

## Ikhtisar (Overview)

Expense & Budget Visualizer adalah aplikasi web satu halaman (*single-page application*) yang berjalan sepenuhnya di sisi klien (client-side). Tidak ada server, tidak ada API eksternal — semua logika, penyimpanan, dan rendering dilakukan di dalam browser.

**Tujuan utama desain:**
- Arsitektur modular berbasis modul JavaScript (ES Modules) agar setiap tanggung jawab terpisah dengan jelas.
- State aplikasi dikelola secara terpusat di satu objek `AppState` sehingga semua komponen UI selalu sinkron.
- Setiap perubahan state memicu satu siklus render ulang (*reactive render cycle*) yang memperbarui DOM, grafik, dan Local Storage secara konsisten.

**Batasan teknis yang ditetapkan:**
- Hanya HTML5, CSS3, dan Vanilla JavaScript (ES2020+).
- Satu-satunya library eksternal: Chart.js (via CDN).
- Penyimpanan: Browser Local Storage API.
- Struktur file: `index.html`, `css/style.css`, `js/script.js`.

---

## Arsitektur (Architecture)

Aplikasi mengikuti pola **MVC ringan** yang diimplementasikan dalam satu file JavaScript (`js/script.js`) dengan pemisahan tanggung jawab yang jelas melalui fungsi-fungsi terorganisir.

```mermaid
flowchart TD
    User([Pengguna])

    subgraph Browser
        subgraph UI["Lapisan UI (View)"]
            FormInput["Form Input\n(renderForm)"]
            TransactionList["Daftar Transaksi\n(renderTransactionList)"]
            BalanceDisplay["Tampilan Saldo\n(renderBalance)"]
            PieChart["Pie Chart\n(renderChart)"]
            WarningBanner["Peringatan Batas\n(renderWarning)"]
            ThemeToggle["Toggle Tema\n(renderTheme)"]
        end

        subgraph Logic["Lapisan Logika (Controller)"]
            Validator["Validator\n(validate*)"]
            StateManager["State Manager\n(AppState + setState)"]
            CategoryManager["Category Manager\n(addCategory)"]
            BudgetManager["Budget Manager\n(setBudgetLimit)"]
        end

        subgraph Storage["Lapisan Penyimpanan (Model)"]
            LocalStorageAPI["Local Storage\n(storage.js functions)"]
        end
    end

    User -->|interaksi| UI
    UI -->|event| Logic
    Logic -->|baca/tulis| Storage
    Logic -->|perbarui state| StateManager
    StateManager -->|trigger render| UI
```

### Siklus Hidup Aplikasi

```mermaid
sequenceDiagram
    participant Browser
    participant App as script.js
    participant LS as Local Storage
    participant UI

    Browser->>App: DOMContentLoaded
    App->>LS: loadAll() — baca transaksi, kategori, tema, batas
    LS-->>App: data tersimpan
    App->>App: setState(initialData)
    App->>UI: renderAll() — render semua komponen
    UI-->>Browser: tampilan awal siap

    Note over Browser,UI: Siklus interaksi pengguna
    Browser->>App: event (tambah/hapus transaksi, dll.)
    App->>App: mutasi AppState
    App->>LS: persistAll()
    App->>UI: renderAll()
```

---

## Komponen dan Antarmuka (Components and Interfaces)

### 1. AppState — Pusat State

Satu objek global yang menjadi sumber kebenaran tunggal (*single source of truth*) untuk seluruh data aplikasi.

```javascript
const AppState = {
  transactions: [],   // Transaction[]
  categories: [],     // string[]
  theme: 'light',     // 'light' | 'dark'
  budgetLimit: null,  // number | null
};
```

Perubahan state **hanya** dilakukan melalui fungsi `setState(patch)` yang kemudian memanggil `renderAll()` dan `persistAll()`.

---

### 2. Modul Validator

Bertanggung jawab memvalidasi semua input pengguna sebelum data diproses.

| Fungsi | Deskripsi | Return |
|---|---|---|
| `validateTransaction(name, amount, category)` | Validasi field form transaksi | `{ valid: boolean, errors: string[] }` |
| `validateCategory(name, existingCategories)` | Validasi nama kategori kustom | `{ valid: boolean, error: string \| null }` |
| `validateBudgetLimit(value)` | Validasi nilai batas pengeluaran | `{ valid: boolean, error: string \| null }` |

**Aturan validasi `validateTransaction`:**
- `name`: tidak boleh kosong atau hanya whitespace.
- `amount`: harus berupa angka, lebih besar dari 0.
- `category`: tidak boleh kosong / tidak terpilih.

**Aturan validasi `validateCategory`:**
- `name`: tidak boleh kosong atau hanya whitespace.
- `name` (case-insensitive): belum ada di `existingCategories`.

---

### 3. Modul Storage

Abstraksi tipis di atas `localStorage` untuk serialisasi/deserialisasi JSON.

| Fungsi | Deskripsi |
|---|---|
| `storage.save(key, value)` | Serialisasi `value` ke JSON dan simpan ke `localStorage[key]` |
| `storage.load(key, defaultValue)` | Baca dan parse JSON dari `localStorage[key]`; kembalikan `defaultValue` jika tidak ada |
| `storage.isAvailable()` | Cek apakah `localStorage` tersedia di browser |

**Kunci Local Storage yang digunakan:**

| Kunci | Tipe Data | Deskripsi |
|---|---|---|
| `ebv_transactions` | `Transaction[]` | Daftar semua transaksi |
| `ebv_categories` | `string[]` | Daftar kategori kustom |
| `ebv_theme` | `'light' \| 'dark'` | Preferensi tema |
| `ebv_budget_limit` | `number \| null` | Nilai batas pengeluaran |

---

### 4. Modul Render (View Functions)

Setiap fungsi render membaca dari `AppState` dan memperbarui DOM secara langsung.

| Fungsi | Elemen DOM Target | Deskripsi |
|---|---|---|
| `renderTransactionList()` | `#transaction-list` | Render ulang seluruh daftar transaksi |
| `renderBalance()` | `#total-balance` | Perbarui tampilan saldo total |
| `renderChart()` | `#expense-chart` (canvas) | Buat/perbarui Pie Chart via Chart.js |
| `renderCategoryOptions()` | `#category-select` | Perbarui opsi dropdown kategori |
| `renderWarning()` | `#budget-warning` | Tampilkan/sembunyikan banner peringatan |
| `renderTheme()` | `document.body` | Terapkan class tema ke body |
| `renderAll()` | — | Memanggil semua fungsi render di atas |

---

### 5. Modul Chart (Chart.js Wrapper)

Mengelola instance Chart.js agar tidak terjadi duplikasi canvas.

```javascript
let chartInstance = null;

function renderChart() {
  const data = aggregateByCategory(AppState.transactions);
  if (chartInstance) {
    chartInstance.data = data;
    chartInstance.update();
  } else {
    chartInstance = new Chart(ctx, { type: 'pie', data, options });
  }
}
```

---

### 6. Event Handlers

| Handler | Trigger | Aksi |
|---|---|---|
| `handleAddTransaction(event)` | Submit form transaksi | Validasi → tambah ke state → render |
| `handleDeleteTransaction(id)` | Klik tombol hapus | Hapus dari state → render |
| `handleAddCategory(event)` | Submit form kategori | Validasi → tambah ke state → render |
| `handleSetBudgetLimit(event)` | Submit form batas | Validasi → simpan ke state → render |
| `handleThemeToggle()` | Klik tombol toggle tema | Ganti tema di state → render |

---

## Model Data (Data Models)

### Transaction

```javascript
/**
 * @typedef {Object} Transaction
 * @property {string} id          - UUID unik, dibuat dengan crypto.randomUUID()
 * @property {string} name        - Nama item pengeluaran (non-empty string)
 * @property {number} amount      - Jumlah pengeluaran (bilangan positif > 0)
 * @property {string} category    - Nama kategori (salah satu dari categories list)
 * @property {string} createdAt   - ISO 8601 timestamp saat transaksi dibuat
 */
```

**Contoh:**
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Makan siang",
  "amount": 35000,
  "category": "Food",
  "createdAt": "2025-01-15T12:30:00.000Z"
}
```

---

### AppState (lengkap)

```javascript
/**
 * @typedef {Object} AppState
 * @property {Transaction[]} transactions  - Semua transaksi tersimpan
 * @property {string[]}      categories   - Kategori bawaan + kustom
 * @property {'light'|'dark'} theme       - Tema aktif
 * @property {number|null}   budgetLimit  - Batas pengeluaran; null = belum diset
 */
```

**Kategori bawaan (hardcoded, tidak disimpan ke Local Storage):**
```javascript
const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];
```

Kategori kustom disimpan terpisah di `ebv_categories` dan digabung saat runtime:
```javascript
const allCategories = [...DEFAULT_CATEGORIES, ...AppState.categories];
```

---

### Format Penyimpanan Local Storage

Semua nilai disimpan sebagai JSON string. Contoh isi `localStorage`:

```
ebv_transactions  → '[{"id":"...","name":"Makan siang","amount":35000,"category":"Food","createdAt":"..."}]'
ebv_categories    → '["Kesehatan","Olahraga"]'
ebv_theme         → '"dark"'
ebv_budget_limit  → '500000'
```

---

## Properti Kebenaran (Correctness Properties)

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Serialisasi transaksi round-trip

*For any* daftar transaksi yang valid, menyimpan daftar tersebut ke Local Storage (via `storage.save`) kemudian membacanya kembali (via `storage.load`) harus menghasilkan daftar yang ekuivalen secara nilai — setiap field (`id`, `name`, `amount`, `category`, `createdAt`) harus identik.

**Validates: Requirements 5.1, 5.2**

---

### Property 2: Perilaku validator transaksi konsisten dengan validitas input

*For any* kombinasi nilai `name`, `amount`, dan `category`, fungsi `validateTransaction` harus mengembalikan `valid: true` jika dan hanya jika `name` adalah string non-whitespace, `amount` adalah angka lebih besar dari 0, dan `category` adalah string non-kosong. Untuk setiap input yang tidak memenuhi syarat tersebut, `valid` harus `false` dan array `errors` harus tidak kosong.

**Validates: Requirements 1.2, 1.3, 1.4, 1.5**

---

### Property 3: Saldo total adalah jumlah semua transaksi

*For any* daftar transaksi (termasuk daftar kosong), nilai `Saldo_Total` yang dihitung oleh fungsi kalkulasi harus sama persis dengan jumlah (`sum`) dari field `amount` seluruh transaksi dalam daftar tersebut. Untuk daftar kosong, hasilnya harus 0.

**Validates: Requirements 3.4, 3.5**

---

### Property 4: Penambahan transaksi valid menambah daftar

*For any* daftar transaksi yang ada dan satu transaksi valid baru, setelah transaksi ditambahkan: (a) panjang daftar bertambah tepat satu, dan (b) transaksi baru tersebut dapat ditemukan dalam daftar berdasarkan `id`-nya.

**Validates: Requirements 1.6, 2.1**

---

### Property 5: Penghapusan transaksi menghilangkan item dari daftar

*For any* daftar transaksi yang tidak kosong, setelah satu transaksi dihapus berdasarkan `id`-nya: (a) transaksi dengan `id` tersebut tidak boleh lagi ada dalam daftar, dan (b) panjang daftar berkurang tepat satu.

**Validates: Requirements 2.4, 2.5**

---

### Property 6: Perilaku validator kategori konsisten dengan validitas input

*For any* daftar kategori yang ada dan nama kategori baru, fungsi `validateCategory` harus mengembalikan `valid: false` jika nama kosong/whitespace-only atau jika nama tersebut sudah ada dalam daftar (perbandingan case-insensitive). Untuk nama yang valid dan belum ada, harus mengembalikan `valid: true`.

**Validates: Requirements 6.2, 6.3**

---

### Property 7: Peringatan batas pengeluaran konsisten dengan state

*For any* nilai `Saldo_Total` (bilangan non-negatif) dan `Batas_Pengeluaran` yang valid (bilangan positif, bukan null), fungsi pengecekan peringatan harus mengembalikan `true` jika dan hanya jika `Saldo_Total > Batas_Pengeluaran`. Jika `Batas_Pengeluaran` adalah `null`, fungsi harus selalu mengembalikan `false`.

**Validates: Requirements 8.3, 8.4, 8.6**

---

### Property 8: Agregasi pie chart mencakup semua transaksi

*For any* daftar transaksi, fungsi agregasi per kategori harus menghasilkan data di mana: (a) setiap transaksi terwakili tepat satu kali dalam salah satu kategori, dan (b) jumlah total semua nilai kategori sama persis dengan `Saldo_Total`.

**Validates: Requirements 4.1, 4.5**

---

## Penanganan Kesalahan (Error Handling)

### Local Storage Tidak Tersedia

Saat aplikasi dimuat, `storage.isAvailable()` dipanggil pertama kali. Jika `localStorage` tidak tersedia (misalnya mode private di beberapa browser lama, atau storage penuh):

```javascript
if (!storage.isAvailable()) {
  showFatalError('Fitur penyimpanan tidak didukung oleh browser ini. Data tidak akan tersimpan.');
  // Aplikasi tetap berjalan dalam mode in-memory (tanpa persistensi)
}
```

### Data Korup di Local Storage

Jika `JSON.parse` gagal saat membaca data:

```javascript
function storage.load(key, defaultValue) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch (e) {
    console.warn(`[EBV] Gagal membaca key "${key}" dari localStorage:`, e);
    return defaultValue;
  }
}
```

Data yang korup diabaikan dan diganti dengan `defaultValue`, sehingga aplikasi tetap berjalan.

### Validasi Input

Semua error validasi ditampilkan secara inline di dekat field yang bermasalah, bukan sebagai alert/popup. Pesan error dihapus otomatis saat pengguna mulai mengetik di field tersebut.

### Chart.js Tidak Tersedia

Jika Chart.js gagal dimuat dari CDN:

```javascript
window.addEventListener('error', (e) => {
  if (e.target?.src?.includes('chart')) {
    document.getElementById('chart-container').innerHTML =
      '<p class="error">Grafik tidak dapat dimuat. Periksa koneksi internet Anda.</p>';
  }
}, true);
```

---

## Strategi Pengujian (Testing Strategy)

### Pendekatan Dual Testing

Pengujian menggunakan dua pendekatan komplementer:
1. **Unit test berbasis contoh** — untuk skenario spesifik, edge case, dan kondisi error.
2. **Property-based test** — untuk memverifikasi properti universal di atas berbagai input yang di-generate secara acak.

### Library Property-Based Testing

Karena proyek ini menggunakan Vanilla JavaScript, library yang dipilih adalah **[fast-check](https://github.com/dubzzz/fast-check)** — library PBT paling matang untuk JavaScript/TypeScript, dapat digunakan tanpa framework test runner khusus (kompatibel dengan Jest, Vitest, atau bahkan Node.js langsung).

### Konfigurasi Property Test

- Setiap property test dijalankan minimum **100 iterasi** (default fast-check).
- Setiap test diberi tag komentar yang mereferensikan properti di dokumen desain ini.
- Format tag: `// Feature: expense-budget-visualizer, Property {N}: {deskripsi singkat}`

### Cakupan Unit Test (Berbasis Contoh)

| Area | Skenario yang Diuji |
|---|---|
| `validateTransaction` | Field kosong, amount = 0, amount negatif, amount non-angka, semua valid |
| `validateCategory` | Nama kosong, duplikat (case-insensitive), nama valid baru |
| `validateBudgetLimit` | Nilai negatif, nilai nol, nilai valid |
| `storage.save/load` | Simpan dan baca kembali, key tidak ada (default), JSON korup |
| `storage.isAvailable` | localStorage tersedia, localStorage tidak tersedia |
| `renderBalance` | Daftar kosong (tampilkan 0), satu transaksi, banyak transaksi |
| `renderWarning` | Total > limit (tampilkan), total ≤ limit (sembunyikan), limit null (tidak tampilkan) |
| Inisialisasi aplikasi | localStorage kosong, localStorage berisi data valid |

### Cakupan Property Test

Setiap property di bagian "Properti Kebenaran" diimplementasikan sebagai satu property-based test:

| Property | Deskripsi Singkat | Pola PBT |
|---|---|---|
| Property 1 | Serialisasi transaksi round-trip | Round-trip |
| Property 2 | Perilaku validator transaksi konsisten dengan validitas input | Invariant + Error conditions |
| Property 3 | Saldo = sum(amounts), termasuk daftar kosong | Invariant / Model-based |
| Property 4 | Tambah transaksi valid → panjang +1 dan item ditemukan | Invariant |
| Property 5 | Hapus transaksi → id hilang, panjang -1 | Invariant |
| Property 6 | Perilaku validator kategori konsisten dengan validitas input | Invariant + Error conditions |
| Property 7 | Peringatan konsisten dengan state (termasuk null) | Invariant |
| Property 8 | Agregasi chart = total saldo, semua transaksi terwakili | Invariant |

### Struktur File Test (Rekomendasi)

```
tests/
  unit/
    validator.test.js
    storage.test.js
    balance.test.js
    warning.test.js
  property/
    transaction-serialization.property.js
    validator.property.js
    balance-calculation.property.js
    transaction-list.property.js
    category-validation.property.js
    warning-logic.property.js
    chart-aggregation.property.js
```

### Catatan Aksesibilitas dan Responsivitas

Persyaratan 9 (tampilan responsif dan aksesibel) tidak cocok untuk property-based testing karena bersifat visual dan struktural. Pengujiannya dilakukan dengan:
- **Manual testing** di berbagai ukuran layar (320px, 768px, 1280px).
- **Automated accessibility audit** menggunakan axe-core atau Lighthouse.
- **Contrast ratio check** menggunakan alat seperti WebAIM Contrast Checker untuk memverifikasi rasio ≥ 4.5:1.
