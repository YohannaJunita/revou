# Implementation Plan: Delete Custom Category

## Overview

Implementasi fitur Delete Custom Category pada aplikasi Expense & Budget Visualizer (vanilla HTML/CSS/JS). Fitur ini mengikuti pola `setState → renderAll → persistAll` yang sudah ada, dengan menambahkan komponen baru: category list dengan delete button, confirmation modal bergaya glassmorphism, toast dengan tombol Undo, dan handler penghapusan lengkap.

## Tasks

- [x] 1. Tambah elemen HTML statis di `index.html`
  - Sisipkan `<div id="custom-category-list" role="list" aria-label="Daftar kategori kustom" aria-live="polite" aria-relevant="additions removals"></div>` di dalam `section.card.card--blob-5` (Tambah Kategori Kustom), setelah elemen `<form id="category-form">`.
  - Sisipkan elemen `<div id="confirmation-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-message" hidden>` beserta struktur dalamnya (`.modal__backdrop`, `.modal__panel`, `#modal-title`, `#modal-message`, `#modal-cancel-btn`, `#modal-confirm-btn`) sebelum tag `</body>`.
  - Struktur modal mengacu pada desain di `design.md` bagian "Elemen HTML Baru".
  - _Requirements: 1.1, 2.1, 2.3, 2.8_

- [x] 2. Tambah CSS untuk Category List dan Delete Button di `css/style.css`
  - [x] 2.1 Tambah styles untuk `.category-item`, `.category-item__name`, dan `.category-list__empty`
    - `.category-item`: flexbox row, `align-items: center`, `justify-content: space-between`, padding `var(--space-sm) var(--space-md)`, border-radius `var(--radius-md)`, transisi `background 0.25s ease`.
    - `.category-item__name`: `flex: 1`, `font-weight: 600`, `font-family: var(--font-heading)`.
    - `.category-list__empty`: `color: var(--color-text-muted)`, `font-style: italic`, `padding: var(--space-md) 0`, `text-align: center`.
    - _Requirements: 1.1, 1.8_

  - [x] 2.2 Tambah styles untuk `.btn-delete-category` (delete button dengan hover visibility)
    - Default state: `opacity: 0`, `color: var(--color-error)`, `background: transparent`, `border: none`, `min-height: var(--touch-target)`, `min-width: var(--touch-target)`, `border-radius: var(--radius-sm)`, `transition: opacity 0.25s ease, background 0.25s ease, transform 0.25s ease`.
    - `.category-item:hover .btn-delete-category` dan `.btn-delete-category:focus-visible`: `opacity: 1`.
    - `.btn-delete-category:hover`: `background: rgba(239, 68, 68, 0.12)`, `transform: scale(1.1)`.
    - `focus-visible` outline menggunakan `var(--color-error)`.
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7, 6.1, 6.4, 6.7_

  - [x] 2.3 Tambah styles untuk `#confirmation-modal`, `.modal__backdrop`, `.modal__panel`, `.modal__title`, `.modal__message`, `.modal__actions`, dan `.btn-danger`
    - `#confirmation-modal`: `position: fixed`, `inset: 0`, `z-index: 1000`, `display: flex`, `align-items: center`, `justify-content: center`.
    - `#confirmation-modal[hidden]`: `display: none`.
    - `.modal__backdrop`: `position: absolute`, `inset: 0`, `background: rgba(0,0,0,0.45)`, `backdrop-filter: blur(4px)`.
    - `.modal__panel`: glassmorphism — `background: var(--glass-bg)`, `backdrop-filter: blur(var(--glass-blur))`, `border: 1px solid var(--glass-border)`, `border-radius: var(--radius-xl)`, `box-shadow: var(--shadow-glass)`, `padding: var(--space-xl)`, `position: relative`, `z-index: 1`, `max-width: 420px`, `width: 90%`.
    - `.modal__actions`: flexbox row, `gap: var(--space-md)`, `margin-top: var(--space-lg)`.
    - `.btn-danger`: gradient merah — `background: linear-gradient(135deg, #ef4444, #dc2626)`, `color: #fff`, `box-shadow: 0 4px 15px rgba(239,68,68,0.40)`.
    - _Requirements: 2.6, 2.8, 6.2, 6.5, 6.6_

  - [x] 2.4 Tambah styles untuk `.toast--with-undo` dan `.toast__undo-btn`
    - `.toast--with-undo`: `display: flex`, `align-items: center`, `gap: var(--space-sm)`.
    - `.toast__undo-btn`: `background: rgba(255,255,255,0.20)`, `border: 1px solid rgba(255,255,255,0.40)`, `color: #fff`, `border-radius: var(--radius-sm)`, `padding: 2px 10px`, `font-size: var(--font-size-sm)`, `font-weight: 600`, `cursor: pointer`, `min-height: var(--touch-target)`, `transition: background 0.2s ease`.
    - `.toast__undo-btn:hover`: `background: rgba(255,255,255,0.35)`.
    - `.toast__undo-btn:focus-visible`: outline `2px solid #fff`.
    - _Requirements: 4.3, 4.7_

