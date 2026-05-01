/**
 * Expense & Budget Visualizer — js/script.js
 *
 * Arsitektur: MVC ringan (single-file)
 *
 * Struktur modul:
 * ─────────────────────────────────────────────────────────────
 *  [1] CONSTANTS
 *      - DEFAULT_CATEGORIES
 *      - LOCAL STORAGE KEYS
 *
 *  [2] MODEL — AppState
 *      - AppState (single source of truth)
 *      - setState(patch)
 *
 *  [3] STORAGE MODULE
 *      - storage.isAvailable()
 *      - storage.save(key, value)
 *      - storage.load(key, defaultValue)
 *
 *  [4] PERSISTENCE
 *      - persistAll()
 *      - loadAll()
 *
 *  [5] VALIDATOR MODULE
 *      - validateTransaction(name, amount, category)
 *      - validateCategory(name, existingCategories)
 *      - validateBudgetLimit(value)
 *
 *  [6] CALCULATION / BUSINESS LOGIC
 *      - calculateTotal(transactions)
 *      - aggregateByCategory(transactions)
 *      - shouldShowWarning(total, budgetLimit)
 *
 *  [7] TRANSACTION MUTATIONS
 *      - addTransaction(name, amount, category)
 *      - deleteTransaction(id)
 *
 *  [8] CATEGORY MUTATIONS
 *      - addCategory(name)
 *
 *  [9] VIEW / RENDER MODULE
 *      - renderBalance()
 *      - renderTransactionList()
 *      - renderChart()
 *      - renderCategoryOptions()
 *      - renderWarning()
 *      - renderTheme()
 *      - renderAll()
 *
 * [10] EVENT HANDLERS
 *      - handleAddTransaction(event)
 *      - handleDeleteTransaction(id)
 *      - handleAddCategory(event)
 *      - handleSetBudgetLimit(event)
 *      - handleThemeToggle()
 *
 * [11] INITIALISATION
 *      - init()
 *      - DOMContentLoaded listener
 * ─────────────────────────────────────────────────────────────
 */

// ─────────────────────────────────────────────────────────────
// [1] CONSTANTS
// ─────────────────────────────────────────────────────────────

/** Kategori bawaan yang selalu tersedia (tidak disimpan ke Local Storage). */
const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

/** Kunci-kunci Local Storage yang digunakan oleh aplikasi. */
const STORAGE_KEYS = {
  TRANSACTIONS: 'ebv_transactions',
  CATEGORIES:   'ebv_categories',
  THEME:        'ebv_theme',
  BUDGET_LIMIT: 'ebv_budget_limit',
};

// ─────────────────────────────────────────────────────────────
// [2] MODEL — AppState
// ─────────────────────────────────────────────────────────────

/**
 * Sumber kebenaran tunggal (single source of truth) untuk seluruh data aplikasi.
 * Semua perubahan state harus dilakukan melalui setState(patch).
 *
 * @type {{ transactions: Transaction[], categories: string[], theme: 'light'|'dark', budgetLimit: number|null }}
 */
const AppState = {
  transactions: [],   // Transaction[]
  categories: [],     // string[] (custom categories only)
  theme: 'light',     // 'light' | 'dark'
  budgetLimit: null,  // number | null
};

/**
 * Merge patch ke AppState, lalu trigger render dan persistensi.
 * @param {Partial<typeof AppState>} patch - Objek berisi field yang ingin diubah.
 */
function setState(patch) {
  Object.assign(AppState, patch);
  if (typeof renderAll === 'function') {
    renderAll();
  }
  persistAll();
}

// ─────────────────────────────────────────────────────────────
// [3] STORAGE MODULE
// ─────────────────────────────────────────────────────────────

const storage = {
  /**
   * Cek apakah localStorage tersedia di browser saat ini.
   * Dilakukan dengan mencoba menulis dan menghapus item test.
   * @returns {boolean} true jika localStorage dapat digunakan, false jika tidak.
   */
  isAvailable() {
    const TEST_KEY = '__ebv_storage_test__';
    try {
      localStorage.setItem(TEST_KEY, '1');
      localStorage.removeItem(TEST_KEY);
      return true;
    } catch (e) {
      return false;
    }
  },

  /**
   * Serialisasi value ke JSON string lalu simpan ke localStorage[key].
   * @param {string} key   - Kunci penyimpanan.
   * @param {*}      value - Nilai yang akan disimpan (akan di-JSON.stringify).
   */
  save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },

  /**
   * Baca nilai dari localStorage[key] dan parse sebagai JSON.
   * Kembalikan defaultValue jika key tidak ada atau data JSON korup.
   * @param {string} key          - Kunci penyimpanan.
   * @param {*}      defaultValue - Nilai fallback jika key tidak ada atau parse gagal.
   * @returns {*} Nilai yang tersimpan, atau defaultValue.
   */
  load(key, defaultValue) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return defaultValue;
      return JSON.parse(raw);
    } catch (e) {
      console.warn(`[EBV] Gagal membaca key "${key}" dari localStorage:`, e);
      return defaultValue;
    }
  },
};

// ─────────────────────────────────────────────────────────────
// [4] PERSISTENCE
// ─────────────────────────────────────────────────────────────

/**
 * Simpan semua field AppState ke localStorage via modul storage.
 */
function persistAll() {
  storage.save(STORAGE_KEYS.TRANSACTIONS, AppState.transactions);
  storage.save(STORAGE_KEYS.CATEGORIES, AppState.categories);
  storage.save(STORAGE_KEYS.THEME, AppState.theme);
  storage.save(STORAGE_KEYS.BUDGET_LIMIT, AppState.budgetLimit);
}

/**
 * Baca semua data dari localStorage dan isi AppState.
 * Gunakan nilai default jika key tidak ada atau data korup.
 */
function loadAll() {
  AppState.transactions = storage.load(STORAGE_KEYS.TRANSACTIONS, []);
  AppState.categories   = storage.load(STORAGE_KEYS.CATEGORIES, []);
  AppState.theme        = storage.load(STORAGE_KEYS.THEME, 'light');
  AppState.budgetLimit  = storage.load(STORAGE_KEYS.BUDGET_LIMIT, null);
}

// ─────────────────────────────────────────────────────────────
// [5] VALIDATOR MODULE
// ─────────────────────────────────────────────────────────────

