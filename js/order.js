/* ==========================================================================
   Kopfee Senja — Interactive Order Catalog, Filtering & Shopping Cart
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'kopfee_senja_cart_v1';
  // Ganti nomor ini dengan nomor WhatsApp resmi Kopfee Senja (format internasional tanpa +)
  const WHATSAPP_NUMBER = '6281234567890';

  const menu = Array.isArray(window.KOPFEE_MENU) ? window.KOPFEE_MENU : [];
  const categories = Array.isArray(window.KOPFEE_CATEGORIES) ? window.KOPFEE_CATEGORIES : ['Semua'];
  const menuMap = new Map(menu.map((item) => [item.id, item]));

  // DOM References
  const categoryTabsEl = document.getElementById('category-tabs');
  const searchInputEl = document.getElementById('menu-search');
  const searchClearEl = document.getElementById('search-clear');
  const catalogMetaEl = document.getElementById('catalog-meta');
  const catalogGridEl = document.getElementById('catalog-grid');

  const cartItemsEl = document.getElementById('cart-items');
  const cartCountBadgeEl = document.getElementById('cart-count-badge');
  const cartTotalEl = document.getElementById('cart-total');
  const cartClearBtn = document.getElementById('cart-clear-btn');

  const mobileCartBar = document.getElementById('mobile-cart-bar');
  const mobileCartCountEl = document.getElementById('mobile-cart-count');
  const mobileCartTotalEl = document.getElementById('mobile-cart-total');

  const orderForm = document.getElementById('order-form');
  const orderItemsInput = document.getElementById('order-items-hidden');
  const orderTotalInput = document.getElementById('order-total-hidden');
  const orderStatusEl = orderForm ? orderForm.querySelector('.form-status') : null;
  const whatsappBtn = document.getElementById('order-whatsapp-btn');

  if (!catalogGridEl || !orderForm) return;

  // State
  const urlParams = new URLSearchParams(window.location.search);
  const initialCategory = urlParams.get('category');

  let activeCategory = categories.includes(initialCategory) ? initialCategory : 'Semua';
  let searchQuery = '';
  let cart = loadCart();

  // Helpers
  function formatRupiah(amount) {
    return 'Rp ' + Number(amount || 0).toLocaleString('id-ID');
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      const valid = {};
      Object.entries(parsed).forEach(([id, qty]) => {
        if (menuMap.has(id) && Number.isInteger(qty) && qty > 0) {
          valid[id] = qty;
        }
      });
      return valid;
    } catch (_err) {
      return {};
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (_err) {
      // Ignore storage quota errors in private mode
    }
  }

  function getCartEntries() {
    return Object.entries(cart)
      .filter(([id, qty]) => menuMap.has(id) && qty > 0)
      .map(([id, qty]) => ({ item: menuMap.get(id), qty }));
  }

  function getCartTotals() {
    const entries = getCartEntries();
    let totalQty = 0;
    let totalPrice = 0;
    entries.forEach(({ item, qty }) => {
      totalQty += qty;
      totalPrice += item.price * qty;
    });
    return { entries, totalQty, totalPrice };
  }

  function updateItemQty(id, delta) {
    if (!menuMap.has(id)) return;
    const nextQty = (cart[id] || 0) + delta;
    if (nextQty <= 0) {
      delete cart[id];
    } else {
      cart[id] = Math.min(nextQty, 99);
    }
    saveCart();
    renderCatalog();
    renderCart();
  }

  function clearCart() {
    cart = {};
    saveCart();
    renderCatalog();
    renderCart();
  }

  function showOrderStatus(type, message) {
    if (!orderStatusEl) return;
    orderStatusEl.className = `form-status is-visible form-status--${type}`;
    orderStatusEl.textContent = message;
  }

  function clearOrderStatus() {
    if (!orderStatusEl) return;
    orderStatusEl.className = 'form-status';
    orderStatusEl.textContent = '';
  }

  // Render Category Tabs
  function renderCategoryTabs() {
    if (!categoryTabsEl) return;
    categoryTabsEl.innerHTML = '';
    categories.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `category-tab${cat === activeCategory ? ' is-active' : ''}`;
      btn.textContent = cat;
      btn.setAttribute('aria-pressed', String(cat === activeCategory));
      btn.addEventListener('click', () => {
        activeCategory = cat;
        renderCategoryTabs();
        renderCatalog();
      });
      categoryTabsEl.appendChild(btn);
    });
  }

  // Render Catalog Grid
  function renderCatalog() {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filtered = menu.filter((item) => {
      const matchCat = activeCategory === 'Semua' || item.category === activeCategory;
      const matchSearch =
        !normalizedQuery ||
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery);
      return matchCat && matchSearch;
    });

    if (catalogMetaEl) {
      catalogMetaEl.textContent = `Menampilkan ${filtered.length} dari ${menu.length} menu`;
    }

    catalogGridEl.innerHTML = '';

    if (filtered.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'catalog-empty';
      emptyEl.innerHTML = `
        <i class="fa-solid fa-mug-saucer" aria-hidden="true"></i>
        <p><strong>Menu tidak ditemukan</strong></p>
        <p>Coba kata kunci lain atau pilih kategori "Semua".</p>
      `;
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn btn--secondary btn--sm';
      resetBtn.style.marginTop = '1rem';
      resetBtn.textContent = 'Reset Pencarian';
      resetBtn.addEventListener('click', () => {
        activeCategory = 'Semua';
        searchQuery = '';
        if (searchInputEl) searchInputEl.value = '';
        if (searchClearEl) searchClearEl.classList.remove('is-visible');
        renderCategoryTabs();
        renderCatalog();
      });
      emptyEl.appendChild(resetBtn);
      catalogGridEl.appendChild(emptyEl);
      return;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach((item) => {
      const qty = cart[item.id] || 0;

      const card = document.createElement('article');
      card.className = 'product-card';

      const media = document.createElement('div');
      media.className = 'product-card__media';

      const tag = document.createElement('span');
      tag.className = 'product-card__tag';
      tag.textContent = item.category;

      const img = document.createElement('img');
      img.src = item.image;
      img.alt = item.name;
      img.loading = 'lazy';
      img.decoding = 'async';

      media.append(tag, img);

      const body = document.createElement('div');
      body.className = 'product-card__body';

      const title = document.createElement('h3');
      title.className = 'product-card__title';
      title.textContent = item.name;

      const desc = document.createElement('p');
      desc.className = 'product-card__desc';
      desc.textContent = item.description;

      const footer = document.createElement('div');
      footer.className = 'product-card__footer';

      const price = document.createElement('span');
      price.className = 'product-price';
      price.textContent = formatRupiah(item.price);

      footer.appendChild(price);

      if (qty === 0) {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'btn btn--primary btn--sm';
        addBtn.innerHTML = '<i class="fa-solid fa-plus" aria-hidden="true"></i> Tambah';
        addBtn.setAttribute('aria-label', `Tambah ${item.name} ke keranjang`);
        addBtn.addEventListener('click', () => updateItemQty(item.id, 1));
        footer.appendChild(addBtn);
      } else {
        footer.appendChild(createStepper(item, qty));
      }

      body.append(title, desc, footer);
      card.append(media, body);
      fragment.appendChild(card);
    });

    catalogGridEl.appendChild(fragment);
  }

  function createStepper(item, qty) {
    const stepper = document.createElement('div');
    stepper.className = 'qty-stepper';

    const decBtn = document.createElement('button');
    decBtn.type = 'button';
    decBtn.className = 'qty-btn';
    decBtn.textContent = '−';
    decBtn.setAttribute('aria-label', `Kurangi jumlah ${item.name}`);
    decBtn.addEventListener('click', () => updateItemQty(item.id, -1));

    const val = document.createElement('span');
    val.className = 'qty-value';
    val.textContent = String(qty);

    const incBtn = document.createElement('button');
    incBtn.type = 'button';
    incBtn.className = 'qty-btn';
    incBtn.textContent = '+';
    incBtn.setAttribute('aria-label', `Tambah jumlah ${item.name}`);
    incBtn.addEventListener('click', () => updateItemQty(item.id, 1));

    stepper.append(decBtn, val, incBtn);
    return stepper;
  }

  // Render Cart Sidebar & Mobile Floating Bar
  function renderCart() {
    const { entries, totalQty, totalPrice } = getCartTotals();

    if (cartCountBadgeEl) cartCountBadgeEl.textContent = String(totalQty);
    if (cartTotalEl) cartTotalEl.textContent = formatRupiah(totalPrice);
    if (cartClearBtn) cartClearBtn.hidden = totalQty === 0;

    if (mobileCartBar) {
      mobileCartBar.classList.toggle('is-visible', totalQty > 0);
      if (mobileCartCountEl) mobileCartCountEl.textContent = `${totalQty} item di keranjang`;
      if (mobileCartTotalEl) mobileCartTotalEl.textContent = formatRupiah(totalPrice);
    }

    if (cartItemsEl) {
      cartItemsEl.innerHTML = '';

      if (entries.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'cart-empty';
        empty.innerHTML = `
          <i class="fa-solid fa-basket-shopping" aria-hidden="true"></i>
          Belum ada menu dipilih. Klik tombol <strong>+ Tambah</strong> pada menu di samping.
        `;
        cartItemsEl.appendChild(empty);
      } else {
        entries.forEach(({ item, qty }) => {
          const row = document.createElement('div');
          row.className = 'cart-item';

          const info = document.createElement('div');
          info.className = 'cart-item__info';

          const name = document.createElement('div');
          name.className = 'cart-item__name';
          name.textContent = item.name;

          const sub = document.createElement('div');
          sub.className = 'cart-item__sub';
          sub.textContent = `${qty} × ${formatRupiah(item.price)} = ${formatRupiah(item.price * qty)}`;

          info.append(name, sub);
          row.append(info, createStepper(item, qty));
          cartItemsEl.appendChild(row);
        });
      }
    }

    // Sync hidden Formspree fields
    const summaryLines = entries.map(
      ({ item, qty }) => `- ${item.name} x${qty} (${formatRupiah(item.price * qty)})`
    );
    if (orderItemsInput) orderItemsInput.value = summaryLines.join('\n');
    if (orderTotalInput) orderTotalInput.value = formatRupiah(totalPrice);
  }

  // Search Input Listener
  if (searchInputEl) {
    searchInputEl.addEventListener('input', (event) => {
      searchQuery = event.target.value;
      if (searchClearEl) {
        searchClearEl.classList.toggle('is-visible', searchQuery.length > 0);
      }
      renderCatalog();
    });
  }

  if (searchClearEl && searchInputEl) {
    searchClearEl.addEventListener('click', () => {
      searchQuery = '';
      searchInputEl.value = '';
      searchClearEl.classList.remove('is-visible');
      searchInputEl.focus();
      renderCatalog();
    });
  }

  if (cartClearBtn) {
    cartClearBtn.addEventListener('click', () => {
      clearCart();
      clearOrderStatus();
    });
  }

  // Validate Cart Before Formspree AJAX Submit
  orderForm.addEventListener('kopfee:beforeSubmit', (event) => {
    const { totalQty } = getCartTotals();
    if (totalQty === 0) {
      event.preventDefault();
      showOrderStatus('error', 'Keranjangmu masih kosong. Pilih minimal 1 menu sebelum mengirim pesanan.');
    }
  });

  orderForm.addEventListener('kopfee:submitSuccess', () => {
    clearCart();
  });

  // WhatsApp Quick Checkout
  if (whatsappBtn) {
    whatsappBtn.addEventListener('click', () => {
      const { entries, totalPrice } = getCartTotals();
      if (entries.length === 0) {
        showOrderStatus('error', 'Pilih minimal 1 menu dulu sebelum pesan lewat WhatsApp.');
        return;
      }

      if (!orderForm.reportValidity()) return;

      const name = (document.getElementById('order-name')?.value || '').trim();
      const phone = (document.getElementById('order-phone')?.value || '').trim();
      const pickupTime = (document.getElementById('order-datetime')?.value || '').trim();
      const note = (document.getElementById('order-message')?.value || '').trim();

      const itemLines = entries
        .map(({ item, qty }) => `• ${item.name} (${qty}x) — ${formatRupiah(item.price * qty)}`)
        .join('\n');

      const message = [
        'Halo Kopfee Senja! Saya ingin memesan menu berikut (Pick Up):',
        '',
        itemLines,
        '',
        `Total: ${formatRupiah(totalPrice)}`,
        `Nama: ${name}`,
        `No. HP: ${phone}`,
        pickupTime ? `Waktu Ambil: ${pickupTime.replace('T', ' ')}` : null,
        note ? `Catatan: ${note}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      showOrderStatus('success', 'Ringkasan pesanan disiapkan di WhatsApp. Silakan kirim pesan di tab baru.');
    });
  }

  // Initial Render
  renderCategoryTabs();
  renderCatalog();
  renderCart();
})();
