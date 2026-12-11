export interface CartProduct {
  id: string;
  name: string;
  edition: string;
  price: number;
  image: string;
  amazonUrl: string;
}

export interface CartState {
  quantity: number;
}

const STORAGE_KEY = 'buryat-bingo-cart-v1';

export function loadCart(): CartState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { quantity: 0 };
    const parsed = JSON.parse(raw) as Partial<CartState>;
    const qty = typeof parsed.quantity === 'number' && parsed.quantity >= 0 ? Math.floor(parsed.quantity) : 0;
    return { quantity: qty };
  } catch {
    return { quantity: 0 };
  }
}

export function saveCart(state: CartState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function formatMoney(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function initCart(product: CartProduct): void {
  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-backdrop');
  const openBtns = Array.from(document.querySelectorAll<HTMLElement>('[data-cart-open], #cart-open-btn'));
  const closeBtn = document.getElementById('cart-close-btn');
  const headerCounts = Array.from(document.querySelectorAll<HTMLElement>('[data-cart-count], #header-cart-count'));

  const viewEmpty = document.getElementById('cart-view-empty');
  const viewItems = document.getElementById('cart-view-items');
  const viewSummary = document.getElementById('cart-view-summary');

  const qtyDisplay = document.getElementById('cart-qty-value');
  const subtotalDisplay = document.getElementById('cart-subtotal-value');
  const summaryQty = document.getElementById('summary-qty-value');
  const summaryTotal = document.getElementById('summary-total-value');

  const btnDec = document.getElementById('cart-qty-dec');
  const btnInc = document.getElementById('cart-qty-inc');
  const btnRemove = document.getElementById('cart-item-remove');
  const btnToSummary = document.getElementById('cart-to-summary');
  const btnBackToCart = document.getElementById('summary-back-btn');
  const btnSeeGame = document.getElementById('cart-see-game');

  if (!drawer || !backdrop) return;

  let state = loadCart();
  let mode: 'cart' | 'summary' = 'cart';

  function render(): void {
    const qty = state.quantity;
    const subtotal = formatMoney(qty * product.price);

    headerCounts.forEach((el) => {
      el.textContent = String(qty);
      el.classList.toggle('has-items', qty > 0);
    });

    if (qtyDisplay) qtyDisplay.textContent = String(qty);
    if (subtotalDisplay) subtotalDisplay.textContent = subtotal;
    if (summaryQty) summaryQty.textContent = `${qty} × ${product.name}`;
    if (summaryTotal) summaryTotal.textContent = subtotal;

    if (qty === 0) {
      mode = 'cart';
      viewEmpty?.removeAttribute('hidden');
      viewItems?.setAttribute('hidden', '');
      viewSummary?.setAttribute('hidden', '');
    } else if (mode === 'summary') {
      viewEmpty?.setAttribute('hidden', '');
      viewItems?.setAttribute('hidden', '');
      viewSummary?.removeAttribute('hidden');
    } else {
      viewEmpty?.setAttribute('hidden', '');
      viewItems?.removeAttribute('hidden');
      viewSummary?.setAttribute('hidden', '');
    }
  }

  function openDrawer(): void {
    drawer?.classList.add('is-open');
    backdrop?.classList.add('is-open');
    drawer?.setAttribute('aria-hidden', 'false');
    openBtns.forEach((b) => b.setAttribute('aria-expanded', 'true'));
    document.body.style.overflow = 'hidden';
    closeBtn?.focus();
  }

  function closeDrawer(): void {
    drawer?.classList.remove('is-open');
    backdrop?.classList.remove('is-open');
    drawer?.setAttribute('aria-hidden', 'true');
    openBtns.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    document.body.style.overflow = '';
  }

  function setQuantity(next: number): void {
    state = { quantity: Math.max(0, Math.min(99, next)) };
    saveCart(state);
    render();
  }

  openBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = 'cart';
      render();
      openDrawer();
    });
  });

  closeBtn?.addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
      closeDrawer();
    }
  });

  btnDec?.addEventListener('click', () => setQuantity(state.quantity - 1));
  btnInc?.addEventListener('click', () => setQuantity(state.quantity + 1));
  btnRemove?.addEventListener('click', () => setQuantity(0));

  btnToSummary?.addEventListener('click', () => {
    mode = 'summary';
    render();
  });

  btnBackToCart?.addEventListener('click', () => {
    mode = 'cart';
    render();
  });

  btnSeeGame?.addEventListener('click', () => {
    closeDrawer();
  });

  // Listen to "Add to cart" buttons anywhere on the page
  document.querySelectorAll<HTMLButtonElement>('[data-add-to-cart]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setQuantity(state.quantity + 1);
      mode = 'cart';
      render();
      openDrawer();
    });
  });

  render();
}