/**
 * Validasi field form transaksi.
 * Mengumpulkan semua error sekaligus (tidak short-circuit).
 *
 * @param {string} name     - Nama item pengeluaran.
 * @param {*}      amount   - Jumlah pengeluaran (akan dicek tipe dan nilai).
 * @param {string} category - Kategori yang dipilih.
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateTransaction(name, amount, category) {
  const errors = [];

  // Validasi name: tidak boleh kosong atau hanya whitespace
  if (typeof name !== 'string' || name.trim() === '') {
    errors.push('Item name cannot be empty.');
  }

  // Validasi amount: harus berupa angka dan lebih besar dari 0
  const numAmount = Number(amount);
  if (amount === '' || amount === null || amount === undefined || isNaN(numAmount)) {
    errors.push('Amount must be a number.');
  } else if (numAmount <= 0) {
    errors.push('Amount must be greater than 0.');
  }

  // Validasi category: tidak boleh kosong / tidak terpilih
  if (typeof category !== 'string' || category.trim() === '') {
    errors.push('Please select a category.');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validasi nama kategori kustom.
 *
 * @param {string}   name               - Nama kategori yang akan ditambahkan.
 * @param {string[]} existingCategories - Daftar kategori yang sudah ada.
 * @returns {{ valid: boolean, error: string | null }}
 */
function validateCategory(name, existingCategories) {
  // Validasi: tidak boleh kosong atau hanya whitespace
  if (typeof name !== 'string' || name.trim() === '') {
    return { valid: false, error: 'Category name cannot be empty.' };
  }

  // Validasi: belum ada di daftar (perbandingan case-insensitive)
  const nameLower = name.trim().toLowerCase();
  const isDuplicate = existingCategories.some(
    (cat) => cat.toLowerCase() === nameLower
  );
  if (isDuplicate) {
    return { valid: false, error: `Category "${name.trim()}" already exists.` };
  }

  return { valid: true, error: null };
}

/**
 * Validasi nilai batas pengeluaran.
 *
 * @param {*} value - Nilai batas yang akan divalidasi.
 * @returns {{ valid: boolean, error: string | null }}
 */
function validateBudgetLimit(value) {
  const numValue = Number(value);

  if (value === '' || value === null || value === undefined || isNaN(numValue)) {
    return { valid: false, error: 'Spending limit must be a number.' };
  }

  if (numValue <= 0) {
    return { valid: false, error: 'Spending limit must be greater than 0.' };
  }

  return { valid: true, error: null };
}

// ─────────────────────────────────────────────────────────────
// [6] CALCULATION / BUSINESS LOGIC
// ─────────────────────────────────────────────────────────────

/**
 * Hitung total pengeluaran dari seluruh transaksi.
 * @param {Transaction[]} transactions - Daftar transaksi.
 * @returns {number} Jumlah total dari field `amount` semua transaksi; 0 untuk array kosong.
 */
function calculateTotal(transactions) {
  return transactions.reduce((sum, t) => sum + t.amount, 0);
}

/**
 * Kelompokkan transaksi per kategori dan jumlahkan amount-nya.
 * Menghasilkan format yang kompatibel dengan Chart.js.
 * @param {Transaction[]} transactions - Daftar transaksi.
 * @returns {{ labels: string[], data: number[] }} Data agregasi per kategori.
 */
function aggregateByCategory(transactions) {
  const totals = {};
  for (const t of transactions) {
    totals[t.category] = (totals[t.category] ?? 0) + t.amount;
  }
  const labels = Object.keys(totals);
  const data = labels.map((label) => totals[label]);
  return { labels, data };
}

/**
 * Tentukan apakah banner peringatan batas pengeluaran harus ditampilkan.
 * @param {number}      total       - Total pengeluaran saat ini.
 * @param {number|null} budgetLimit - Batas pengeluaran; null berarti belum diset.
 * @returns {boolean} true jika total melebihi batas dan batas sudah diset; false jika tidak.
 */
function shouldShowWarning(total, budgetLimit) {
  if (budgetLimit === null) return false;
  return total > budgetLimit;
}

// ─────────────────────────────────────────────────────────────
// [7] TRANSACTION MUTATIONS
// ─────────────────────────────────────────────────────────────

/**
 * Tambahkan transaksi baru ke AppState.
 * @param {string} name     - Nama item pengeluaran (akan di-trim).
 * @param {number|string} amount   - Jumlah pengeluaran (akan dikonversi ke Number).
 * @param {string} category - Kategori transaksi.
 */
function addTransaction(name, amount, category) {
  const newTransaction = {
    id: crypto.randomUUID(),
    name: name.trim(),
    amount: Number(amount),
    category: category,
    createdAt: new Date().toISOString(),
  };
  setState({ transactions: [...AppState.transactions, newTransaction] });
}

/**
 * Hapus transaksi dari AppState berdasarkan id.
 * @param {string} id - UUID transaksi yang akan dihapus.
 */
function deleteTransaction(id) {
  setState({
    transactions: AppState.transactions.filter((t) => t.id !== id),
  });
}

// ─────────────────────────────────────────────────────────────
// [8] CATEGORY MUTATIONS
// ─────────────────────────────────────────────────────────────

/**
 * Tambahkan kategori kustom baru ke AppState.
 * @param {string} name - Nama kategori yang akan ditambahkan (akan di-trim).
 */
function addCategory(name) {
  setState({ categories: [...AppState.categories, name.trim()] });
}

/**
 * Hapus kategori kustom dari AppState dan migrasikan transaksi terdampak ke 'Lainnya'.
 * Kategori DEFAULT_CATEGORIES tidak dapat dihapus (silent no-op).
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

// ─────────────────────────────────────────────────────────────
// [9] VIEW / RENDER MODULE
// ─────────────────────────────────────────────────────────────

/** Instance Chart.js yang aktif; null jika belum dibuat. */
let chartInstance = null;

/**
 * Perbarui tampilan total pengeluaran di elemen #total-balance.
 * Format: "Rp {total}" menggunakan locale id-ID.
 * Fitur: count-up animation dari nilai lama ke nilai baru + green flash indicator.
 * Requirements: 3.1, 3.2, 3.3, 3.5
 */

/** Menyimpan nilai yang sedang ditampilkan untuk keperluan animasi count-up. */
let _displayedBalance = 0;

/** ID dari animasi count-up yang sedang berjalan (untuk cancel jika ada update baru). */
let _countUpRafId = null;

