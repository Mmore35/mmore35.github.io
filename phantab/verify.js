for (const input of document.querySelectorAll('input[type=file]')) {
  input.onchange = async () => {
    const file = input.files[0];
    const out = input.parentElement.nextElementSibling;
    if (!file) { out.textContent = ''; return; }
    out.textContent = 'Checking locally…';
    try {
      if (file.size !== Number(input.dataset.bytes)) throw new RangeError();
      const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      const hex = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('');
      if (input.files[0] !== file) return;
      out.textContent = hex === input.dataset.hash
        ? 'Matches the release file. Continue below.'
        : 'File does not match. Do not run it. Download a fresh copy.';
    } catch (error) {
      if (input.files[0] !== file) return;
      out.textContent = error instanceof RangeError ? 'Wrong file size. Do not run it. Choose the original download.'
        : 'Check unavailable. Compare the SHA-256 below before opening the file.';
    }
  };
}
