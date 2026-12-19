// Android back button: close the top layer, then step out of an open editor, then go Home, then leave the app.
export function makeBackHandler({ doc, getCurrent, go, exit }) {
  return function onBack() {
    const layer = doc.querySelector('.qmenu, .dialog');
    if (layer) { (layer.querySelector('[data-no],[data-ok],[data-done],[data-qclose]') || layer).click(); return 'layer'; }
    const gate = doc.querySelector('.gate:not([hidden]) [data-notnow]');
    if (gate) { gate.click(); return 'gate'; }
    const screen = doc.querySelector('.screen:not([hidden])');
    const inner = screen && screen.querySelector('[data-close],[data-cancel]');
    if (inner) { inner.click(); return 'inner'; }
    if (getCurrent() !== 'home') { go('home'); return 'home'; }
    exit();
    return 'exit';
  };
}
