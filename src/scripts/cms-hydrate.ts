/**
 * Lightweight client-side CMS hydrator.
 * 1. If opened with ?preview=1 (from /admin/), applies the user's unsaved draft from localStorage
 *    and displays a sleek floating preview banner so they can verify edits live on the 3D page.
 * 2. Otherwise keeps the fast SSR-rendered content from public/data/site-content.json.
 */

export const CMS_DRAFT_STORAGE_KEY = 'buryat_bingo_cms_draft_v1';

function getByPath(obj: Record<string, any>, path: string): unknown {
  return path.split('.').reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
}

export function applyCmsData(data: Record<string, any>): void {
  if (!data || typeof data !== 'object') return;

  // Text bindings
  document.querySelectorAll<HTMLElement>('[data-cms]').forEach((el) => {
    const key = el.dataset.cms;
    if (!key) return;
    const val = getByPath(data, key);
    if (typeof val === 'string') {
      el.textContent = val;
    }
  });

  // Href bindings (Amazon URL, Gift URL, etc.)
  document.querySelectorAll<HTMLAnchorElement>('[data-cms-href]').forEach((el) => {
    const key = el.dataset.cmsHref;
    if (!key) return;
    const val = getByPath(data, key);
    if (typeof val === 'string' && val.trim().length > 0) {
      el.href = val.trim();
    }
  });

  // Optional footer contacts bar
  const contactsWrap = document.getElementById('footer-contacts-row');
  if (contactsWrap && data.contacts) {
    const c = data.contacts as Record<string, string>;
    const items: string[] = [];
    if (c.email?.trim()) {
      const email = c.email.trim();
      items.push(`<a href="mailto:${escapeHtml(email)}" class="footer-contact-link">${escapeHtml(email)}</a>`);
    }
    if (c.phone?.trim()) {
      const phone = c.phone.trim();
      const tel = phone.replace(/[^\d+]/g, '');
      items.push(`<a href="tel:${escapeHtml(tel)}" class="footer-contact-link">${escapeHtml(phone)}</a>`);
    }
    if (c.instagram?.trim()) {
      const ig = c.instagram.trim();
      const href = ig.startsWith('http') ? ig : `https://instagram.com/${ig.replace(/^@/, '')}`;
      items.push(`<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="footer-contact-link">Instagram</a>`);
    }
    if (c.telegram?.trim()) {
      const tg = c.telegram.trim();
      const href = tg.startsWith('http') ? tg : `https://t.me/${tg.replace(/^@/, '')}`;
      items.push(`<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="footer-contact-link">Telegram</a>`);
    }
    if (items.length > 0) {
      contactsWrap.innerHTML = items.join('<span class="footer-sep" aria-hidden="true"> · </span>');
      contactsWrap.hidden = false;
    } else {
      contactsWrap.innerHTML = '';
      contactsWrap.hidden = true;
    }
  }

  // Dynamic Reviews section (shows automatically when enabled && >= 1 valid review exists)
  const reviewsSection = document.getElementById('reviews');
  const reviewsGrid = document.getElementById('reviews-grid');
  const reviewsSub = document.getElementById('reviews-subtitle');
  if (reviewsSection && reviewsGrid && data.reviews) {
    const revCfg = data.reviews as {
      enabled?: boolean;
      heading?: string;
      subtitle?: string;
      items?: Array<{ author?: string; badge?: string; rating?: number; text?: string }>;
    };
    const items = Array.isArray(revCfg.items)
      ? revCfg.items.filter((r) => r?.text?.trim() && r?.author?.trim())
      : [];

    if (revCfg.enabled !== false && items.length > 0) {
      reviewsSection.hidden = false;
      reviewsGrid.setAttribute('data-count', String(items.length));
      if (reviewsSub) {
        reviewsSub.hidden = !revCfg.subtitle?.trim();
      }
      reviewsGrid.innerHTML = items
        .map((item) => {
          const stars = Math.max(1, Math.min(5, Math.round(Number(item.rating) || 5)));
          const filled = '★★★★★'.slice(0, stars);
          const empty = stars < 5 ? `<span class="review-stars--muted">${'★★★★★'.slice(0, 5 - stars)}</span>` : '';
          const badgeHtml = item.badge?.trim()
            ? `<span class="review-badge">${escapeHtml(item.badge.trim())}</span>`
            : '';
          return (
            `<article class="review-card">` +
            `<div class="review-stars" aria-label="${stars} out of 5 stars">${filled}${empty}</div>` +
            `<blockquote class="review-quote">“${escapeHtml(item.text!.trim())}”</blockquote>` +
            `<footer class="review-meta"><strong class="review-author">${escapeHtml(item.author!.trim())}</strong>${badgeHtml}</footer>` +
            `</article>`
          );
        })
        .join('');
    } else {
      reviewsSection.hidden = true;
      reviewsGrid.innerHTML = '';
    }
  }

  // Update <title> in preview mode
  if (data.seo?.title && typeof data.seo.title === 'string') {
    document.title = data.seo.title;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function initCmsPreview(): void {
  const params = new URLSearchParams(window.location.search);
  if (params.get('preview') === '1') {
    try {
      const raw = localStorage.getItem(CMS_DRAFT_STORAGE_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      applyCmsData(draft);

      // Floating preview banner
      const bar = document.createElement('div');
      bar.setAttribute('role', 'status');
      bar.style.cssText =
        'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:9999;' +
        'background:#102b66;color:#fff;padding:10px 18px;border-radius:999px;' +
        'font-family:Montserrat,sans-serif;font-size:13px;font-weight:600;' +
        'display:flex;align-items:center;gap:14px;box-shadow:0 12px 32px rgba(16,43,102,0.35);';
      bar.innerHTML =
        '<span>Режим предпросмотра из админки</span>' +
        '<a href="./admin/" style="background:#ffcb55;color:#102b66;padding:6px 12px;border-radius:999px;text-decoration:none;font-weight:700;">Вернуться в админку</a>';
      document.body.appendChild(bar);
    } catch {
      // Ignore malformed draft
    }
    return;
  }

  // Live sync with server-side data/site-content.json so edits saved on custom hosting appear immediately
  fetch('./data/site-content.json', { cache: 'no-cache' })
    .then((res) => (res.ok ? res.json() : null))
    .then((liveData) => {
      if (liveData) applyCmsData(liveData);
    })
    .catch(() => {
      // Static SSR content remains intact
    });
}
