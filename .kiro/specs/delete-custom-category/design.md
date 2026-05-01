# Design Document — Delete Custom Category

## Overview

Fitur **Delete Custom Category** menambahkan kemampuan penghapusan kategori kustom pada aplikasi Expense & Budget Visualizer. Fitur ini dibangun di atas arsitektur MVC ringan single-file yang sudah ada, mengikuti pola `setState → renderAll → persistAll` yang telah mapan.

Alur utama fitur:
1. Daftar kategori kustom ditampilkan di dalam kartu "Tambah Kategori Kustom" dengan tombol hapus per item.
2. Klik tombol hapus memunculkan Confirmation Modal bergaya Glassmorphism.
3. Konfirmasi memicu `deleteCategory(name)` yang menghapus kategori dari `AppState.categories` dan memigrasikan transaksi terdampak ke `'Lainnya'` dalam satu `setState`.
4. Toast notification dengan tombol "Urungkan" ditampilkan; klik Undo memulihkan snapshot state sebelum penghapusan.
5. `renderAll()` dipanggil otomatis oleh `setState`, memperbarui seluruh UI secara konsisten.

Fitur ini **tidak mengubah** arsitektur yang ada — hanya menambah fungsi baru di modul yang relevan (Category Mutations, View/Render, Event Handlers, Toast System) dan CSS baru untuk komponen Category List, Delete Button, dan Confirmation Modal.

---

## Architecture

### Pola Alur Data (Existing Pattern)

```
User Action
    │
    ▼
Event Handler (handleDeleteCategory)
    │
    ├─► showConfirmationModal()
    │       │
    │       └─► [User confirms]
    │               │
    │               ▼
    │           deleteCategory(name)
    │               │
    │               ▼
    │           setState({ categories, transactions })
    │               │
    │               ├─► renderAll()   ← otomatis via setState
    │               └─► persistAll()  ← otomatis via setState
    │
    └─► showToastWithUndo(message, undoCallback)
            │
            └─► [User clicks Undo]
                    │
                    ▼
                undoCallback()  → setState(snapshot)
```

### Komponen Baru yang Ditambahkan

```
js/script.js
├── [8] CATEGORY MUTATIONS
│   ├── addCategory(name)          ← sudah ada
│   └── deleteCategory(name)       ← BARU
│
├── [9] VIEW / RENDER MODULE
│   ├── renderAll()                ← diperbarui (tambah renderCategoryList)
│   └── renderCategoryList()       ← BARU
│
├── [10] EVENT HANDLERS
│   └── handleDeleteCategory(name) ← BARU
│
├── [12] TOAST NOTIFICATION SYSTEM
│   ├── showToast(...)             ← sudah ada
│   └── showToastWithUndo(...)     ← BARU
│
└── [15] CONFIRMATION MODAL        ← BARU (section baru)
    ├── showConfirmationModal(message, onConfirm)
    └── closeConfirmationModal()

css/style.css
├── Category List & Delete Button  ← BARU
└── Confirmation Modal             ← BARU

index.html
└── #confirmation-modal            ← BARU (elemen modal statis)
```

### Keputusan Arsitektur

**Mengapa modal statis di HTML, bukan dibuat dinamis via JS?**
Modal dibuat sebagai elemen HTML statis dengan `hidden` attribute. Ini konsisten dengan pola `#budget-warning` yang sudah ada, memudahkan aksesibilitas (screen reader dapat menemukan elemen), dan menghindari masalah timing saat DOM belum siap.

**Mengapa snapshot Undo disimpan di closure, bukan di AppState?**
Snapshot bersifat sementara (hanya valid selama toast aktif). Menyimpannya di closure `showToastWithUndo` menjaga AppState tetap bersih dan menghindari state yang "menggantung" jika pengguna tidak mengklik Undo.

**Mengapa migrasi transaksi dan penghapusan kategori dalam satu `setState`?**
Requirement 3.3 mengharuskan atomisitas — kedua perubahan harus terjadi bersamaan untuk menghindari state inkonsisten (kategori sudah terhapus tapi transaksi masih mereferensikannya).

