(() => {
    const key = 'fixmate-color-mode';
    const root = document.documentElement;

    function setMode(mode) {
        root.dataset.theme = mode === 'dark' ? 'dark' : 'light';
        document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
            const dark = root.dataset.theme === 'dark';
            button.setAttribute('aria-pressed', String(dark));
            button.title = root.lang === 'en'
                ? (dark ? 'Switch to light mode' : 'Switch to dark mode')
                : (dark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن');
            button.hidden = false;
        });
    }

    try { setMode(localStorage.getItem(key)); } catch { setMode('light'); }
    document.addEventListener('DOMContentLoaded', () => setMode(root.dataset.theme), { once: true });
    document.addEventListener('click', (event) => {
        if (!event.target.closest('[data-theme-toggle]')) return;
        const mode = root.dataset.theme === 'dark' ? 'light' : 'dark';
        setMode(mode);
        try { localStorage.setItem(key, mode); } catch { /* The selection remains active for this page. */ }
    });
    window.addEventListener('storage', (event) => {
        if (event.key === key) setMode(event.newValue);
    });
})();
