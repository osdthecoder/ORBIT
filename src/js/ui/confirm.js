export function confirmDialog(text, okLabel = 'Delete') {
  return new Promise((resolve) => {
    const d = document.createElement('div');
    d.className = 'dialog';
    d.innerHTML = '<div class="dialog-box" role="alertdialog"><p></p><div class="row"><button class="btn btn-ghost" data-no>Cancel</button><button class="btn btn-primary" data-yes></button></div></div>';
    d.querySelector('p').textContent = text;
    d.querySelector('[data-yes]').textContent = okLabel;
    const end = (v) => { d.remove(); resolve(v); };
    d.querySelector('[data-yes]').onclick = () => end(true);
    d.querySelector('[data-no]').onclick = () => end(false);
    document.body.append(d);
    d.querySelector('[data-no]').focus();
  });
}

export function notice(title, text, label = 'Nice') {
  return new Promise((resolve) => {
    const d = document.createElement('div');
    d.className = 'dialog';
    d.innerHTML = '<div class="dialog-box celebrate" role="alertdialog"><h2></h2><p></p><div class="row"><button class="btn btn-primary" data-ok></button></div></div>';
    d.querySelector('h2').textContent = title;
    d.querySelector('p').textContent = text;
    d.querySelector('[data-ok]').textContent = label;
    d.querySelector('[data-ok]').onclick = () => { d.remove(); resolve(); };
    document.body.append(d);
  });
}
