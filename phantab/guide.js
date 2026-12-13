const tasks = [
  ['Use Phantab to open https://example.com, tell me the page title and quote the first sentence. Close the page when done.',
    'The title should be “Example Domain”. If no tool appears, check your agent’s MCP settings and restart it.'],
  ['Use Phantab to read [article URL]. Give me three takeaways and a short quote supporting each one. Include the source link.',
    'Replace [article URL] with a public article. Open the source and check one quote.'],
  ['Use Phantab to compare [product URL 1] and [product URL 2]. Make a table of price, shipping and return windows with source links. Flag missing details. Do not add anything to a cart.',
    'Replace both links with product pages. Check the currency and whether shipping is included.'],
];
const request = document.querySelector('#request');
const copy = document.querySelector('#copy');
const choices = document.querySelectorAll('.choices button');
choices.forEach((button, i) => button.onclick = () => {
  choices.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  request.value = tasks[i][0];
  document.querySelector('#hint').textContent = tasks[i][1];
  copy.textContent = 'Copy request';
});
choices[0].click();
copy.onclick = async () => {
  const value = request.value;
  try {
    await navigator.clipboard.writeText(value);
    if (request.value === value) copy.textContent = 'Copied';
  } catch {
    request.select();
    copy.textContent = 'Press Ctrl+C or ⌘C';
  }
};

if (location.protocol === 'chrome-extension:') {
  const panel = document.querySelector('#connection');
  panel.hidden = false;
  const check = panel.querySelector('button');
  check.onclick = async () => {
    check.disabled = true;
    let connected = false;
    try { connected = await chrome.runtime.sendMessage('bridge-status') === true; }
    catch { /* The worker may have restarted. */ }
    panel.querySelector('span').textContent = connected
      ? 'Connected to the local Phantab service'
      : 'No connection yet. Install Phantab on this computer, then reload the extension in this profile.';
    check.disabled = false;
  };
  check.click();
}