---

## Components and Interfaces

### 1. `deleteCategory(name: string): void`

Fungsi mutasi kategori baru di section [8] CATEGORY MUTATIONS.

```javascript
/**
 * Hapus kategori kustom dari AppState dan migrasikan transaksi terdampak.
 * Kategori DEFAULT_CATEGORIES tidak dapat dihapus.
 * @param {string} name - Nama kategori yang akan dihapus.
 */
function deleteCategory(name) {
  // Guard: jangan hapus DEFAULT_CATEGORIES
  if (DEFAULT_CATEGORIES.includes(name)) return;

  const updatedCategories = AppState.categories.filter(cat => cat !== name);
  const updatedTransactions = AppState.transactions.map(t =>
    t.category === name ? { ...t, category: 'Lainnya' } : t
  );

  setState({
    categories: updatedCategories,
    transactions: updatedTransactions,
  });
}
```

### 2. `renderCategoryList(): void`

Fungsi render baru di section [9] VIEW / RENDER MODULE. Dipanggil dari `renderAll()`.

```javascript
/**
 * Render daftar kategori kustom di dalam kartu "Tambah Kategori Kustom".
 * Menampilkan pesan kosong jika AppState.categories kosong.
 */
function renderCategoryList() {
  const container = document.getElementById('custom-category-list');
  if (!container) return;

  if (AppState.categories.length === 0) {
    container.innerHTML = `
      <p class="category-list__empty" role="status">
        Belum ada kategori kustom. Tambahkan di atas!
      </p>
    `;
    return;
  }

  container.innerHTML = AppState.categories
    .map(cat => `
      <div class="category-item" role="listitem">
        <span class="category-item__name">${escapeHtml(cat)}</span>
        <button
          class="btn btn-delete-category"
          data-category="${escapeHtml(cat)}"
          aria-label="Hapus kategori ${escapeHtml(cat)}"
          type="button"
        >
          <svg aria-hidden="true" focusable="false" width="16" height="16"
               viewBox="0 0 24 24" fill="none" stroke="currentColor"
               stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"></path>
            <path d="M10 11v6M14 11v6"></path>
            <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"></path>
          </svg>
        </button>
      </div>
    `)
    .join('');
}
```

### 3. `showToastWithUndo(message: string, undoCallback: () => void): void`

Ekstensi Toast System di section [12]. Menambahkan tombol "Urungkan" ke dalam toast.

```javascript
/**
 * Tampilkan toast notification dengan tombol Undo.
 * @param {string}   message      - Pesan yang ditampilkan.
 * @param {Function} undoCallback - Fungsi yang dipanggil saat tombol Undo diklik.
 * @param {number}   duration     - Durasi toast dalam ms (default 3000).
 */
function showToastWithUndo(message, undoCallback, duration = 3000) {
  const container = _getToastContainer();

  const toast = document.createElement('div');
  toast.className = 'toast toast--success toast--with-undo';
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <span class="toast__msg">${escapeHtml(message)}</span>
    <button class="toast__undo-btn" type="button" aria-label="Urungkan penghapusan kategori">
      Urungkan
    </button>
  `;

  container.appendChild(toast);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('toast--visible'));
  });

  const dismissTimer = setTimeout(() => _dismissToast(toast), duration);

  const undoBtn = toast.querySelector('.toast__undo-btn');
  undoBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    clearTimeout(dismissTimer);
    undoCallback();
    _dismissToast(toast);
  });

  // Klik area toast (bukan tombol undo) untuk dismiss manual
  toast.addEventListener('click', (e) => {
    if (e.target !== undoBtn) {
      clearTimeout(dismissTimer);
      _dismissToast(toast);
    }
  });
}
```

### 4. `showConfirmationModal(message: string, onConfirm: () => void): void`

Fungsi baru di section [15] CONFIRMATION MODAL.

```javascript
/**
 * Tampilkan modal konfirmasi dengan pesan dan callback konfirmasi.
 * Menerapkan focus trap dan mengembalikan fokus ke trigger element saat ditutup.
 * @param {string}   message   - Pesan yang ditampilkan di modal.
 * @param {Function} onConfirm - Callback yang dipanggil saat tombol "Hapus" diklik.
 */