function renderBalance() {
  const target = calculateTotal(AppState.transactions);
  const el = document.getElementById('total-balance');
  if (!el) return;

  // Batalkan animasi sebelumnya jika masih berjalan
  if (_countUpRafId !== null) {
    cancelAnimationFrame(_countUpRafId);
    _countUpRafId = null;
  }

  const start     = _displayedBalance;
  const delta     = target - start;
  const duration  = Math.min(1400, Math.max(600, Math.abs(delta) / 500 * 1000));
  const startTime = performance.now();

  // Easing: easeOutExpo — cepat di awal, melambat di akhir
  function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function tick(now) {
    const elapsed  = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased    = easeOutExpo(progress);
    const current  = Math.round(start + delta * eased);

    el.textContent = `Rp ${current.toLocaleString('id-ID')}`;

    if (progress < 1) {
      _countUpRafId = requestAnimationFrame(tick);
    } else {
      // Animasi selesai — pastikan nilai akhir tepat
      _displayedBalance = target;
      el.textContent = `Rp ${target.toLocaleString('id-ID')}`;
      _countUpRafId = null;
    }
  }

  // Tambahkan green flash hanya saat nilai naik
  if (delta > 0) {
    el.classList.remove('balance--flash');
    // Force reflow agar animasi CSS bisa di-restart
    void el.offsetWidth;
    el.classList.add('balance--flash');
    el.addEventListener('animationend', () => {
      el.classList.remove('balance--flash');
    }, { once: true });
  }

  _countUpRafId = requestAnimationFrame(tick);
}

/**
 * Render ulang seluruh daftar transaksi di elemen #transaction-list.
 * Setiap item menampilkan nama, jumlah, kategori, dan tombol hapus.
 * Tampilkan pesan kosong jika tidak ada transaksi.
 * Requirements: 2.1, 2.2, 2.3, 2.6
 */
function renderTransactionList() {
  const list = document.getElementById('transaction-list');
  if (!list) return;

  if (AppState.transactions.length === 0) {
    list.innerHTML = `
      <li class="transaction-empty" role="status" aria-label="Transaction list is empty">
        <div class="empty-state">
          <div class="empty-state__illustration" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 180" fill="none" role="img" aria-label="Kucing sedang bersantai">
              <!-- Bantal / alas tidur -->
              <ellipse cx="100" cy="155" rx="72" ry="18" fill="#fde8f0" opacity="0.7"/>
              <!-- Tubuh kucing -->
              <ellipse cx="100" cy="118" rx="42" ry="34" fill="#fbc8dc"/>
              <!-- Kepala kucing -->
              <circle cx="100" cy="78" r="30" fill="#fbc8dc"/>
              <!-- Telinga kiri -->
              <polygon points="74,56 66,36 86,52" fill="#fbc8dc"/>
              <polygon points="76,55 70,42 84,53" fill="#f9a8c9"/>
              <!-- Telinga kanan -->
              <polygon points="126,56 134,36 114,52" fill="#fbc8dc"/>
              <polygon points="124,55 130,42 116,53" fill="#f9a8c9"/>
              <!-- Mata tertutup (tidur) — kiri -->
              <path d="M88 76 Q92 72 96 76" stroke="#c2607a" stroke-width="2.2" stroke-linecap="round" fill="none"/>
              <!-- Mata tertutup (tidur) — kanan -->
              <path d="M104 76 Q108 72 112 76" stroke="#c2607a" stroke-width="2.2" stroke-linecap="round" fill="none"/>
              <!-- Hidung -->
              <ellipse cx="100" cy="83" rx="3.5" ry="2.5" fill="#e8789a"/>
              <!-- Mulut senyum -->
              <path d="M96 86 Q100 90 104 86" stroke="#c2607a" stroke-width="1.8" stroke-linecap="round" fill="none"/>
              <!-- Kumis kiri -->
              <line x1="72" y1="82" x2="93" y2="84" stroke="#c2607a" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/>
              <line x1="72" y1="87" x2="93" y2="86" stroke="#c2607a" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/>
              <!-- Kumis kanan -->
              <line x1="128" y1="82" x2="107" y2="84" stroke="#c2607a" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/>
              <line x1="128" y1="87" x2="107" y2="86" stroke="#c2607a" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/>
              <!-- Ekor melingkar -->
              <path d="M142 130 Q165 110 155 140 Q148 158 135 148" stroke="#f9a8c9" stroke-width="7" stroke-linecap="round" fill="none"/>
              <!-- Kaki depan kiri -->
              <ellipse cx="80" cy="148" rx="12" ry="8" fill="#fbc8dc"/>
              <!-- Kaki depan kanan -->
              <ellipse cx="120" cy="148" rx="12" ry="8" fill="#fbc8dc"/>
              <!-- Bintang kecil dekoratif -->
              <text x="152" y="62" font-size="14" fill="#fbbf24" opacity="0.8">✦</text>
              <text x="38" y="70" font-size="10" fill="#a78bfa" opacity="0.7">✦</text>
              <text x="160" y="90" font-size="8" fill="#f9a8c9" opacity="0.9">✦</text>
            </svg>
          </div>
          <p class="empty-state__title">Start tracking your expenses here!</p>
          <p class="empty-state__subtitle">Don't let your expenses go untracked.</p>
        </div>
      </li>
    `;
    return;
  }

  list.innerHTML = AppState.transactions
    .map((t) => `
      <li class="transaction-item">
        <div class="transaction-info">
          <span class="transaction-name">${escapeHtml(t.name)}</span>
          <span class="transaction-meta">${escapeHtml(formatCategoryLabel(t.category))}</span>
        </div>
        <span class="transaction-amount">Rp ${t.amount.toLocaleString('id-ID')}</span>
        <button
          class="btn btn-delete"
          data-id="${t.id}"
          aria-label="Delete transaction ${escapeHtml(t.name)}"
        >Delete</button>
      </li>
    `)
    .join('');
}

/**
 * Petakan nama kategori ke emoji yang relevan berdasarkan kata kunci.
 * Pencocokan bersifat case-insensitive dan partial (substring).
 * @param {string} category - Nama kategori.
 * @returns {string} Emoji yang sesuai, atau '📁' sebagai fallback.
 */
