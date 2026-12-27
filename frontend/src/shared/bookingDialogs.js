import 'sweetalert2/dist/sweetalert2.min.css'

export async function bookingAlert(options) {
  const { default: Swal } = await import('sweetalert2')
  const direction = document.documentElement.dir
  return Swal.fire({
    ...options,
    animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    customClass: { popup: 'tekram-dialog' },
    confirmButtonColor: options.icon === 'warning' ? '#ab3737' : '#14665c',
    cancelButtonColor: '#506462',
    didOpen: popup => { popup.dir = direction || 'ltr' },
  })
}

export async function confirmCancellation(t, message) {
  const { isConfirmed } = await bookingAlert({
    titleText: t('Cancel booking'),
    text: t(message),
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: t('Cancel booking'),
    cancelButtonText: t('Keep booking'),
    confirmButtonColor: '#ab3737',
    focusCancel: true,
  })
  return isConfirmed
}
