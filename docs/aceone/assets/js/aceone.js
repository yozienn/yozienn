/**
 * File: public/assets/js/aceone.js
 * Ace One MIS — Client-side JavaScript
 * Sidebar toggle, theme switcher, user menu, modals, alerts, utilities.
 * No external dependencies — vanilla JS only.
 */

'use strict';

/* ============================================================
   SIDEBAR TOGGLE
   ============================================================ */

function isMobileNav() {
  return window.innerWidth <= 1024;
}

function toggleSidebar() {
  const shell = document.getElementById('appShell');
  if (!shell) return;

  if (isMobileNav()) {
    // Mobile: slide the drawer in/out over the content
    const open = shell.classList.toggle('nav-open');
    const bd   = document.getElementById('navBackdrop');
    if (bd) bd.classList.toggle('show', open);
    document.body.style.overflow = open ? 'hidden' : '';
  } else {
    // Desktop: collapse to the icon rail
    const collapsed = shell.classList.toggle('collapsed');
    localStorage.setItem('aceone_sidebar', collapsed ? '1' : '0');
  }
}

function closeMobileNav() {
  const shell = document.getElementById('appShell');
  const bd    = document.getElementById('navBackdrop');
  if (shell) shell.classList.remove('nav-open');
  if (bd) bd.classList.remove('show');
  document.body.style.overflow = '';
}

// Restore sidebar state on load
function restoreSidebar() {
  const shell = document.getElementById('appShell');
  if (!shell) return;

  // Drawer always starts closed on mobile
  shell.classList.remove('nav-open');

  if (!isMobileNav()) {
    if (localStorage.getItem('aceone_sidebar') === '1') shell.classList.add('collapsed');
  }
}

// Close the drawer after tapping any nav link
document.addEventListener('click', function (e) {
  if (!isMobileNav()) return;
  if (e.target.closest('.sidebar a')) closeMobileNav();
});

// Reset cleanly when crossing the breakpoint
window.addEventListener('resize', function () {
  if (!isMobileNav()) closeMobileNav();
});

// Escape closes the drawer
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') closeMobileNav();
});

/* ============================================================
   THEME TOGGLE (light / dark)
   ============================================================ */

function toggleTheme() {
  const html      = document.documentElement;
  const isDark    = html.getAttribute('data-theme') === 'dark';
  const newTheme  = isDark ? 'light' : 'dark';

  html.setAttribute('data-theme', newTheme);
  localStorage.setItem('aceone_theme', newTheme);
  updateThemeIcon(newTheme);
}