function getCategoryEmoji(category) {
  const name = String(category).toLowerCase();

  const rules = [
    // Makanan & minuman
    { keys: ['makan', 'food', 'kuliner', 'restoran', 'warung', 'kafe', 'cafe', 'snack', 'jajan', 'minum', 'kopi', 'lunch', 'dinner', 'breakfast', 'sarapan'], emoji: '🍔' },
    // Transportasi
    { keys: ['transport', 'bensin', 'bbm', 'ojek', 'grab', 'gojek', 'taxi', 'taksi', 'bus', 'kereta', 'krl', 'mrt', 'parkir', 'tol', 'motor', 'mobil', 'travel'], emoji: '🚗' },
    // Kesehatan
    { keys: ['kesehatan', 'health', 'dokter', 'obat', 'apotek', 'rumah sakit', 'rs', 'klinik', 'vitamin', 'medis', 'periksa'], emoji: '🏥' },
    // Belanja
    { keys: ['belanja', 'shopping', 'baju', 'pakaian', 'fashion', 'sepatu', 'tas', 'toko', 'mall', 'market', 'supermarket', 'minimarket', 'indomaret', 'alfamart'], emoji: '🛍️' },
    // Hiburan
    { keys: ['hiburan', 'entertainment', 'nonton', 'bioskop', 'film', 'game', 'gaming', 'konser', 'event', 'liburan', 'wisata', 'rekreasi', 'fun'], emoji: '🎮' },
    // Tagihan & utilitas
    { keys: ['tagihan', 'listrik', 'air', 'internet', 'wifi', 'pulsa', 'token', 'pln', 'bill', 'utility', 'langganan', 'subscription'], emoji: '💡' },
    // Pendidikan
    { keys: ['pendidikan', 'education', 'sekolah', 'kuliah', 'kursus', 'buku', 'les', 'belajar', 'kampus', 'spp', 'ukt'], emoji: '📚' },
    // Olahraga
    { keys: ['olahraga', 'sport', 'gym', 'fitness', 'renang', 'futsal', 'badminton', 'sepeda', 'lari'], emoji: '🏋️' },
    // Kecantikan & perawatan
    { keys: ['kecantikan', 'beauty', 'salon', 'spa', 'skincare', 'kosmetik', 'perawatan', 'barbershop', 'cukur'], emoji: '💄' },
    // Rumah & properti
    { keys: ['rumah', 'kos', 'kontrakan', 'sewa', 'rent', 'properti', 'furniture', 'perabot', 'renovasi'], emoji: '🏠' },
    // Investasi & tabungan
    { keys: ['investasi', 'tabungan', 'saving', 'saham', 'reksa', 'deposito', 'asuransi'], emoji: '💰' },
    // Sosial & hadiah
    { keys: ['hadiah', 'gift', 'donasi', 'sumbangan', 'sosial', 'arisan', 'kondangan', 'nikah', 'ulang tahun'], emoji: '🎁' },
    // Elektronik & gadget
    { keys: ['elektronik', 'gadget', 'hp', 'laptop', 'komputer', 'charger', 'aksesoris', 'tech'], emoji: '📱' },
    // Lainnya
    { keys: ['lainnya', 'other', 'misc', 'lain'], emoji: '📦' },
  ];

  for (const rule of rules) {
    if (rule.keys.some(k => name.includes(k))) return rule.emoji;
  }
  return '📁';
}

/**
 * Kembalikan label kategori lengkap dengan emoji di depannya.
 * @param {string} category - Nama kategori.
 * @returns {string} Contoh: "🍔 Makanan"
 */
function formatCategoryLabel(category) {
  return `${getCategoryEmoji(category)} ${category}`;
}

/**
 * Escape karakter HTML khusus untuk mencegah XSS saat menyisipkan teks ke innerHTML.
 * @param {string} str - String yang akan di-escape.
 * @returns {string} String yang sudah aman untuk dimasukkan ke HTML.
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Buat atau perbarui Doughnut Chart via Chart.js.
 * Fitur:
 *  - Animasi entrance "expand" dari titik tengah (easeOutBack, 900ms)
 *  - Custom tooltip glassmorphism via DOM (floating, shadow, warna dinamis)
 *  - Hover offset per slice (menonjol keluar saat disorot)
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6
 */
function renderChart() {
  const canvas   = document.getElementById('expense-chart');
  const emptyMsg = document.getElementById('chart-empty-message');

  if (!canvas) return;

  if (typeof Chart === 'undefined') {
    const container = document.getElementById('chart-container');
    if (container) {
      container.innerHTML = '<p class="error">Chart could not be loaded. Please check your internet connection.</p>';
    }
    return;
  }

  const { labels, data } = aggregateByCategory(AppState.transactions);
  const hasData = labels.length > 0;

  if (emptyMsg) emptyMsg.hidden = hasData;
  canvas.hidden = !hasData;

  if (!hasData) {
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
    _removeChartTooltip();
    return;
  }

  // Palet warna harmonis sesuai tema Glassmorphism
  const CHART_COLORS = [
    '#818cf8', '#f472b6', '#34d399', '#fbbf24',
    '#60a5fa', '#a78bfa', '#fb7185', '#2dd4bf',
    '#facc15', '#c084fc',
  ];

  const backgroundColors = labels.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]);
  const borderColors     = backgroundColors.map((c) => _adjustColorAlpha(c, 0.85));

  if (chartInstance) {
    chartInstance.data.labels                       = labels;
    chartInstance.data.datasets[0].data             = data;
    chartInstance.data.datasets[0].backgroundColor  = backgroundColors;
    chartInstance.data.datasets[0].borderColor      = borderColors;
    chartInstance.update('active');
  } else {
    const ctx = canvas.getContext('2d');
    chartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor:  backgroundColors,
          borderColor:      borderColors,
          borderWidth:      2,
          hoverOffset:      14,          // slice menonjol keluar saat hover
          hoverBorderWidth: 3,
          hoverBorderColor: '#ffffff',
        }],
      },
      options: {
        responsive: true,
        cutout: '62%',
        animation: {
          animateRotate: true,
          animateScale:  true,
          duration:      900,
          easing:        'easeOutBack', // mengembang dari titik tengah
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding:       16,
              usePointStyle: true,
              pointStyle:    'circle',
              font: {
                family: "'Montserrat', sans-serif",
                size:   12,
                weight: '600',
              },
            },
          },
          tooltip: { enabled: false }, // pakai custom DOM tooltip
        },
        onHover(event, activeElements) {
          canvas.style.cursor = activeElements.length ? 'pointer' : 'default';
        },
      },
      plugins: [_chartTooltipPlugin],
    });
  }
}

