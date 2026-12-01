@props(['id' => 'archive-dialog', 'prefix' => 'archive', 'review' => false, 'statusField' => 'status', 'reason' => false])

<dialog @class(['hub-dialog', 'archive-dialog' => ! $review, 'application-decision-dialog' => $review]) id="{{ $id }}" data-admin-confirmation aria-labelledby="{{ $prefix }}-title" aria-describedby="{{ $prefix }}-message">
    <h2 id="{{ $prefix }}-title" data-confirmation-title>{{ __('تأكيد الحذف') }}</h2>
    <p id="{{ $prefix }}-message" data-confirmation-message></p>
    <form method="POST">
        @csrf
        @method('DELETE')
        @if ($review)
            <label data-confirmation-review hidden>
                <input type="checkbox" name="permit_reviewed" value="1" disabled>
                <span></span>
            </label>
        @elseif ($id !== 'archive-dialog')
            <input type="hidden" name="{{ $statusField }}" data-confirm-status-field disabled>
        @endif
        @if ($reason)
            <label class="field" hidden>
                {{ __('سبب الرفض') }}
                <textarea name="rejection_reason" rows="3" maxlength="500" disabled></textarea>
            </label>
        @endif
        <div class="moderation-actions">
            <button class="btn btn-outline admin-action-button" type="button" data-close-dialog autofocus title="{{ __('إلغاء') }}">
                <x-admin.action-icon name="close" />
                <span class="sr-only">{{ __('إلغاء') }}</span>
            </button>
            <button class="btn btn-danger admin-action-button" type="submit" title="{{ __('تأكيد الحذف') }}" data-confirmation-submit>
                <span data-confirmation-danger><x-admin.action-icon :name="$review ? 'close' : ($id === 'archive-dialog' ? 'archive' : 'delete')" /></span>
                <span data-confirmation-check hidden><x-admin.action-icon name="check" /></span>
                <span class="sr-only" data-confirmation-label>{{ __('تأكيد الحذف') }}</span>
            </button>
        </div>
    </form>
</dialog>
