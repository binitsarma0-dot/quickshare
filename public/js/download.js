// ═══════════════════════════════════════════════
// QuickShare — Download Page Logic
// ═══════════════════════════════════════════════

(function () {
  'use strict';

  const loadingSection = document.getElementById('download-loading');
  const readySection = document.getElementById('download-ready');
  const errorSection = document.getElementById('download-error');
  const dlFilename = document.getElementById('dl-filename');
  const dlSize = document.getElementById('dl-size');
  const downloadBtn = document.getElementById('download-btn');
  const countdownEl = document.getElementById('countdown');

  function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  function triggerDownload(fileId) {
    const a = document.createElement('a');
    a.href = `/api/download/${fileId}`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function showError() {
    loadingSection.classList.add('hidden');
    readySection.classList.add('hidden');
    errorSection.classList.remove('hidden');
  }

  // Get file ID from URL
  const params = new URLSearchParams(window.location.search);
  const fileId = params.get('id');

  if (!fileId) {
    showError();
    return;
  }

  // Fetch file info
  fetch(`/api/file/${fileId}`)
    .then(res => {
      if (!res.ok) throw new Error('Not found');
      return res.json();
    })
    .then(file => {
      loadingSection.classList.add('hidden');
      readySection.classList.remove('hidden');

      dlFilename.textContent = file.filename;
      dlSize.textContent = formatFileSize(file.size);

      // Manual download button
      downloadBtn.addEventListener('click', () => triggerDownload(fileId));

      // Auto-download countdown
      let seconds = 3;
      const interval = setInterval(() => {
        seconds--;
        countdownEl.textContent = seconds;
        if (seconds <= 0) {
          clearInterval(interval);
          triggerDownload(fileId);
        }
      }, 1000);
    })
    .catch(() => {
      showError();
    });

})();
