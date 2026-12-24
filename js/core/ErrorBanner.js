/**
 * A visible notice for runtime errors, so a broken frame never just freezes the
 * game silently. Plain DOM, because the canvas may be what is failing.
 */
const seen = new Set();

export function reportError(error) {
    const message = String(error?.message ?? error);
    if (seen.has(message)) return; // the same error can fire every frame
    seen.add(message);
    console.error(error);
    showBanner(message);
}

function showBanner(message) {
    let banner = document.getElementById('error-banner');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'error-banner';
        banner.setAttribute('role', 'alert');

        const text = document.createElement('p');
        const detail = document.createElement('code');
        const dismiss = document.createElement('button');
        dismiss.type = 'button';
        dismiss.textContent = 'CONTINUE';
        dismiss.addEventListener('click', () => banner.remove());
        const reload = document.createElement('button');
        reload.type = 'button';
        reload.textContent = 'RELOAD';
        reload.addEventListener('click', () => window.location.reload());

        text.textContent = 'SOMETHING BROKE. Reloading clears the player list.';
        banner.append(text, detail, dismiss, reload);
        document.body.appendChild(banner);
    }
    banner.querySelector('code').textContent = message;
}