function restoreTheme() {
  const saved = localStorage.getItem('aceone_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}

function updateThemeIcon(theme) {
  const icon = document.getElementById('themeIcon');
  if (!icon) return;

  if (theme === 'dark') {
    // Moon icon
    icon.innerHTML = `
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    `;
  } else {
    // Sun icon
    icon.innerHTML = `
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/>
      <line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/>
      <line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    `;
  }
}

/* ============================================================
   USER MENU DROPDOWN
   ============================================================ */

function toggleUserMenu() {
  const menu = document.getElementById('userMenu');
  if (!menu) return;

  const isOpen = menu.style.display !== 'none';

  if (isOpen) {
    closeUserMenu();
  } else {
    // Close notif menu if open
    closeNotifMenu();
    menu.style.display = '';
    // Close on outside click
    setTimeout(() => {
      document.addEventListener('click', closeUserMenuOnOutsideClick, { once: true });
    }, 10);
  }
}

function closeUserMenu() {
  const menu = document.getElementById('userMenu');
  if (menu) menu.style.display = 'none';
}

function closeUserMenuOnOutsideClick(e) {
  const wrap = document.getElementById('userMenuWrap');
  if (wrap && !wrap.contains(e.target)) {
    closeUserMenu();
  }
}

function toggleSidebarGroup(id) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('open');
}

function toggleNotifMenu() {
  const menu = document.getElementById('notifMenu');
  if (!menu) return;

  const isOpen = menu.style.display !== 'none';

  if (isOpen) {
    closeNotifMenu();
  } else {
    // Close user menu if open
    closeUserMenu();
    menu.style.display = '';
    setTimeout(() => {
      document.addEventListener('click', closeNotifMenuOnOutsideClick, { once: true });
    }, 10);
  }
}

function closeNotifMenu() {
  const menu = document.getElementById('notifMenu');
  if (menu) menu.style.display = 'none';
}

function closeNotifMenuOnOutsideClick(e) {
  const wrap = document.getElementById('notifWrap');
  if (wrap && !wrap.contains(e.target)) {
    closeNotifMenu();
  }
}

/* ============================================================
   FLASH MESSAGE AUTO-DISMISS
   ============================================================ */

function initFlashDismiss() {
  const flash = document.getElementById('flashAlert');
  if (!flash) return;

  // Auto-dismiss after 5 seconds with fade
  setTimeout(() => {
    flash.style.transition = 'opacity 400ms ease';
    flash.style.opacity    = '0';
    setTimeout(() => flash.remove(), 420);
  }, 5000);
}

/* ============================================================
   GLOBAL SEARCH
   ============================================================ */

function initGlobalSearch() {
  const input = document.getElementById('globalSearch');
  const panel = document.getElementById('globalSearchResults');
  const wrap  = document.getElementById('globalSearchWrap');
  if (!input || !panel || !wrap) return;

  let debounceTimer;
  let activeIndex = -1;
  let lastItems = [];
  let abortCtrl = null;

  function appBase() {
    return (document.body?.dataset?.baseUrl || '').replace(/\/$/, '');
  }

  function searchUrl(q) {
    return `${appBase()}/api/search?q=${encodeURIComponent(q)}`;
  }

  function resultHref(url) {
    if (!url) return '#';
    if (/^https?:\/\//i.test(url)) return url;
    return `${appBase()}${url.startsWith('/') ? url : '/' + url}`;
  }

  function hidePanel() {
    panel.hidden = true;
    panel.innerHTML = '';
    activeIndex = -1;
    lastItems = [];
    input.setAttribute('aria-expanded', 'false');
  }

  function showEmpty(msg) {
    panel.innerHTML = `<div style="padding:16px;font-size:13px;color:var(--text-tertiary);">${msg}</div>`;
    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function render(items) {
    lastItems = items;
    activeIndex = -1;
    if (!items.length) {
      showEmpty('No matches found.');
      return;
    }

    const typeColor = {
      Page: 'var(--info)', Employee: 'var(--accent)', Staff: 'var(--accent)',
      Applicant: 'var(--gold)', Client: 'var(--success)', Payslip: 'var(--success)',
      Invoice: 'var(--danger)', Request: 'var(--gold)', Leave: 'var(--text-secondary)',
    };

    panel.innerHTML = items.map((item, i) => {
      const href = resultHref(item.url);
      const color = typeColor[item.type] || 'var(--text-tertiary)';
      return `<a href="${href}" role="option" data-idx="${i}" class="gs-item"
        style="display:block;padding:10px 14px;text-decoration:none;color:var(--text-primary);border-bottom:1px solid var(--border-subtle);">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline;">
          <div style="font-size:13px;font-weight:600;line-height:1.35;">${escapeHtml(item.title || '')}</div>
          <span style="font-size:10px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:${color};flex-shrink:0;">${escapeHtml(item.type || '')}</span>
        </div>
        <div style="font-size:11px;color:var(--text-tertiary);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.subtitle || '')}</div>
      </a>`;
    }).join('');

    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlight() {
    panel.querySelectorAll('.gs-item').forEach((el, i) => {
      el.style.background = i === activeIndex ? 'var(--bg-sunken)' : '';
    });
  }

  async function runSearch(q) {
    if (q.length < 2) {
      hidePanel();
      return;
    }
    if (abortCtrl) abortCtrl.abort();
    abortCtrl = new AbortController();
    showEmpty('Searching…');
    try {
      const res = await fetch(searchUrl(q), {
        credentials: 'same-origin',
        headers: { 'Accept': 'application/json' },
        signal: abortCtrl.signal,
        cache: 'no-store',
      });
      if (!res.ok) {
        showEmpty(res.status === 401 ? 'Sign in again to search.' : 'Search failed.');
        return;
      }
      const data = await res.json();
      render(Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      showEmpty('Search unavailable.');
    }
  }

  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => runSearch(input.value.trim()), 220);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hidePanel();
      input.blur();
      return;
    }
    if (panel.hidden || !lastItems.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % lastItems.length;
      highlight();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + lastItems.length) % lastItems.length;
      highlight();
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      const link = panel.querySelector(`.gs-item[data-idx="${activeIndex}"]`);
      if (link) window.location.href = link.href;
    }
  });

  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) hidePanel();
  });

  // Keyboard shortcut: Ctrl+K / Cmd+K to focus search
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      input.focus();
      input.select();
    }
  });
}

