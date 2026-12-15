// Getting a backup off the phone. On Android: write it to a temporary file and open the share sheet (save to Drive,
// Files, send to yourself...). In a browser: a normal download.
const cap = () => (typeof window !== 'undefined' ? window.Capacitor : undefined);
const plug = (n) => cap() && cap().Plugins && cap().Plugins[n];
export const canShare = () => !!plug('Filesystem') && !!plug('Share');

export async function shareFile(name, text) {
  if (canShare()) {
    const w = await plug('Filesystem').writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
    await plug('Share').share({ title: 'ORBIT backup', text: 'My ORBIT backup', url: w.uri, dialogTitle: 'Save your ORBIT backup' });
    return 'shared';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.append(a); a.click(); a.remove();
  return 'downloaded';
}
