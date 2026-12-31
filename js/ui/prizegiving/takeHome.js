const LARGER = 4; // a pixel of 1988 is this many of today

/** The photograph as a file, large enough for somebody's phone. */
function print(photo) {
    const paper = document.createElement('canvas');
    [paper.width, paper.height] = [photo.width * LARGER, photo.height * LARGER];
    const ctx = paper.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(photo, 0, 0, paper.width, paper.height);
    return new Promise((resolve, reject) => { paper.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no picture'))), 'image/png'); });
}

/**
 * Whoever wants it can have it. A phone asks where to put it, anything else puts it where such things go. Has to be called while a finger or a key is
 * still doing something, or no browser allows it. Resolves to 'shared', 'saved', 'kept' (somebody has thought better of it) or 'failed'.
 */
export async function takeHome(photo, { navigator: phone = globalThis.navigator, name = 'bierfest-games.png' } = {}) {
    try {
        const blob = await print(photo);
        const file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
        if (file && phone?.canShare?.({ files: [file] })) {
            try {
                await phone.share({ files: [file] });
                return 'shared';
            } catch (error) {
                if (error?.name === 'AbortError') return 'kept';
            }
        }
        const url = URL.createObjectURL(blob);
        const link = Object.assign(document.createElement('a'), { href: url, download: name });
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        return 'saved';
    } catch (error) {
        console.warn('The photograph stays here', error);
        return 'failed';
    }
}