// ── Custom Glassmorphism Tooltip ──────────────────────────────────

/** Elemen DOM tooltip yang di-reuse */
let _tooltipEl = null;

function _getChartTooltip() {
  if (_tooltipEl) return _tooltipEl;
  _tooltipEl = document.createElement('div');
  _tooltipEl.id = 'chart-custom-tooltip';
  _tooltipEl.setAttribute('role', 'tooltip');
  _tooltipEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(_tooltipEl);
  return _tooltipEl;
}

function _removeChartTooltip() {
  if (_tooltipEl) {
    _tooltipEl.remove();
    _tooltipEl = null;
  }
}

/** Plugin lokal Chart.js untuk custom tooltip */
const _chartTooltipPlugin = {
  id: 'customTooltip',
  afterEvent(chart, args) {
    const { event } = args;
    const tooltip   = _getChartTooltip();

    if (event.type === 'mouseout') {
      tooltip.style.opacity = '0';
      return;
    }

    const active = chart.getElementsAtEventForMode(
      event.native, 'nearest', { intersect: true }, false
    );

    if (!active.length) {
      tooltip.style.opacity = '0';
      return;
    }

    const { datasetIndex, index } = active[0];
    const dataset = chart.data.datasets[datasetIndex];
    const label   = chart.data.labels[index];
    const value   = dataset.data[index];
    const color   = dataset.backgroundColor[index];
    const total   = dataset.data.reduce((s, v) => s + v, 0);
    const pct     = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';

    const canvasRect = chart.canvas.getBoundingClientRect();
    const x = canvasRect.left + window.scrollX + event.x;
    const y = canvasRect.top  + window.scrollY + event.y;

    tooltip.innerHTML = `
      <div class="ctt__dot" style="background:${color}"></div>
      <div class="ctt__body">
        <span class="ctt__label">${escapeHtml(label)}</span>
        <span class="ctt__value">Rp ${Number(value).toLocaleString('id-ID')}</span>
        <span class="ctt__pct">${pct}% dari total</span>
      </div>
    `;

    tooltip.style.setProperty('--ctt-accent', color);
    tooltip.style.opacity       = '1';
    tooltip.style.pointerEvents = 'none';

    // Collision detection — jangan keluar tepi layar
    const ttW = tooltip.offsetWidth  || 180;
    const ttH = tooltip.offsetHeight || 80;
    const vw  = window.innerWidth;
    const vh  = window.scrollY + window.innerHeight;

    let left = x + 14;
    let top  = y - ttH / 2;

    if (left + ttW > vw - 12)   left = x - ttW - 14;
    if (top + ttH > vh - 12)    top  = vh - ttH - 12;
    if (top < window.scrollY + 8) top = window.scrollY + 8;

    tooltip.style.left = `${left}px`;
    tooltip.style.top  = `${top}px`;
  },
};

/**
 * Konversi hex color ke rgba dengan alpha tertentu.
 * @param {string} hex   - Format #rrggbb
 * @param {number} alpha - 0–1
 * @returns {string}
 */
function _adjustColorAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Render ulang opsi dropdown kategori di elemen #category-select.
 * Menggabungkan DEFAULT_CATEGORIES dan AppState.categories.
 * Mempertahankan opsi kosong pertama sebagai placeholder.
 * Requirements: 6.4, 6.5
 */
function renderCategoryOptions() {
  const select = document.getElementById('category-select');
  if (!select) return;

  const allCategories = [...DEFAULT_CATEGORIES, ...AppState.categories];

  // Simpan nilai yang sedang dipilih agar tidak hilang setelah re-render
  const currentValue = select.value;

  select.innerHTML =
    '<option value="">-- Select Category --</option>' +
    allCategories
      .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(formatCategoryLabel(cat))}</option>`)
      .join('');

  // Pulihkan pilihan sebelumnya jika masih tersedia
  if (currentValue) {
    select.value = currentValue;
  }
}

/**
 * Render daftar kategori kustom di dalam kartu "Tambah Kategori Kustom".
 * Menampilkan pesan kosong jika AppState.categories kosong.
 * Requirements: 1.1, 1.2, 1.3, 1.7, 1.8
 */
function renderCategoryList() {
  const container = document.getElementById('custom-category-list');
  if (!container) return;

  if (AppState.categories.length === 0) {
    container.innerHTML = `
      <p class="category-list__empty" role="status">
        No custom categories yet. Add one above!
      </p>
    `;
    return;
  }

  container.innerHTML = AppState.categories
    .map(cat => `
      <div class="category-item" role="listitem">
        <span class="category-item__name">${escapeHtml(formatCategoryLabel(cat))}</span>
        <button
          class="btn btn-delete-category"
          data-category="${escapeHtml(cat)}"
          aria-label="Delete category ${escapeHtml(cat)}"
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

/**
 * Tampilkan atau sembunyikan banner peringatan batas pengeluaran (#budget-warning).
 * Requirements: 8.3, 8.4, 8.5, 8.6
 */
function renderWarning() {
  const warning = document.getElementById('budget-warning');
  if (!warning) return;

  const total = calculateTotal(AppState.transactions);
  const show = shouldShowWarning(total, AppState.budgetLimit);
  warning.hidden = !show;
}

/**
 * Terapkan tema aktif ke document.body dan perbarui tombol #theme-toggle.
 * Requirements: 7.2, 7.4, 7.5
 */
function renderTheme() {
  const isDark = AppState.theme === 'dark';

  document.body.classList.toggle('theme-dark', isDark);
  document.body.classList.toggle('theme-light', !isDark);

  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.textContent = isDark ? '☀️ Light Mode' : '🌙 Dark Mode';
    btn.setAttribute('aria-pressed', String(isDark));
  }
}

/**
 * Panggil semua fungsi render secara berurutan untuk memperbarui seluruh UI.
 * Requirements: 5.3
 */
function renderAll() {
  renderBalance();
  renderTransactionList();
  renderChart();
  renderCategoryOptions();
  renderCategoryList();
  renderWarning();
  renderTheme();
}

// ─────────────────────────────────────────────────────────────
// [10] EVENT HANDLERS
// ─────────────────────────────────────────────────────────────

