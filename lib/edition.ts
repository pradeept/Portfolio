export const editionKey = 'pradeept:edition:v1';
export const systemMidnight = '(prefers-color-scheme: dark)';

export function readEdition() {
  try {
    const preference = localStorage.getItem(editionKey);
    return preference === 'day' || preference === 'midnight' ? preference : null;
  } catch {
    return null;
  }
}

// Runs in the initial head, before the browser can paint the page.
export const initializeEdition = `
  (() => {
    let preference;
    try { preference = localStorage.getItem(${JSON.stringify(editionKey)}); } catch {}
    document.documentElement.dataset.edition =
      preference === 'day' || preference === 'midnight'
        ? preference
        : (matchMedia(${JSON.stringify(systemMidnight)}).matches ? 'midnight' : 'day');
  })();
`;
