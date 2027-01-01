(() => {
    const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));

    function normalizeHref(value) {
        const url = new URL(value, window.location.href);
        if (url.hash && (url.pathname === window.location.pathname || url.pathname.endsWith('/'))) {
            return '';
        }
        return url.pathname.replace(/\/$/, '').split('/').pop() || 'index.html';
    }

    function markCurrentPage() {
        const current = window.location.pathname.replace(/\/$/, '').split('/').pop() || 'index.html';
        navLinks.forEach((link) => {
            const href = link.getAttribute('href') || '';
            if (href.startsWith('#') || href.includes('#')) {
                link.removeAttribute('aria-current');
                return;
            }
            const route = normalizeHref(href);
            if (route && route === current) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    markCurrentPage();
    window.addEventListener('pageshow', markCurrentPage);
})();