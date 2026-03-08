// ═══════════════════════════════════════════════
// QuickShare — Main Application Logic
// ═══════════════════════════════════════════════

(function () {
  'use strict';

  // ── DOM Elements ──────────────────────────────
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const browseLink = document.querySelector('.browse-link');
  const uploadSection = document.getElementById('upload-section');
  const resultSection = document.getElementById('result-section');
  const progressContainer = document.getElementById('progress-container');
  const progressBar = document.getElementById('progress-bar');
  const progressPercent = document.getElementById('progress-percent');
  const fileNameProgress = document.getElementById('file-name-progress');
  const progressStatus = document.getElementById('progress-status');
  const qrCodeImg = document.getElementById('qr-code');
  const resultFilename = document.getElementById('result-filename');
  const resultSize = document.getElementById('result-size');
  const downloadLink = document.getElementById('download-link');
  const copyBtn = document.getElementById('copy-btn');
  const uploadAnother = document.getElementById('upload-another');

  // ── Utilities ─────────────────────────────────
  function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // ── Drag & Drop ──────────────────────────────
  ['dragenter', 'dragover'].forEach(evt => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropZone.classList.remove('drag-over');
    });
  });

  dropZone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files.length > 0) uploadFile(files[0]);
  });

  // ── Click to Browse ──────────────────────────
  dropZone.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
      uploadFile(fileInput.files[0]);
    }
  });

  // ── Upload File ──────────────────────────────
  function uploadFile(file) {
    // Show progress
    progressContainer.classList.remove('hidden');
    fileNameProgress.textContent = file.name;
    progressBar.style.width = '0%';
    progressPercent.textContent = '0%';
    progressStatus.textContent = 'Uploading...';

    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        const percent = Math.round((e.loaded / e.total) * 100);
        progressBar.style.width = percent + '%';
        progressPercent.textContent = percent + '%';
        if (percent === 100) {
          progressStatus.textContent = 'Processing...';
        }
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const data = JSON.parse(xhr.responseText);
        showResult(data);
      } else {
        progressStatus.textContent = 'Upload failed. Please try again.';
        progressStatus.style.color = 'var(--error)';
        setTimeout(resetUpload, 3000);
      }
    });

    xhr.addEventListener('error', () => {
      progressStatus.textContent = 'Network error. Please try again.';
      progressStatus.style.color = 'var(--error)';
      setTimeout(resetUpload, 3000);
    });

    xhr.open('POST', '/api/upload');
    xhr.send(formData);
  }

  // ── Show Result ──────────────────────────────
  function showResult(data) {
    uploadSection.classList.add('hidden');
    resultSection.classList.remove('hidden');

    qrCodeImg.src = data.qrCodeDataUrl;
    resultFilename.textContent = data.filename;
    resultSize.textContent = formatFileSize(data.size);
    downloadLink.value = data.downloadUrl;
  }

  // ── Copy Link ────────────────────────────────
  copyBtn.addEventListener('click', () => {
    downloadLink.select();
    navigator.clipboard.writeText(downloadLink.value).then(() => {
      copyBtn.classList.add('copied');
      copyBtn.title = 'Copied!';
      setTimeout(() => {
        copyBtn.classList.remove('copied');
        copyBtn.title = 'Copy link';
      }, 2000);
    });
  });

  // ── Upload Another ───────────────────────────
  uploadAnother.addEventListener('click', resetUpload);

  function resetUpload() {
    resultSection.classList.add('hidden');
    uploadSection.classList.remove('hidden');
    progressContainer.classList.add('hidden');
    progressBar.style.width = '0%';
    progressPercent.textContent = '0%';
    progressStatus.textContent = 'Uploading...';
    progressStatus.style.color = '';
    fileInput.value = '';
  }

})();