function showConfirmationModal(message, onConfirm) { /* ... */ }

/**
 * Tutup modal konfirmasi dan kembalikan fokus ke trigger element.
 */
function closeConfirmationModal() { /* ... */ }
```

### 5. `handleDeleteCategory(name: string): void`

Event handler baru di section [10] EVENT HANDLERS.

```javascript
/**
 * Tangani permintaan penghapusan kategori.
 * Menampilkan modal konfirmasi, lalu mengeksekusi penghapusan jika dikonfirmasi.
 * @param {string} name - Nama kategori yang akan dihapus.
 */
function handleDeleteCategory(name) {
  showConfirmationModal(
    'Hapus kategori ini? Transaksi yang menggunakan kategori ini mungkin akan kehilangan labelnya.',
    () => {
      // Simpan snapshot sebelum penghapusan untuk Undo
      const snapshot = {
        categories: [...AppState.categories],
        transactions: AppState.transactions.map(t => ({ ...t })),
      };

      deleteCategory(name);

      showToastWithUndo('Kategori berhasil dihapus! 🗑️', () => {
        setState(snapshot);
      });
    }
  );
}
```

### 6. Elemen HTML Baru

**`#custom-category-list`** — container daftar kategori, disisipkan di dalam `section#category-form` setelah form:

```html
<!-- Di dalam section.card.card--blob-5 (Tambah Kategori Kustom) -->
<div
  id="custom-category-list"
  role="list"
  aria-label="Daftar kategori kustom"
  aria-live="polite"
  aria-relevant="additions removals"
>
  <!-- Diisi oleh renderCategoryList() -->
</div>
```

**`#confirmation-modal`** — modal statis dengan `hidden` attribute:

```html
<div
  id="confirmation-modal"
  role="dialog"
  aria-modal="true"
  aria-labelledby="modal-title"
  aria-describedby="modal-message"
  hidden
>
  <div class="modal__backdrop"></div>
  <div class="modal__panel">
    <h3 id="modal-title" class="modal__title">Konfirmasi Penghapusan</h3>
    <p id="modal-message" class="modal__message"></p>
    <div class="modal__actions">
      <button id="modal-cancel-btn" class="btn btn-secondary" type="button">Batal</button>
      <button id="modal-confirm-btn" class="btn btn-danger" type="button">Hapus</button>
    </div>
  </div>
</div>
```

---

## Data Models

### AppState (Tidak Berubah)

```typescript
interface AppState {
  transactions: Transaction[];  // Transaksi yang mungkin dimigrasikan ke 'Lainnya'
  categories:   string[];       // Custom categories — item dihapus oleh deleteCategory()
  theme:        'light' | 'dark';
  budgetLimit:  number | null;
}
```

### Transaction (Tidak Berubah)

```typescript
interface Transaction {
  id:        string;   // UUID
  name:      string;
  amount:    number;
  category:  string;   // Bisa berubah menjadi 'Lainnya' setelah migrasi
  createdAt: string;   // ISO 8601
}
```

### Undo Snapshot (Baru — Ephemeral, disimpan di closure)

```typescript
interface UndoSnapshot {
  categories:   string[];       // Salinan AppState.categories sebelum penghapusan
  transactions: Transaction[];  // Salinan AppState.transactions sebelum migrasi
}
```

Snapshot ini **tidak disimpan ke AppState atau localStorage** — hanya hidup di closure `handleDeleteCategory` selama toast aktif. Saat toast dismiss (timeout atau klik non-Undo), snapshot dibuang oleh garbage collector.

### Diagram Alur State

