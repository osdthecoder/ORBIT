// A tiny tick on taps that matter. Silent on devices without vibration.
export function startHaptics() {
  document.addEventListener('click', (e) => {
    if (e.target.closest('.check, .hcheck, .wd, .fab, .btn-primary, .chip, [data-nav]')) navigator.vibrate?.(8);
  }, { passive: true });
}