- [x] 3. Implementasi `deleteCategory(name)` di `js/script.js` — section [8] CATEGORY MUTATIONS
  - Tambahkan fungsi `deleteCategory(name)` setelah fungsi `addCategory(name)` yang sudah ada.
  - Guard: `if (DEFAULT_CATEGORIES.includes(name)) return;` — silent no-op untuk DEFAULT_CATEGORIES.
  - Filter `AppState.categories` untuk menghilangkan `name`.
  - Map `AppState.transactions`: transaksi dengan `category === name` diubah `category`-nya menjadi `'Lainnya'`, transaksi lain tidak berubah.
  - Panggil `setState({ categories: updatedCategories, transactions: updatedTransactions })` dalam satu pemanggilan (atomis).
  - Implementasi mengacu pada pseudocode di `design.md` bagian "Components and Interfaces — 1. deleteCategory".
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [ ]* 3.1 Tulis test cases untuk `deleteCategory(name)`
    - **Unit test**: `deleteCategory('Belanja')` dengan transaksi terdampak → verifikasi `'Belanja'` hilang dari `AppState.categories` dan transaksi dimigrasikan ke `'Lainnya'`.
    - **Unit test**: `deleteCategory('Food')` (DEFAULT_CATEGORIES) → verifikasi `AppState.categories` dan `AppState.transactions` tidak berubah.
    - **Unit test**: `deleteCategory('NonExistent')` → verifikasi tidak ada error dan state tidak berubah.
    - **Unit test**: `deleteCategory('Belanja')` tanpa transaksi terdampak → verifikasi kategori terhapus, transaksi tidak berubah.
    - **Property 1**: Untuk sembarang array kategori kustom (min 1 item) dan nama yang dipilih dari array tersebut, setelah `deleteCategory(name)`, nama tersebut tidak boleh ada di `AppState.categories`. — **Validates: Requirements 3.1**
    - **Property 2**: Untuk sembarang daftar transaksi dan nama kategori yang dihapus: (a) tidak ada transaksi yang masih `category === name`, (b) transaksi yang sebelumnya `category !== name` tetap sama. — **Validates: Requirements 3.2, 3.7**
    - **Property 3**: Untuk sembarang nama dari `DEFAULT_CATEGORIES` dan state apapun, `deleteCategory(name)` tidak mengubah `AppState.categories` maupun `AppState.transactions`. — **Validates: Requirements 3.5**

- [x] 4. Implementasi `renderCategoryList()` di `js/script.js` — section [9] VIEW / RENDER MODULE
  - Tambahkan fungsi `renderCategoryList()` setelah `renderCategoryOptions()` yang sudah ada.
  - Ambil elemen `#custom-category-list`; return early jika tidak ditemukan.
  - Jika `AppState.categories.length === 0`: render pesan kosong dengan `role="status"` dan class `category-list__empty`.
  - Jika ada kategori: render setiap item sebagai `<div class="category-item" role="listitem">` berisi `<span class="category-item__name">` dan `<button class="btn btn-delete-category" data-category="..." aria-label="Hapus kategori ...">` dengan ikon SVG tempat sampah.
  - Gunakan `escapeHtml()` untuk semua output dinamis (nama kategori di teks, `data-category`, dan `aria-label`).
  - Implementasi mengacu pada pseudocode di `design.md` bagian "Components and Interfaces — 2. renderCategoryList".
  - _Requirements: 1.1, 1.2, 1.3, 1.7, 1.8_

  - [ ]* 4.1 Tulis test cases untuk `renderCategoryList()`
    - **Unit test**: `AppState.categories = []` → verifikasi pesan kosong ditampilkan di `#custom-category-list`.
    - **Unit test**: `AppState.categories = ['Belanja', 'Olahraga']` → verifikasi 2 elemen `.category-item` dengan `data-category` yang sesuai.
    - **Unit test**: Verifikasi `aria-label` setiap delete button mengandung nama kategori.
    - **Property 5**: Untuk sembarang array `AppState.categories` (termasuk kosong): (a) jumlah elemen `[data-category]` sama dengan panjang array, (b) setiap kategori punya tepat satu elemen dengan `data-category` yang sesuai dan `aria-label` yang mengandung nama kategori, (c) tidak ada elemen yang merepresentasikan kategori yang tidak ada di array. — **Validates: Requirements 1.1, 1.2, 1.7**

