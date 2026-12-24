// Zugangsgeschützter Download (ohne Code):
// 1. Klick auf "Herunterladen". Ist die E-Mail schon freigegeben -> Download startet.
// 2. Sonst Formular (Vorname, Nachname, E-Mail). Absenden ->
//    - legt eine Anfrage an (Function request-access) und
//    - schickt dem Inhaber eine Bestätigungs-Mail (Netlify-Formular mit Freigabe-Link).
// 3. Inhaber bestätigt -> E-Mail ist freigegeben. Person tippt erneut auf Herunterladen.
(function () {
  var API = '/.netlify/functions';
  var EMAIL_KEY = 'nv-email';

  function getEmail() { try { return localStorage.getItem(EMAIL_KEY) || ''; } catch (e) { return ''; } }
  function setEmail(v) { try { localStorage.setItem(EMAIL_KEY, v); } catch (e) {} }

  var modal = document.getElementById('dl-modal');
  if (!modal) return;
  var form = document.getElementById('dl-form');
  var submitBtn = document.getElementById('dl-submit');
  var errBox = document.getElementById('dl-error');
  var emailInput = document.getElementById('dl-email');
  var steps = modal.querySelectorAll('[data-dl-step]');
  var currentApp = '';

  function showStep(name) {
    steps.forEach(function (s) { s.hidden = s.getAttribute('data-dl-step') !== name; });
  }
  function openModal(app) {
    currentApp = app;
    showStep('form');
    if (errBox) errBox.hidden = true;
    var saved = getEmail();
    if (saved && emailInput) emailInput.value = saved;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    var first = modal.querySelector('#dl-vorname');
    if (first) setTimeout(function () { first.focus(); }, 30);
  }
  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }
  function startDownload(app, email) {
    window.location.href = API + '/download?app=' + encodeURIComponent(app) + '&email=' + encodeURIComponent(email);
  }

  // Klick auf einen Download-Button
  document.querySelectorAll('[data-download]').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      var app = btn.getAttribute('data-app') || '';
      var email = getEmail();
      if (email) {
        try {
          var r = await fetch(API + '/check-access?email=' + encodeURIComponent(email));
          var j = await r.json();
          if (j && j.approved) { startDownload(app, email); return; }
        } catch (e) { /* offline/kein Backend -> Formular zeigen */ }
      }
      openModal(app);
    });
  });

  // Modal schließen
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.querySelectorAll('[data-dl-close]').forEach(function (b) {
    b.addEventListener('click', closeModal);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  // Formular absenden
  if (form) form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (errBox) errBox.hidden = true;
    var vorname = (document.getElementById('dl-vorname').value || '').trim();
    var nachname = (document.getElementById('dl-nachname').value || '').trim();
    var email = (emailInput.value || '').trim().toLowerCase();
    if (!vorname || !nachname || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      if (errBox) { errBox.textContent = errBox.getAttribute('data-msg-invalid') || 'Bitte alle Felder korrekt ausfüllen.'; errBox.hidden = false; }
      return;
    }
    setEmail(email);
    if (submitBtn) submitBtn.disabled = true;
    try {
      var r = await fetch(API + '/request-access', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ vorname: vorname, nachname: nachname, email: email, app: currentApp }),
      });
      var j = await r.json();
      if (j && j.status === 'approved') { startDownload(currentApp, email); closeModal(); return; }
      if (j && j.status === 'pending') {
        // Der Inhaber wurde direkt benachrichtigt (Telegram). Anfrage ist gespeichert.
        showStep('pending');
        return;
      }
      throw new Error('unexpected');
    } catch (err) {
      if (errBox) { errBox.textContent = errBox.getAttribute('data-msg-error') || 'Etwas ist schiefgelaufen. Bitte später erneut versuchen.'; errBox.hidden = false; }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
})();