/**
 * Tampilkan pesan error inline pada field input tertentu.
 * Set aria-invalid="true" pada input dan isi teks error pada elemen error span.
 * @param {string} inputId  - ID elemen input yang bermasalah.
 * @param {string} errorId  - ID elemen span untuk pesan error.
 * @param {string} message  - Pesan error yang akan ditampilkan.
 */
function showFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  if (input) input.setAttribute('aria-invalid', 'true');
  if (errorEl) errorEl.textContent = message;
}

/**
 * Hapus pesan error inline pada field input tertentu.
 * Hapus aria-invalid dari input dan kosongkan teks error span.
 * @param {string} inputId - ID elemen input.
 * @param {string} errorId - ID elemen span error.
 */
function clearFieldError(inputId, errorId) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  if (input) input.removeAttribute('aria-invalid');
  if (errorEl) errorEl.textContent = '';
}

/**
 * Tangani submit form tambah transaksi.
 * Validasi input, tambahkan transaksi jika valid, atau tampilkan error inline.
 * Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7
 * @param {Event} event - Submit event dari form.
 */
function handleAddTransaction(event) {
  event.preventDefault();

  const nameInput   = document.getElementById('item-name');
  const amountInput = document.getElementById('item-amount');
  const categorySelect = document.getElementById('category-select');

  const name     = nameInput   ? nameInput.value   : '';
  const amount   = amountInput ? amountInput.value : '';
  const category = categorySelect ? categorySelect.value : '';

  // Bersihkan error sebelumnya
  clearFieldError('item-name',       'item-name-error');
  clearFieldError('item-amount',     'item-amount-error');
  clearFieldError('category-select', 'category-error');

  const { valid, errors } = validateTransaction(name, amount, category);

  if (valid) {
    addTransaction(name, amount, category);
    event.target.reset();
    showToast('Transaction added successfully!', 'success');
  } else {
    // Tampilkan error per field berdasarkan isi pesan error
    for (const err of errors) {
      if (err.toLowerCase().includes('nama')) {
        showFieldError('item-name', 'item-name-error', err);
      } else if (err.toLowerCase().includes('jumlah')) {
        showFieldError('item-amount', 'item-amount-error', err);
      } else if (err.toLowerCase().includes('kategori')) {
        showFieldError('category-select', 'category-error', err);
      }
    }

    // Hapus error saat pengguna mulai mengetik / mengubah nilai
    if (nameInput) {
      nameInput.addEventListener('input', () => clearFieldError('item-name', 'item-name-error'), { once: true });
    }
    if (amountInput) {
      amountInput.addEventListener('input', () => clearFieldError('item-amount', 'item-amount-error'), { once: true });
    }
    if (categorySelect) {
      categorySelect.addEventListener('change', () => clearFieldError('category-select', 'category-error'), { once: true });
    }
  }
}

/**
 * Tangani klik pada daftar transaksi menggunakan event delegation.
 * Jika elemen yang diklik adalah tombol hapus (memiliki data-id), hapus transaksi tersebut.
 * Requirements: 2.4, 2.5
 * @param {MouseEvent} event - Click event dari #transaction-list.
 */
function handleDeleteTransaction(event) {
  const target = event.target;
  const id = target.dataset.id;
  if (id) {
    deleteTransaction(id);
  }
}

/**
 * Tangani submit form tambah kategori kustom.
 * Validasi nama kategori, tambahkan jika valid, atau tampilkan error inline.
 * Requirements: 6.1, 6.2, 6.3, 6.4
 * @param {Event} event - Submit event dari form kategori.
 */
function handleAddCategory(event) {
  event.preventDefault();

  const input = document.getElementById('custom-category-name');
  const name  = input ? input.value : '';

  // Bersihkan error sebelumnya
  clearFieldError('custom-category-name', 'custom-category-error');

  const allCategories = [...DEFAULT_CATEGORIES, ...AppState.categories];
  const { valid, error } = validateCategory(name, allCategories);

  if (valid) {
    addCategory(name);
    event.target.reset();
  } else {
    showFieldError('custom-category-name', 'custom-category-error', error);

    if (input) {
      input.addEventListener('input', () => clearFieldError('custom-category-name', 'custom-category-error'), { once: true });
    }
  }
}

/**
 * Tangani submit form batas pengeluaran.
 * Validasi nilai batas, simpan ke state jika valid, atau tampilkan error inline.
 * Requirements: 8.1, 8.2
 * @param {Event} event - Submit event dari form batas pengeluaran.
 */
function handleSetBudgetLimit(event) {
  event.preventDefault();

  const input = document.getElementById('budget-limit');
  const value = input ? input.value : '';

  // Bersihkan error sebelumnya
  clearFieldError('budget-limit', 'budget-limit-error');

  const { valid, error } = validateBudgetLimit(value);

  if (valid) {
    setState({ budgetLimit: Number(value) });
  } else {
    showFieldError('budget-limit', 'budget-limit-error', error);

    if (input) {
      input.addEventListener('input', () => clearFieldError('budget-limit', 'budget-limit-error'), { once: true });
    }
  }
}

/**
 * Tangani klik tombol reset batas pengeluaran.
 * Tampilkan konfirmasi modal, lalu set budgetLimit ke null jika dikonfirmasi.
 * Kosongkan input field dan tampilkan toast feedback.
 */
function handleResetBudgetLimit() {
  // Jika belum ada batas, tidak perlu reset
  if (AppState.budgetLimit === null) {
    showToast('No spending limit has been set.', 'info');
    return;
  }

  showConfirmationModal(
    'Are you sure you want to remove the spending limit?',
    () => {
      setState({ budgetLimit: null });

      // Kosongkan input field
      const input = document.getElementById('budget-limit');
      if (input) input.value = '';
      clearFieldError('budget-limit', 'budget-limit-error');

      showToast('Spending limit removed. 🔄', 'info');
    }
  );
}

/**
 * Tangani klik tombol toggle tema.
 * Ganti tema antara 'light' dan 'dark' via setState.
 * Requirements: 7.1, 7.2, 7.3
 */
function handleThemeToggle() {
  const newTheme = AppState.theme === 'light' ? 'dark' : 'light';
  setState({ theme: newTheme });
}

/**
 * Tangani permintaan penghapusan kategori kustom.
 * Menampilkan modal konfirmasi, lalu mengeksekusi penghapusan jika dikonfirmasi.
 * Menyimpan snapshot state sebelum penghapusan untuk fitur Undo.
 * @param {string} name - Nama kategori yang akan dihapus.
 */
