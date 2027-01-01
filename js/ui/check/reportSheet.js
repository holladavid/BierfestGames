/** The report as text on a sheet of paper in front of the picture: a canvas cannot be copied from. Plain DOM. */
let sheet = null;

export const isReportOpen = () => sheet !== null;

export function closeReport() {
    sheet?.remove();
    sheet = null;
}

/** What browsers allow only inside a tap, and some not even there: then it is at least selected. */
async function copy(field) {
    try {
        await navigator.clipboard.writeText(field.value);
        return true;
    } catch (_) {
        field.focus();
        field.select();
        try { return document.execCommand('copy'); } catch (__) { return false; }
    }
}

export function openReport(text) {
    closeReport();
    sheet = document.createElement('div');
    sheet.id = 'report';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Report of the testing office');
    const field = document.createElement('textarea');
    field.readOnly = true;
    field.spellcheck = false;
    field.wrap = 'off';
    field.value = text;
    const button = (label, look, run) => {
        const element = document.createElement('button');
        element.type = 'button';
        element.className = `touch-btn ${look}`;
        element.textContent = label;
        element.addEventListener('click', () => run(element));
        return element;
    };
    const buttons = document.createElement('div');
    buttons.append(
        button('COPY', 'touch-btn-start', async (element) => { element.textContent = await copy(field) ? 'COPIED' : 'SELECTED: COPY IT YOURSELF'; }),
        button('CLOSE', '', closeReport)
    );
    sheet.append(field, buttons);
    document.body.appendChild(sheet);
}
