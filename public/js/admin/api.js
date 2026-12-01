(() => {
    const content = document.querySelector('[data-admin-api-content]');
    if (!content?.dataset.adminApiRoutes) return;

    const routes = JSON.parse(content.dataset.adminApiRoutes);
    const english = document.documentElement.lang === 'en';
    const failed = english ? 'The request failed. Please try again.' : 'تعذّر تنفيذ الطلب. حاول مرة أخرى.';
    const token = document.querySelector('meta[name="csrf-token"]').content;
    let readRequest;
    let saving = false;

    function matchRoute(url, method, reverse = false) {
        for (const route of routes) {
            if (route[reverse ? 'apiMethod' : 'webMethod'] !== method) continue;
            const from = new URL(route[reverse ? 'api' : 'web']);
            if (from.origin !== url.origin) continue;
            const pattern = from.pathname.split(/(~param\d+~)/).map(part =>
                /^~param\d+~$/.test(part) ? '([^/]+)' : part.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&')
            ).join('');
            const match = url.pathname.match(new RegExp('^' + pattern + '/?$'));
            if (!match) continue;

            const target = new URL(route[reverse ? 'web' : 'api'].replace(/~param(\d+)~/g, (_, index) => match[Number(index) + 1]));
            target.search = url.search;
            target.hash = url.hash;
            return {target, method: route.apiMethod};
        }
        return null;
    }

    function announce(message, error = false, host = null) {
        const placement = host || content.querySelector('main, [role="main"]') || content;
        placement.querySelector('[data-admin-api-notice]')?.remove();
        const notice = document.createElement('p');
        notice.dataset.adminApiNotice = '';
        notice.className = 'panel';
        notice.setAttribute('role', error ? 'alert' : 'status');
        notice.textContent = message;
        placement.prepend(notice);
    }

    async function request(url, options = {}) {
        const response = await fetch(url, {
            ...options,
            headers: {Accept: 'application/json', 'X-CSRF-TOKEN': token},
            redirect: 'error',
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
            const error = new Error(Object.values(payload.errors ?? {}).flat().join(' ') || payload.message || failed);
            error.fields = payload.errors ?? {};
            throw error;
        }
        return payload;
    }

    function showPage(html, url) {
        const template = document.createElement('template');
        template.innerHTML = html;
        for (const link of template.content.querySelectorAll('a[href]')) {
            const web = matchRoute(new URL(link.getAttribute('href'), location.href), 'GET', true);
            if (web) link.href = web.target.href;
        }

        document.dispatchEvent(new Event('turbo:before-cache'));
        const results = content.querySelector('[data-admin-api-results]');
        (results || content).replaceChildren(template.content);
        if (results) {
            const filters = content.querySelector('form[data-admin-api-filters]');
            for (const field of filters.elements) {
                if (field.name) field.value = url.searchParams.get(field.name) ?? '';
            }
        }
        document.body.style.overflow = '';
        document.dispatchEvent(new Event('turbo:load'));
    }

    async function refresh(url, push = false) {
        const route = matchRoute(url, 'GET');
        if (!route) return false;
        readRequest?.abort();
        const controller = new AbortController();
        readRequest = controller;
        content.setAttribute('aria-busy', 'true');
        try {
            const payload = await request(route.target, {signal: controller.signal});
            if (controller.signal.aborted) return false;
            if (typeof payload.html !== 'string') throw new Error(failed);
            const pagination = payload.pagination ?? payload;
            if (pagination && pagination.current_page > pagination.last_page) {
                url.searchParams.set('page', pagination.last_page);
                return refresh(url, true);
            }
            if (push && url.href !== location.href) history.pushState(null, '', url);
            showPage(payload.html, url);
            return true;
        } catch (error) {
            if (!controller.signal.aborted) announce(error.message || failed, true);
            return false;
        } finally {
            if (readRequest === controller) content.removeAttribute('aria-busy');
        }
    }

    document.addEventListener('submit', async event => {
        const form = event.target;
        if (event.defaultPrevented || !(form instanceof HTMLFormElement)) return;
        if (!content.contains(form) && !form.closest('[data-admin-confirmation]')) return;
        const body = new FormData(form, event.submitter);
        const method = (body.get('_method') || form.getAttribute('method') || 'GET').toUpperCase();
        const url = new URL(form.action);
        const route = matchRoute(url, method);
        if (!route) return;

        event.preventDefault();
        if (saving) return;
        if (method === 'GET') {
            url.search = new URLSearchParams(body);
            await refresh(url, true);
            return;
        }

        readRequest?.abort();
        saving = true;
        form.setAttribute('aria-busy', 'true');
        if (event.submitter) event.submitter.disabled = true;
        const multipart = form.enctype === 'multipart/form-data';
        if (!multipart) {
            body.delete('_method');
            body.delete('_token');
        }
        form.querySelectorAll('[data-admin-field-error]').forEach(error => error.remove());
        form.querySelectorAll('.field.has-error').forEach(field => field.classList.remove('has-error'));
        form.querySelectorAll('[aria-invalid="true"]').forEach(input => input.removeAttribute('aria-invalid'));
        try {
            const payload = await request(route.target, {method: multipart ? 'POST' : route.method, body: multipart ? body : new URLSearchParams(body)});
            const current = new URL(location.href);
            const destination = new URL(payload.location || form.dataset.adminSuccessUrl || current.href, current);
            if (destination.origin === current.origin && destination.pathname !== current.pathname &&
                matchRoute(destination, 'GET')) {
                location.assign(destination);
                return;
            }
            const archive = form.closest('dialog');
            if (archive?.open) archive.close();
            if (await refresh(current) && payload.message) announce(payload.message);
        } catch (error) {
            let firstInvalid;
            for (const [name, messages] of Object.entries(error.fields ?? {})) {
                const input = form.elements.namedItem(name);
                const field = input instanceof HTMLElement ? input.closest('.field') : null;
                if (!field) continue;
                const feedback = document.createElement('span');
                feedback.className = 'field-error';
                feedback.dataset.adminFieldError = '';
                feedback.textContent = messages[0];
                field.classList.add('has-error');
                field.append(feedback);
                input.setAttribute('aria-invalid', 'true');
                firstInvalid ??= input;
            }
            announce(error.message || failed, true, form);
            firstInvalid?.focus();
        } finally {
            saving = false;
            form.removeAttribute('aria-busy');
            if (event.submitter) event.submitter.disabled = false;
        }
    });

    content.addEventListener('click', event => {
        const link = event.target.closest('a[href]');
        if (!link || event.defaultPrevented || event.button !== 0 || link.target || link.download ||
            event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const url = new URL(link.href);
        if (url.pathname !== location.pathname || url.hash || !matchRoute(url, 'GET')) return;
        event.preventDefault();
        if (!saving) refresh(url, true);
    });

    document.addEventListener('change', (event) => {
        if (!event.target.matches('[data-file-picker] input[type="file"]')) return;
        const name = event.target.closest('[data-file-picker]').querySelector('.file-picker-name');
        name.textContent = event.target.files[0]?.name ?? name.dataset.empty;
    });

    window.addEventListener('popstate', () => {
        if (!saving) refresh(new URL(location.href));
    });
})();