/* ============================================================
   MODAL UTILITY
   ============================================================ */

const Modal = {
  show(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    // Trap focus
    setTimeout(() => {
      const focusable = el.querySelector('input, select, textarea, button, [tabindex]');
      if (focusable) focusable.focus();
    }, 50);
  },

  hide(id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
    document.body.style.overflow = '';
  },

  init() {
    // Close on backdrop click
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) {
        this.hide(e.target.closest('.modal-wrap')?.id);
      }
    });
    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const open = document.querySelector('.modal-wrap[style*="flex"]');
        if (open) this.hide(open.id);
      }
    });
  }
};

/* ============================================================
   CONFIRM DELETE (replaces browser confirm)
   ============================================================ */

function confirmDelete(message, formEl) {
  if (!message) message = 'Are you sure? This action cannot be undone.';

  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position:fixed;inset:0;background:rgba(0,0,0,0.5);
    display:flex;align-items:center;justify-content:center;z-index:999;
    animation:fadeIn 150ms ease-out;
  `;

  overlay.innerHTML = `
    <div style="background:var(--bg-surface);border:1px solid var(--border-default);
      border-radius:var(--radius-lg);padding:24px;max-width:400px;width:90%;
      box-shadow:var(--shadow-xl);">
      <div style="font-weight:700;font-size:15px;margin-bottom:8px;">Confirm Action</div>
      <div style="font-size:13px;color:var(--text-secondary);margin-bottom:20px;">${message}</div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button id="confirmCancel" class="btn btn-secondary">Cancel</button>
        <button id="confirmOk"     class="btn btn-danger">Delete</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelector('#confirmCancel').addEventListener('click', () => {
    overlay.remove();
  });

  overlay.querySelector('#confirmOk').addEventListener('click', () => {
    overlay.remove();
    if (formEl) formEl.submit();
  });

  return false; // prevent default form submission
}

/* ============================================================
   TOAST NOTIFICATIONS
   ============================================================ */