function handleDeleteCategory(name) {
  showConfirmationModal(
    'Delete this category? Transactions using it may lose their label.',
    () => {
      // Ambil snapshot setelah konfirmasi, sebelum penghapusan
      const snapshot = {
        categories:   [...AppState.categories],
        transactions: AppState.transactions.map(t => ({ ...t })),
      };

      deleteCategory(name);

      showToastWithUndo('Category deleted! 🗑️', () => {
        setState(snapshot);
      });
    }
  );
}

// ─────────────────────────────────────────────────────────────
// [11] INITIALISATION
// ─────────────────────────────────────────────────────────────

/**
 * Inisialisasi aplikasi:
 * 1. Cek ketersediaan localStorage; tampilkan pesan fatal jika tidak tersedia.
 * 2. Muat data dari localStorage via loadAll().
 * 3. Daftarkan semua event listener.
 * 4. Render tampilan awal via renderAll().
 * Requirements: 5.1, 5.3, 5.4, 7.4, 7.5, 8.5
 */
function init() {
  // 1. Cek ketersediaan localStorage
  if (!storage.isAvailable()) {
    const fatalBanner = document.getElementById('fatal-error');
    const fatalMsg    = document.getElementById('fatal-error-message');
    if (fatalBanner) fatalBanner.hidden = false;
    if (fatalMsg) {
      fatalMsg.textContent =
        'Storage is not supported by this browser. Data will not be saved.';
    }
  }

  // 2. Tampilkan skeleton sementara data dimuat
  showSkeletons();

  // 3. Muat data dari localStorage — setTimeout(0) memberi browser
  //    satu frame untuk merender skeleton sebelum data masuk
  setTimeout(() => {
    loadAll();
    hideSkeletons();

    // 4. Daftarkan event listener
    const transactionForm = document.getElementById('transaction-form');
    if (transactionForm) {
      transactionForm.addEventListener('submit', handleAddTransaction);
    }

    const transactionList = document.getElementById('transaction-list');
    if (transactionList) {
      transactionList.addEventListener('click', handleDeleteTransaction);
    }

    const categoryForm = document.getElementById('category-form');
    if (categoryForm) {
      categoryForm.addEventListener('submit', handleAddCategory);
    }

    const categoryList = document.getElementById('custom-category-list');
    if (categoryList) {
      categoryList.addEventListener('click', (event) => {
        const btn = event.target.closest('.btn-delete-category');
        if (btn) {
          const categoryName = btn.dataset.category;
          if (categoryName) {
            handleDeleteCategory(categoryName);
          }
        }
      });
    }

    const budgetForm = document.getElementById('budget-form');
    if (budgetForm) {
      budgetForm.addEventListener('submit', handleSetBudgetLimit);
    }

    const resetBudgetBtn = document.getElementById('reset-budget-btn');
    if (resetBudgetBtn) {
      resetBudgetBtn.addEventListener('click', handleResetBudgetLimit);
    }

    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', handleThemeToggle);
    }

    window.addEventListener('error', (e) => {
      if (e.target?.src?.includes('chart')) {
        const container = document.getElementById('chart-container');
        if (container) {
          container.innerHTML =
            '<p class="error">Chart could not be loaded. Please check your internet connection.</p>';
        }
      }
    }, true);

    // 5. Render tampilan awal
    renderAll();
  }, 0);
}

// ─────────────────────────────────────────────────────────────
// [12] TOAST NOTIFICATION SYSTEM
// ─────────────────────────────────────────────────────────────

/**
 * Container toast — dibuat sekali, di-reuse untuk semua toast.
 * Posisi: pojok kanan bawah layar.
 */
let _toastContainer = null;

function _getToastContainer() {
  if (_toastContainer) return _toastContainer;
  _toastContainer = document.createElement('div');
  _toastContainer.id = 'toast-container';
  _toastContainer.setAttribute('aria-live', 'polite');
  _toastContainer.setAttribute('aria-atomic', 'false');
  document.body.appendChild(_toastContainer);
  return _toastContainer;
}

/**
 * Tampilkan toast notification.
 * @param {string} message  - Teks pesan yang ditampilkan.
 * @param {'success'|'error'|'info'} type - Tipe toast (mempengaruhi warna aksen).
 * @param {number} duration - Durasi tampil dalam ms (default 3000).
 */
