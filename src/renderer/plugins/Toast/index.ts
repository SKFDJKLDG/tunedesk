let toastEl: HTMLDivElement | null = null
let hideTimer: ReturnType<typeof setTimeout> | null = null

export const showToast = (message: string, duration = 3200) => {
  if (typeof document === 'undefined' || !message) return
  if (!toastEl) {
    toastEl = document.createElement('div')
    toastEl.setAttribute('data-testid', 'qq-toast')
    toastEl.setAttribute('role', 'status')
    toastEl.setAttribute('aria-live', 'polite')
    Object.assign(toastEl.style, {
      position: 'fixed',
      left: '50%',
      bottom: '92px',
      transform: 'translateX(-50%) translateY(8px)',
      zIndex: '10002',
      maxWidth: 'min(480px, calc(100vw - 48px))',
      padding: '9px 16px',
      borderRadius: '999px',
      background: 'var(--qq-surface-elevated, #ffffff)',
      color: 'var(--qq-text-primary, #1f1f1f)',
      border: '1px solid var(--qq-border, rgba(0, 0, 0, 0.1))',
      boxShadow: 'var(--qq-shadow-md, 0 8px 24px rgba(0, 0, 0, 0.12))',
      fontSize: '12.5px',
      lineHeight: '1.45',
      pointerEvents: 'none',
      opacity: '0',
      transition: 'opacity 0.18s ease, transform 0.18s ease',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    })
    document.body.appendChild(toastEl)
  }

  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }

  toastEl.textContent = message
  // Force reflow so rapid consecutive toasts stay visible
  void toastEl.offsetWidth
  toastEl.style.opacity = '1'
  toastEl.style.transform = 'translateX(-50%) translateY(0)'

  hideTimer = setTimeout(() => {
    if (!toastEl) return
    toastEl.style.opacity = '0'
    toastEl.style.transform = 'translateX(-50%) translateY(8px)'
    hideTimer = null
  }, duration)
}