const Toast = {
  container: null,

  init() {
    if (this.container) return;
    this.container = document.createElement('div');
    this.container.style.cssText = `
      position:fixed;bottom:24px;right:24px;z-index:9999;
      display:flex;flex-direction:column;gap:8px;
      pointer-events:none;
    `;
    document.body.appendChild(this.container);
  },

  show(message, type = 'info', duration = 4000) {
    this.init();

    const colors = {
      success: 'var(--brand-green-600)',
      error:   'var(--brand-red-600)',
      warning: 'var(--gold-soft-text)',
      info:    'var(--accent)',
    };

    const toast = document.createElement('div');
    toast.style.cssText = `
      padding:12px 16px;background:var(--bg-surface);
      border:1px solid var(--border-default);border-radius:var(--radius-md);
      box-shadow:var(--shadow-lg);font-size:13px;font-weight:500;
      color:${colors[type] || colors.info};
      pointer-events:all;animation:fadeIn 200ms ease-out;
      display:flex;align-items:center;gap:8px;max-width:320px;
    `;
    toast.textContent = message;
    this.container.appendChild(toast);

    setTimeout(() => {
      toast.style.transition = 'opacity 300ms, transform 300ms';
      toast.style.opacity    = '0';
      toast.style.transform  = 'translateX(20px)';
      setTimeout(() => toast.remove(), 320);
    }, duration);
  },

  success(msg) { this.show(msg, 'success'); },
  error(msg)   { this.show(msg, 'error');   },
  warning(msg) { this.show(msg, 'warning'); },
};

/* ============================================================
   TABLE SORT (client-side, for small tables)
   ============================================================ */

function initTableSort() {
  const parseSortValue = (raw) => {
    const text = (raw || '').replace(/\s+/g, ' ').trim();
    // Strip currency / percent / thousand separators for numeric compare
    const numeric = text.replace(/[₱,\s%]/g, '').replace(/[()]/g, '');
    if (numeric !== '' && !isNaN(numeric) && /[\d.]/.test(numeric)) {
      return { type: 'num', value: parseFloat(numeric) };
    }
    return { type: 'str', value: text.toLowerCase() };
  };

  document.querySelectorAll('.tbl.sortable thead th[data-sort]').forEach(th => {
    th.style.cursor = 'pointer';
    th.title = th.title || 'Click to sort';
    th.addEventListener('click', () => {
      const table  = th.closest('table');
      const tbody  = table?.querySelector('tbody');
      if (!tbody) return;

      const col    = Array.from(th.parentElement.children).indexOf(th);
      const dir    = th.dataset.dir === 'asc' ? 'desc' : 'asc';
      th.dataset.dir = dir;

      const rows = Array.from(tbody.rows).filter(r => r.cells.length > 1);
      rows.sort((a, b) => {
        const valA = parseSortValue(a.cells[col]?.textContent);
        const valB = parseSortValue(b.cells[col]?.textContent);
        let cmp = 0;
        if (valA.type === 'num' && valB.type === 'num') {
          cmp = valA.value - valB.value;
        } else {
          cmp = String(valA.value).localeCompare(String(valB.value), 'en', { numeric: true });
        }
        return dir === 'asc' ? cmp : -cmp;
      });

      rows.forEach(r => tbody.appendChild(r));

      // Update sort indicators without wiping header markup
      th.closest('tr').querySelectorAll('th').forEach(h => {
        h.textContent = h.textContent.replace(/\s*[↑↓]$/, '');
      });
      th.textContent = th.textContent.replace(/\s*[↑↓]$/, '') + (dir === 'asc' ? ' ↑' : ' ↓');
    });
  });
}

/* ============================================================
   KANBAN — stage drag indicator (visual only)
   ============================================================ */

function initKanban() {
  const cards = document.querySelectorAll('.kanban-card');
  if (!cards.length) return;

  cards.forEach(card => {
    card.setAttribute('draggable', 'true');

    card.addEventListener('dragstart', () => {
      card.style.opacity = '0.5';
    });
    card.addEventListener('dragend', () => {
      card.style.opacity = '1';
    });
  });
}

/* ============================================================
   PROGRESS BAR ANIMATION (trigger on scroll into view)
   ============================================================ */

function initProgressBars() {
  const bars = document.querySelectorAll('.progress-fill');
  if (!bars.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const bar = entry.target;
        const target = bar.style.width;
        bar.style.width = '0%';
        requestAnimationFrame(() => {
          bar.style.transition = 'width 600ms ease';
          bar.style.width = target;
        });
        observer.unobserve(bar);
      }
    });
  }, { threshold: 0.1 });

  bars.forEach(bar => observer.observe(bar));
}

