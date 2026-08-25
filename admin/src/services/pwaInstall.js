let deferredInstallPrompt = null;

function notifyAvailability() {
  window.dispatchEvent(new CustomEvent('pwa:install-availability'));
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  notifyAvailability();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  notifyAvailability();
});

export function canPromptPwaInstall() {
  return Boolean(deferredInstallPrompt);
}

export async function promptPwaInstall() {
  if (!deferredInstallPrompt) return false;
  const prompt = deferredInstallPrompt;
  deferredInstallPrompt = null;
  await prompt.prompt();
  const choice = await prompt.userChoice;
  notifyAvailability();
  return choice.outcome === 'accepted';
}

export function isPwaInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
}

export function isIosDevice() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}