- [x] 5. Update `renderAll()` untuk memanggil `renderCategoryList()`
  - Tambahkan pemanggilan `renderCategoryList()` di dalam fungsi `renderAll()` yang sudah ada, setelah `renderCategoryOptions()`.
  - Tidak ada perubahan lain pada `renderAll()`.
  - _Requirements: 5.1, 5.2_

- [x] 6. Implementasi `showConfirmationModal()` dan `closeConfirmationModal()` di `js/script.js` — section [15] CONFIRMATION MODAL (section baru)
  - Buat section baru `// [15] CONFIRMATION MODAL` setelah section [14] PARALLAX BACKGROUND BLOBS.
  - Deklarasikan variabel modul: `let _modalTriggerEl = null` (menyimpan elemen yang memicu modal untuk dikembalikan fokusnya).
  - `showConfirmationModal(message, onConfirm)`:
    - Ambil elemen `#confirmation-modal` dan `#modal-message`; return early jika tidak ditemukan.
    - Set `#modal-message.textContent = message`.
    - Simpan `document.activeElement` ke `_modalTriggerEl`.
    - Hapus `hidden` attribute dari modal.
    - Fokuskan tombol `#modal-cancel-btn` (atau `#modal-confirm-btn`).
    - Pasang event listener `click` pada `#modal-confirm-btn` (one-time): panggil `onConfirm()` lalu `closeConfirmationModal()`.
    - Pasang event listener `click` pada `#modal-cancel-btn` (one-time): panggil `closeConfirmationModal()`.
    - Pasang event listener `click` pada `.modal__backdrop` (one-time): panggil `closeConfirmationModal()`.
    - Pasang event listener `keydown` untuk focus trap dan Escape: Tab/Shift+Tab menjebak fokus di dalam `.modal__panel`; Escape memanggil `closeConfirmationModal()`. Event listener ini di-remove saat modal ditutup.
  - `closeConfirmationModal()`:
    - Set `hidden` attribute pada `#confirmation-modal`.
    - Kembalikan fokus ke `_modalTriggerEl` jika ada.
    - Set `_modalTriggerEl = null`.
    - Remove event listener `keydown` yang dipasang saat modal dibuka.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.7, 6.2, 6.3_

- [x] 7. Implementasi `showToastWithUndo()` di `js/script.js` — section [12] TOAST NOTIFICATION SYSTEM
  - Tambahkan fungsi `showToastWithUndo(message, undoCallback, duration = 3000)` setelah fungsi `showToast()` yang sudah ada.
  - Buat elemen toast dengan class `toast toast--success toast--with-undo` dan `role="status"`.
  - Inner HTML: `<span class="toast__msg">` + `<button class="toast__undo-btn" type="button" aria-label="Urungkan penghapusan kategori">Urungkan</button>`.
  - Gunakan `escapeHtml()` untuk `message`.
  - Tambahkan ke container via `_getToastContainer()`, trigger entrance animation dengan double `requestAnimationFrame`.
  - Set `dismissTimer = setTimeout(() => _dismissToast(toast), duration)`.
  - Event listener pada `.toast__undo-btn` (click): `clearTimeout(dismissTimer)`, panggil `undoCallback()`, panggil `_dismissToast(toast)`.
  - Event listener pada toast (click, bukan tombol undo): `clearTimeout(dismissTimer)`, panggil `_dismissToast(toast)`.
  - Implementasi mengacu pada pseudocode di `design.md` bagian "Components and Interfaces — 3. showToastWithUndo".
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ]* 7.1 Tulis test cases untuk `showToastWithUndo()`
    - **Unit test**: Verifikasi toast muncul di DOM dengan class `toast--with-undo` dan tombol `.toast__undo-btn` yang dapat difokus.
    - **Unit test**: Klik tombol "Urungkan" → verifikasi `undoCallback` dipanggil dan toast dihapus dari DOM.
    - **Unit test**: Verifikasi toast auto-dismiss setelah durasi habis tanpa klik Undo.