/* ============================================================
   FORM VALIDATION HELPER
   ============================================================ */

function initFormValidation() {
  document.querySelectorAll('form[data-validate]').forEach(form => {
    form.addEventListener('submit', (e) => {
      let valid = true;

      form.querySelectorAll('[required]').forEach(field => {
        field.style.borderColor = '';
        if (!field.value.trim()) {
          field.style.borderColor = 'var(--danger)';
          field.focus();
          valid = false;
        }
      });

      if (!valid) {
        e.preventDefault();
        Toast.error('Please fill in all required fields.');
      }
    });
  });
}

/* ============================================================
   DATE INPUT HELPERS
   ============================================================ */

// Ensure date_to >= date_from on forms with both fields
function initDateRangeValidation() {
  const fromFields = document.querySelectorAll('input[name="date_from"], input[name="period_start"], input[name="from"]');
  fromFields.forEach(fromField => {
    const form    = fromField.closest('form');
    if (!form) return;
    const toField = form.querySelector('input[name="date_to"], input[name="period_end"], input[name="to"]');
    if (!toField)  return;

    fromField.addEventListener('change', () => {
      if (toField.value && toField.value < fromField.value) {
        toField.value = fromField.value;
      }
      toField.min = fromField.value;
    });
  });
}

/* ============================================================
   COPY TO CLIPBOARD
   ============================================================ */

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    Toast.success('Copied to clipboard!');
  }).catch(() => {
    // Fallback for older browsers
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity  = '0';
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    el.remove();
    Toast.success('Copied!');
  });
}

/* ============================================================
   NUMBER / CURRENCY FORMATTER
   ============================================================ */

function formatPeso(amount) {
  return '₱' + Number(amount).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/* ============================================================
   PRINT PAYSLIP
   ============================================================ */

function printSection(id) {
  const el = document.getElementById(id);
  if (!el) return;

  const win = window.open('', '_blank');
  win.document.write(`
    <html><head>
      <title>Ace One MIS — Print</title>
      <link rel="stylesheet" href="/aceone/public/assets/css/aceone.css">
      <style>body { background:white; padding:24px; }</style>
    </head><body>${el.innerHTML}</body></html>
  `);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 800);
}

/* ============================================================
   INIT — runs on DOMContentLoaded
   ============================================================ */

function initDeductTips() {
  const tips = document.querySelectorAll('.deduct-tip');
  if (!tips.length) return;

  const closeAll = (except = null) => {
    tips.forEach((tip) => {
      if (tip !== except) tip.classList.remove('is-open');
    });
  };

  tips.forEach((tip) => {
    tip.addEventListener('mouseenter', () => {
      closeAll(tip);
      tip.classList.add('is-open');
    });
    tip.addEventListener('mouseleave', () => {
      tip.classList.remove('is-open');
      if (document.activeElement === tip) tip.blur();
    });
    tip.addEventListener('focus', () => {
      closeAll(tip);
      tip.classList.add('is-open');
    });
    tip.addEventListener('blur', () => {
      tip.classList.remove('is-open');
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.deduct-tip')) closeAll();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  // Restore persisted state
  restoreSidebar();
  restoreTheme();

  // UI components
  initFlashDismiss();
  initGlobalSearch();
  initTableSort();
  initKanban();
  initProgressBars();
  initFormValidation();
  initDateRangeValidation();
  initDeductTips();
  Modal.init();
});

// Also run on partial page loads (back/forward cache)
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    restoreSidebar();
    restoreTheme();
  }
});


/* ============================================================
   LOGOUT CONFIRMATION
   ============================================================ */
function confirmLogout(e) {
  const ok = window.confirm('Sign out of Ace One MIS?\n\nYou will need to log in again to continue.');
  if (!ok && e) { e.preventDefault(); e.stopPropagation(); }
  return ok;
}