function showToast(message, type = 'success', duration = 3000) {
  const container = _getToastContainer();

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<span class="toast__msg">${escapeHtml(message)}</span>`;

  container.appendChild(toast);

  // Trigger entrance animation (rAF agar class ditambah setelah paint pertama)
  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('toast--visible'));
  });

  // Auto-dismiss setelah `duration` ms
  const dismissTimer = setTimeout(() => _dismissToast(toast), duration);

  // Klik untuk dismiss manual
  toast.addEventListener('click', () => {
    clearTimeout(dismissTimer);
    _dismissToast(toast);
  });
}

function _dismissToast(toast) {
  toast.classList.remove('toast--visible');
  toast.classList.add('toast--hiding');
  toast.addEventListener('transitionend', () => toast.remove(), { once: true });
}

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

  // Trigger entrance animation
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
    if (!undoBtn.contains(e.target)) {
      clearTimeout(dismissTimer);
      _dismissToast(toast);
    }
  });
}

// ─────────────────────────────────────────────────────────────
// [13] SKELETON LOADING
// ─────────────────────────────────────────────────────────────

/**
 * Tampilkan skeleton screen pada daftar transaksi dan chart
 * selama aplikasi memuat data awal dari localStorage.
 * Skeleton dihapus otomatis saat renderAll() dipanggil.
 */
function showSkeletons() {
  const list = document.getElementById('transaction-list');
  if (list) {
    // 3 baris skeleton menyerupai struktur transaction-item
    list.innerHTML = Array(3).fill(0).map(() => `
      <li class="skeleton-item" aria-hidden="true">
        <div class="skeleton-info">
          <div class="skeleton skeleton--line skeleton--line-lg"></div>
          <div class="skeleton skeleton--line skeleton--line-sm"></div>
        </div>
        <div class="skeleton skeleton--line skeleton--amount"></div>
        <div class="skeleton skeleton--btn"></div>
      </li>
    `).join('');
  }

  const chartContainer = document.getElementById('chart-container');
  if (chartContainer) {
    chartContainer.innerHTML = `
      <div class="skeleton-chart" aria-hidden="true">
        <div class="skeleton skeleton--circle"></div>
        <div class="skeleton-legend">
          <div class="skeleton skeleton--line skeleton--line-sm"></div>
          <div class="skeleton skeleton--line skeleton--line-sm"></div>
          <div class="skeleton skeleton--line skeleton--line-sm"></div>
        </div>
      </div>
    `;
  }
}

/**
 * Hapus skeleton dan kembalikan elemen chart ke kondisi normal
 * sebelum renderAll() mengisi konten asli.
 */
function hideSkeletons() {
  const list = document.getElementById('transaction-list');
  if (list) list.innerHTML = '';

  // Kembalikan canvas chart
  const chartContainer = document.getElementById('chart-container');
  if (chartContainer) {
    chartContainer.innerHTML = `
      <canvas
        id="expense-chart"
        role="img"
        aria-label="Pie chart of expense distribution by category"
      ></canvas>
      <p id="chart-empty-message" hidden>No data available to display.</p>
    `;
    // Reset chartInstance karena canvas baru dibuat
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
  }
}

// ─────────────────────────────────────────────────────────────
// [14] PARALLAX BACKGROUND BLOBS
// ─────────────────────────────────────────────────────────────

/**
 * Parallax ringan untuk background blobs.
 * Setiap blob bergerak dengan kecepatan berbeda saat scroll,
 * menciptakan kesan kedalaman ruang (depth).
 *
 * Teknik: requestAnimationFrame + transform: translate3d
 * (tidak trigger layout/paint — hanya composite layer)
 */
(function initParallax() {
  const blobs = [
    { el: null, selector: '.bg-blob--1', speed: 0.08 },  // besar = lambat
    { el: null, selector: '.bg-blob--2', speed: 0.14 },  // sedang
    { el: null, selector: '.bg-blob--3', speed: 0.22 },  // kecil = cepat
  ];

  let ticking    = false;
  let lastScroll = 0;

  function applyParallax(scrollY) {
    blobs.forEach(({ el, speed }) => {
      if (!el) return;
      const offset = -(scrollY * speed);
      el.style.transform = `translate3d(0, ${offset}px, 0)`;
    });
  }

  function onScroll() {
    lastScroll = window.scrollY;
    if (!ticking) {
      requestAnimationFrame(() => {
        applyParallax(lastScroll);
        ticking = false;
      });
      ticking = true;
    }
  }

  // Inisialisasi setelah DOM siap
  document.addEventListener('DOMContentLoaded', () => {
    blobs.forEach((b) => {
      b.el = document.querySelector(b.selector);
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    applyParallax(window.scrollY);
  });
}());

// ─────────────────────────────────────────────────────────────
// [15] CONFIRMATION MODAL
// ─────────────────────────────────────────────────────────────

/** Elemen yang memicu modal — fokus dikembalikan ke sini saat modal ditutup. */
let _modalTriggerEl = null;

/** Handler keydown untuk focus trap dan Escape — disimpan agar bisa di-remove. */
let _modalKeydownHandler = null;

/**
 * Tampilkan modal konfirmasi dengan pesan dan callback konfirmasi.
 * Menerapkan focus trap dan mengembalikan fokus ke trigger element saat ditutup.
 * @param {string}   message   - Pesan yang ditampilkan di modal.
 * @param {Function} onConfirm - Callback yang dipanggil saat tombol "Hapus" diklik.
 */
function showConfirmationModal(message, onConfirm) {
  const modal      = document.getElementById('confirmation-modal');
  const msgEl      = document.getElementById('modal-message');
  const cancelBtn  = document.getElementById('modal-cancel-btn');
  const confirmBtn = document.getElementById('modal-confirm-btn');
  const backdrop   = modal ? modal.querySelector('.modal__backdrop') : null;

  if (!modal || !msgEl || !cancelBtn || !confirmBtn) return;

  // Set pesan
  msgEl.textContent = message;

  // Simpan elemen yang sedang aktif untuk dikembalikan fokusnya
  _modalTriggerEl = document.activeElement;

  // Tampilkan modal
  modal.removeAttribute('hidden');

  // Fokus ke tombol Batal (lebih aman — default action adalah tidak menghapus)
  cancelBtn.focus();

  // Handler konfirmasi — one-time
  function handleConfirm() {
    confirmBtn.removeEventListener('click', handleConfirm);
    closeConfirmationModal();
    onConfirm();
  }

  // Handler batal — one-time
  function handleCancel() {
    cancelBtn.removeEventListener('click', handleCancel);
    closeConfirmationModal();
  }

  // Handler backdrop — one-time
  function handleBackdrop() {
    if (backdrop) backdrop.removeEventListener('click', handleBackdrop);
    closeConfirmationModal();
  }

  confirmBtn.addEventListener('click', handleConfirm, { once: true });
  cancelBtn.addEventListener('click', handleCancel, { once: true });
  if (backdrop) backdrop.addEventListener('click', handleBackdrop, { once: true });

  // Focus trap + Escape
  const focusableSelectors = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

  _modalKeydownHandler = function(e) {
    if (e.key === 'Escape') {
      closeConfirmationModal();
      return;
    }

    if (e.key === 'Tab') {
      const panel = modal.querySelector('.modal__panel');
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll(focusableSelectors))
        .filter(el => !el.disabled && el.offsetParent !== null);

      if (focusable.length === 0) { e.preventDefault(); return; }

      const first = focusable[0];
      const last  = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  };

  document.addEventListener('keydown', _modalKeydownHandler);
}

/**
 * Tutup modal konfirmasi dan kembalikan fokus ke trigger element.
 */
function closeConfirmationModal() {
  const modal = document.getElementById('confirmation-modal');
  if (!modal) return;

  modal.setAttribute('hidden', '');

  // Kembalikan fokus ke elemen yang memicu modal
  if (_modalTriggerEl && typeof _modalTriggerEl.focus === 'function') {
    _modalTriggerEl.focus();
  }
  _modalTriggerEl = null;

  // Hapus event listener keydown
  if (_modalKeydownHandler) {
    document.removeEventListener('keydown', _modalKeydownHandler);
    _modalKeydownHandler = null;
  }
}

// Jalankan init() setelah DOM siap
document.addEventListener('DOMContentLoaded', init);