```
State Sebelum Hapus:
  categories: ['Belanja', 'Olahraga']
  transactions: [
    { id: '1', category: 'Belanja', ... },
    { id: '2', category: 'Olahraga', ... },
  ]

deleteCategory('Belanja') dipanggil:
  ↓
State Setelah Hapus:
  categories: ['Olahraga']
  transactions: [
    { id: '1', category: 'Lainnya', ... },  ← dimigrasikan
    { id: '2', category: 'Olahraga', ... },
  ]

Jika Undo diklik (dalam 3000ms):
  ↓
State Dipulihkan (dari snapshot):
  categories: ['Belanja', 'Olahraga']
  transactions: [
    { id: '1', category: 'Belanja', ... },
    { id: '2', category: 'Olahraga', ... },
  ]
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Penghapusan menghilangkan kategori dari daftar

*For any* array kategori kustom yang berisi setidaknya satu item, dan nama kategori yang dipilih dari array tersebut, setelah `deleteCategory(name)` dipanggil, nama kategori tersebut tidak boleh lagi muncul di `AppState.categories`.

**Validates: Requirements 3.1**

---

### Property 2: Migrasi transaksi — terdampak dimigrasikan, tidak terdampak tetap utuh

*For any* daftar transaksi dengan berbagai kategori dan nama kategori yang dihapus, setelah `deleteCategory(name)` dipanggil: (a) tidak boleh ada satu pun transaksi yang masih memiliki `category === name`, dan (b) setiap transaksi yang sebelumnya memiliki `category !== name` harus tetap memiliki nilai `category` yang sama persis seperti sebelumnya.

**Validates: Requirements 3.2, 3.7**

---

### Property 3: DEFAULT_CATEGORIES tidak dapat dihapus

*For any* nama kategori yang termasuk dalam `DEFAULT_CATEGORIES` (`'Food'`, `'Transport'`, `'Fun'`), dan untuk state `AppState` apapun yang valid, memanggil `deleteCategory(name)` tidak boleh mengubah `AppState.categories` maupun `AppState.transactions` — keduanya harus identik dengan nilai sebelum pemanggilan.

**Validates: Requirements 3.5**

---

### Property 4: Undo adalah invers sempurna dari deleteCategory

*For any* state `AppState` yang valid (dengan categories dan transactions sembarang), setelah `deleteCategory(name)` dieksekusi dan kemudian `setState(snapshot)` dipanggil dengan snapshot yang diambil sebelum penghapusan, `AppState.categories` dan `AppState.transactions` harus identik byte-per-byte dengan nilai sebelum `deleteCategory` dipanggil.

**Validates: Requirements 4.4, 5.6**

---

### Property 5: Render list adalah cerminan akurat dari AppState.categories

*For any* array `AppState.categories` (termasuk array kosong), setelah `renderCategoryList()` dipanggil: (a) setiap nama kategori di `AppState.categories` harus memiliki tepat satu elemen DOM dengan `data-category` yang sesuai di `#custom-category-list`, (b) setiap elemen tersebut harus memiliki `aria-label` yang mengandung nama kategori, dan (c) tidak boleh ada elemen DOM yang merepresentasikan kategori yang tidak ada di `AppState.categories`.

**Validates: Requirements 1.1, 1.2, 1.7, 5.2**

---

## Error Handling

### Kategori DEFAULT tidak dapat dihapus

`deleteCategory(name)` melakukan guard check `DEFAULT_CATEGORIES.includes(name)` di awal fungsi dan langsung return tanpa melakukan perubahan apapun. Tidak ada error yang dilempar — ini adalah silent no-op yang aman.

### Kategori tidak ditemukan di AppState

Jika `name` tidak ada di `AppState.categories` (misalnya karena race condition atau bug), `Array.filter` akan mengembalikan array yang sama tanpa perubahan. `setState` tetap dipanggil dengan data yang tidak berubah — tidak ada error.

### Kategori tidak digunakan oleh transaksi manapun

`Array.map` pada transaksi akan mengembalikan array yang sama (tidak ada transaksi yang dimigrasikan). Ini adalah kasus normal yang ditangani secara implisit — Requirement 3.6.

### Modal ditutup tanpa konfirmasi (Escape / klik Batal)

