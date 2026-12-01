const triggers = new WeakMap();
const feeds = new WeakMap();

function loadActivity(state) {
    if (!state || state.loading || !state.next) return;

    const { dialog, scroll, items, status, more } = state;
    state.loading = true;
    state.failed = false;
    more.hidden = true;
    scroll.setAttribute('aria-busy', 'true');
    status.textContent = dialog.dataset.loadingMessage;

    fetch(state.next, { headers: { Accept: 'application/json' } })
        .then(response => {
            if (!response.ok) throw new Error('Could not load activity');
            return response.json();
        })
        .then(page => {
            items.insertAdjacentHTML('beforeend', page.html);
            state.next = page.next;
            status.textContent = '';
        })
        .catch(() => {
            state.failed = true;
            status.textContent = dialog.dataset.failureMessage;
        })
        .finally(() => {
            state.loading = false;
            scroll.removeAttribute('aria-busy');
            more.hidden = !state.next;
        });
}

function openActivity(dialog) {
    let state = feeds.get(dialog);
    if (!state) {
        state = {
            dialog,
            scroll: dialog.querySelector('[data-activity-scroll]'),
            items: dialog.querySelector('[data-activity-items]'),
            status: dialog.querySelector('[data-activity-status]'),
            more: dialog.querySelector('[data-activity-more]'),
            next: dialog.dataset.overviewActivity,
        };
        if ('IntersectionObserver' in window) {
            state.observer = new IntersectionObserver(([entry]) => {
                if (entry.isIntersecting && dialog.open && !state.failed) loadActivity(state);
            }, { root: state.scroll, rootMargin: '0px 0px 40px 0px' });
        }
        feeds.set(dialog, state);
    }

    state.observer?.observe(state.more);
    if (!state.items.childElementCount) loadActivity(state);
}

document.addEventListener('click', (event) => {
    const menu = event.target.closest('[data-admin-sidebar-toggle]');
    if (menu) {
        menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') === 'false' ? 'true' : 'false');
    }

    const opener = event.target.closest('[data-archive-action], [data-open-dialog]');
    if (opener) {
        const dialog = document.getElementById(opener.dataset.openDialog ?? 'archive-dialog');
        if (!dialog || dialog.open) return;

        const { confirmAction, confirmMethod, confirmStatus, confirmReview, confirmMessage, confirmTitle, confirmLabel, archiveAction, archiveMessage } = opener.dataset;
        if (confirmAction || archiveAction) {
            const form = dialog.querySelector('form');
            form.action = confirmAction || archiveAction;
            form.elements._method.value = confirmMethod ?? 'DELETE';
            dialog.querySelector('[data-confirmation-message]').textContent = confirmMessage ?? archiveMessage;

            if (confirmAction) {
                const status = form.querySelector('[data-confirm-status-field]');
                if (status) {
                    status.disabled = !confirmStatus;
                    status.value = confirmStatus ?? '';
                }
                const reviewField = form.elements.permit_reviewed;
                if (reviewField) {
                    reviewField.checked = false;
                    reviewField.disabled = !confirmReview;
                    reviewField.required = Boolean(confirmReview);
                    reviewField.parentElement.hidden = !confirmReview;
                    reviewField.nextElementSibling.textContent = confirmReview ?? '';
                }
                form.querySelector('[data-admin-api-notice]')?.remove();
                const reason = form.elements.rejection_reason;
                if (reason) {
                    reason.value = '';
                    reason.required = confirmStatus === 'rejected';
                    reason.disabled = !reason.required;
                    reason.parentElement.hidden = !reason.required;
                }
                const positive = opener.dataset.confirmPositive === undefined
                    ? Boolean(confirmStatus || confirmReview)
                    : opener.dataset.confirmPositive === 'true';
                dialog.querySelector('[data-confirmation-title]').textContent = confirmTitle;
                const submit = dialog.querySelector('[data-confirmation-submit]');
                submit.title = confirmLabel;
                submit.querySelector('[data-confirmation-label]').textContent = confirmLabel;
                submit.classList.toggle('btn-danger', !positive);
                submit.classList.toggle('btn-primary', positive);
                submit.querySelector('[data-confirmation-danger]').hidden = positive;
                submit.querySelector('[data-confirmation-check]').hidden = !positive;
            }
        }

        if (opener.dataset.editorAction) {
            const form = dialog.querySelector('form');
            form.reset();
            form.action = opener.dataset.editorAction;
            form.elements._method.disabled = !opener.dataset.editorMethod;
            form.elements.name.value = opener.dataset.editorName ?? '';
            form.elements.description.value = opener.dataset.editorDescription ?? '';
            form.elements.category_id.value = opener.dataset.editorCategory ?? '';
            form.elements.image.required = form.elements._method.disabled;
            form.elements.image.dispatchEvent(new Event('change', { bubbles: true }));
            const title = dialog.querySelector('[data-editor-heading]');
            title.textContent = opener.dataset.editorTitle;
            const preview = form.querySelector('[data-editor-preview]');
            preview.hidden = !opener.dataset.editorImage;
            if (preview.hidden) preview.querySelector('img').removeAttribute('src');
            else preview.querySelector('img').src = opener.dataset.editorImage;
            form.querySelectorAll('[data-admin-api-notice], [data-admin-field-error]').forEach(error => error.remove());
            form.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
            form.querySelectorAll('.has-error').forEach(field => field.classList.remove('has-error'));
        }

        if (opener.hasAttribute('data-close-previous')) {
            const previous = opener.closest('dialog');
            previous.close();
            triggers.set(dialog, triggers.get(previous));
        } else {
            triggers.set(dialog, opener);
        }
        dialog.showModal();
        if (dialog.hasAttribute('data-overview-activity')) openActivity(dialog);
    }

    if (event.target.matches('#user-action-dialog[open]')) {
        const bounds = event.target.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
            event.target.close();
        }
    }

    const close = event.target.closest('[data-close-dialog]');
    if (close) close.closest('dialog')?.close();

    const stepButton = event.target.closest('[data-step-back], [data-step-next]');
    if (stepButton) {
        const dialog = stepButton.closest('[data-step-dialog]');
        const steps = [...dialog.querySelectorAll('[data-step]')];
        const nextIndex = stepButton.hasAttribute('data-step-next') ? 1 : 0;
        steps.forEach((step, index) => { step.hidden = index !== nextIndex; });
        dialog.querySelector('[data-step-back]').hidden = nextIndex === 0;
        dialog.querySelector('[data-step-next]').hidden = nextIndex === steps.length - 1;
        steps[nextIndex].querySelector('h3').focus();
    }

    const more = event.target.closest('[data-activity-more]');
    if (more) loadActivity(feeds.get(more.closest('dialog')));
});

document.addEventListener('close', (event) => {
    const dialog = event.target;
    feeds.get(dialog)?.observer?.disconnect();
    triggers.get(dialog)?.focus();
}, true);
