import 'sweetalert2/dist/sweetalert2.min.css'

export async function bookingAlert(options) {
  const { default: Swal } = await import('sweetalert2')
  const direction = document.querySelector('.site')?.dir || document.documentElement.dir
  return Swal.fire({
    ...options,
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