`closeConfirmationModal()` hanya menyembunyikan modal dan mengembalikan fokus ke trigger element. Tidak ada perubahan pada `AppState`. Event listener `keydown` untuk Escape di-attach saat modal dibuka dan di-remove saat modal ditutup untuk menghindari memory leak.

### Toast Undo setelah timeout

Setelah timer toast habis, `_dismissToast()` dipanggil dan elemen toast dihapus dari DOM. Snapshot yang tersimpan di closure menjadi unreachable dan akan di-garbage collect. Tidak ada aksi tambahan yang diperlukan.

### localStorage tidak tersedia

`persistAll()` yang dipanggil oleh `setState` sudah menangani kasus ini melalui `storage.save()` yang menggunakan try-catch. Penghapusan kategori tetap berhasil di memory meskipun tidak tersimpan ke localStorage.

---

## Testing Strategy

### Unit Tests (Example-Based)

Fokus pada skenario konkret dan edge case:

- `deleteCategory('Belanja')` dengan transaksi yang menggunakan kategori tersebut → verifikasi migrasi ke `'Lainnya'`
- `deleteCategory('Food')` (DEFAULT_CATEGORIES) → verifikasi tidak ada perubahan state
- `deleteCategory('NonExistent')` → verifikasi tidak ada error dan state tidak berubah
- `deleteCategory('Belanja')` tanpa transaksi terdampak → verifikasi kategori terhapus, transaksi tidak berubah
- `renderCategoryList()` dengan `AppState.categories = []` → verifikasi pesan kosong ditampilkan
- `renderCategoryList()` dengan beberapa kategori → verifikasi jumlah elemen DOM sesuai
- `showToastWithUndo()` → verifikasi tombol Undo ada dan dapat difokus
- `handleDeleteCategory()` → verifikasi modal muncul sebelum penghapusan

### Property-Based Tests

Menggunakan library **fast-check** (JavaScript PBT library). Setiap property test dikonfigurasi minimum **100 iterasi**.

Tag format: `Feature: delete-custom-category, Property {N}: {property_text}`

**Property 1 — Penghapusan menghilangkan kategori dari daftar**
```javascript
// Feature: delete-custom-category, Property 1: deleteCategory removes category from list
fc.assert(fc.property(
  fc.array(fc.string({ minLength: 1 }).filter(s => !DEFAULT_CATEGORIES.includes(s)), { minLength: 1 }),
  fc.integer({ min: 0 }),
  (customCategories, idx) => {
    const nameToDelete = customCategories[idx % customCategories.length];
    AppState.categories = [...customCategories];
    AppState.transactions = [];
    deleteCategory(nameToDelete);
    return !AppState.categories.includes(nameToDelete);
  }
), { numRuns: 100 });
```

**Property 2 — Migrasi transaksi terdampak dan tidak terdampak**
```javascript
// Feature: delete-custom-category, Property 2: affected transactions migrated, unaffected unchanged
const transactionArb = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1 }),
  amount: fc.float({ min: 0.01 }),
  category: fc.string({ minLength: 1 }),
  createdAt: fc.date().map(d => d.toISOString()),
});

fc.assert(fc.property(
  fc.array(transactionArb),
  fc.string({ minLength: 1 }).filter(s => !DEFAULT_CATEGORIES.includes(s)),
  (transactions, categoryName) => {
    AppState.categories = [categoryName];
    AppState.transactions = [...transactions];
    const unaffectedBefore = transactions.filter(t => t.category !== categoryName);
    deleteCategory(categoryName);
    // (a) tidak ada transaksi yang masih menggunakan categoryName
    const stillHasCategory = AppState.transactions.some(t => t.category === categoryName);
    // (b) transaksi tidak terdampak tetap sama
    const unaffectedAfter = AppState.transactions.filter(t => t.category !== 'Lainnya' || unaffectedBefore.some(u => u.id === t.id && u.category !== categoryName));
    return !stillHasCategory &&
      unaffectedBefore.every(u => AppState.transactions.find(t => t.id === u.id)?.category === u.category);
  }
), { numRuns: 100 });
```