- [x] 8. Implementasi `handleDeleteCategory(name)` di `js/script.js` — section [10] EVENT HANDLERS
  - Tambahkan fungsi `handleDeleteCategory(name)` setelah `handleThemeToggle()` yang sudah ada.
  - Ambil snapshot state sebelum penghapusan: `{ categories: [...AppState.categories], transactions: AppState.transactions.map(t => ({ ...t })) }`.
  - Panggil `showConfirmationModal(message, onConfirm)` dengan:
    - `message`: `'Hapus kategori ini? Transaksi yang menggunakan kategori ini mungkin akan kehilangan labelnya.'`
    - `onConfirm`: callback yang memanggil `deleteCategory(name)` lalu `showToastWithUndo('Kategori berhasil dihapus! 🗑️', () => setState(snapshot))`.
  - Snapshot diambil di dalam callback `onConfirm` (setelah modal dikonfirmasi, sebelum `deleteCategory` dipanggil) agar akurat.
  - Implementasi mengacu pada pseudocode di `design.md` bagian "Components and Interfaces — 5. handleDeleteCategory".
  - _Requirements: 2.1, 2.2, 3.1, 4.1, 4.3, 4.4, 5.6_

  - [ ]* 8.1 Tulis test cases untuk `handleDeleteCategory(name)`
    - **Unit test**: Panggil `handleDeleteCategory('Belanja')` → verifikasi `showConfirmationModal` dipanggil (modal muncul) sebelum `deleteCategory` dieksekusi.
    - **Unit test**: Setelah konfirmasi → verifikasi `deleteCategory` dipanggil dan toast dengan tombol Undo muncul.
    - **Property 4**: Untuk sembarang state valid, setelah `deleteCategory(name)` dieksekusi dan `setState(snapshot)` dipanggil dengan snapshot sebelum penghapusan, `AppState.categories` dan `AppState.transactions` harus identik dengan nilai sebelum `deleteCategory` dipanggil. — **Validates: Requirements 4.4, 5.6**

- [x] 9. Daftarkan event listener untuk delete buttons via event delegation di `js/script.js`
  - Di dalam fungsi `init()`, setelah event listener `categoryForm` yang sudah ada, tambahkan event delegation pada `#custom-category-list`.
  - Handler: ambil `event.target.closest('.btn-delete-category')`; jika ada, baca `dataset.category` dan panggil `handleDeleteCategory(categoryName)`.
  - Gunakan `closest()` agar klik pada ikon SVG di dalam tombol tetap terdeteksi.
  - Tambahkan juga event listener pada `#modal-cancel-btn` dan `#modal-confirm-btn` tidak diperlukan di sini (sudah dikelola oleh `showConfirmationModal`).
  - _Requirements: 1.2, 6.1_

- [x] 10. Checkpoint — Verifikasi integrasi end-to-end
  - Pastikan semua fungsi baru terhubung: `renderAll()` memanggil `renderCategoryList()`, `init()` mendaftarkan event listener pada `#custom-category-list`, `handleDeleteCategory` memanggil `showConfirmationModal` → `deleteCategory` → `showToastWithUndo`.
  - Verifikasi alur lengkap secara manual: tambah kategori kustom → kategori muncul di list → klik delete → modal muncul → konfirmasi → kategori hilang dari list dan dropdown → toast dengan Undo muncul → klik Undo → kategori kembali.
  - Verifikasi alur Escape: buka modal → tekan Escape → modal tertutup, state tidak berubah.
  - Verifikasi aksesibilitas: Tab masuk ke modal → fokus terjebak di dalam modal → Escape menutup modal → fokus kembali ke delete button.
  - Pastikan semua test cases yang didokumentasikan di task 3.1, 4.1, 7.1, dan 8.1 telah diverifikasi.
  - Pastikan semua test cases lulus, tanyakan kepada pengguna jika ada pertanyaan.

## Notes

- Tasks bertanda `*` bersifat opsional dan dapat dilewati untuk MVP yang lebih cepat.
- Setiap task mereferensikan requirements spesifik untuk keterlacakan.
- Tidak ada test framework baru yang perlu di-setup — test cases didokumentasikan sebagai panduan verifikasi manual atau dapat dijalankan dengan script sederhana di browser console.
- Semua perubahan state harus melalui `setState()` untuk menjamin `renderAll()` dan `persistAll()` dipanggil secara otomatis.
- Gunakan `escapeHtml()` untuk semua output dinamis ke `innerHTML` guna mencegah XSS.
- Property tests mengacu pada library **fast-check** seperti yang didokumentasikan di `design.md` bagian "Testing Strategy".