**Property 3 — DEFAULT_CATEGORIES tidak dapat dihapus**
```javascript
// Feature: delete-custom-category, Property 3: DEFAULT_CATEGORIES cannot be deleted
fc.assert(fc.property(
  fc.constantFrom(...DEFAULT_CATEGORIES),
  fc.array(fc.string({ minLength: 1 }).filter(s => !DEFAULT_CATEGORIES.includes(s))),
  fc.array(transactionArb),
  (defaultCat, customCategories, transactions) => {
    AppState.categories = [...customCategories];
    AppState.transactions = [...transactions];
    const categoriesBefore = JSON.stringify(AppState.categories);
    const transactionsBefore = JSON.stringify(AppState.transactions);
    deleteCategory(defaultCat);
    return JSON.stringify(AppState.categories) === categoriesBefore &&
           JSON.stringify(AppState.transactions) === transactionsBefore;
  }
), { numRuns: 100 });
```

**Property 4 — Undo adalah invers sempurna dari deleteCategory**
```javascript
// Feature: delete-custom-category, Property 4: undo is perfect inverse of deleteCategory
fc.assert(fc.property(
  fc.array(fc.string({ minLength: 1 }).filter(s => !DEFAULT_CATEGORIES.includes(s)), { minLength: 1 }),
  fc.array(transactionArb),
  fc.integer({ min: 0 }),
  (customCategories, transactions, idx) => {
    AppState.categories = [...customCategories];
    AppState.transactions = [...transactions];
    const snapshot = {
      categories: [...AppState.categories],
      transactions: AppState.transactions.map(t => ({ ...t })),
    };
    const nameToDelete = customCategories[idx % customCategories.length];
    deleteCategory(nameToDelete);
    // Simulasi Undo
    setState(snapshot);
    return JSON.stringify(AppState.categories) === JSON.stringify(snapshot.categories) &&
           JSON.stringify(AppState.transactions) === JSON.stringify(snapshot.transactions);
  }
), { numRuns: 100 });
```

**Property 5 — Render list adalah cerminan akurat dari AppState.categories**
```javascript
// Feature: delete-custom-category, Property 5: rendered list accurately mirrors AppState.categories
fc.assert(fc.property(
  fc.array(fc.string({ minLength: 1 }).filter(s => !DEFAULT_CATEGORIES.includes(s)), { maxLength: 10 }),
  (customCategories) => {
    // Setup DOM container
    document.body.innerHTML = '<div id="custom-category-list"></div>';
    AppState.categories = [...customCategories];
    renderCategoryList();
    const items = document.querySelectorAll('[data-category]');
    // (a) jumlah elemen sesuai
    if (items.length !== customCategories.length) return false;
    // (b) setiap kategori ada di DOM dengan aria-label yang benar
    for (const cat of customCategories) {
      const btn = document.querySelector(`[data-category="${cat}"]`);
      if (!btn) return false;
      if (!btn.getAttribute('aria-label')?.includes(cat)) return false;
    }
    // (c) tidak ada DEFAULT_CATEGORIES di DOM
    for (const def of DEFAULT_CATEGORIES) {
      if (document.querySelector(`[data-category="${def}"]`)) return false;
    }
    return true;
  }
), { numRuns: 100 });
```

### Integration Tests

- Alur lengkap: klik delete button → modal muncul → klik "Hapus" → toast muncul → UI diperbarui
- Alur Undo: klik delete button → konfirmasi → klik "Urungkan" → state dipulihkan → UI kembali ke kondisi awal
- Persistensi: setelah penghapusan, reload halaman → kategori tidak muncul lagi
- Aksesibilitas: focus trap di modal, Escape menutup modal, fokus kembali ke trigger element

### Accessibility Tests

- Verifikasi `aria-label` pada delete button mengandung nama kategori
- Verifikasi `role="dialog"` dan `aria-modal="true"` pada modal
- Verifikasi tombol Undo dapat difokus dan diaktifkan dengan Enter/Space
- Verifikasi focus trap: Tab di dalam modal tidak keluar ke elemen di belakang modal
