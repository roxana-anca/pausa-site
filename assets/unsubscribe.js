// Dezabonarea de la emailurile și SMS-urile saloanelor (getpausa.com/unsubscribe/ și /ro/dezabonare/).
// Linkul din fiecare email are un cod unic (?t=…); SMS-ul are un link scurt getpausa.com/u/<cod>,
// pe care 404.html îl trimite aici ca ?c=<cod>. Nu cere cont: codul e suficient.
// Nu se dezabonează la simpla deschidere a paginii (unele programe antivirus deschid linkurile singure).
(function () {
  'use strict';
  var SUPABASE_URL = 'https://hvzsqhdeicjebyhlszsm.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_akMwF6WkApASvQErKZsd-Q_LCfRnFsh';
  var lang = document.documentElement.lang === 'ro' ? 'ro' : 'en';
  var T = {
    ro: {
      loading: 'Se încarcă…',
      missing: 'Linkul nu e complet. Deschide din nou linkul „Dezabonează-te” din email.',
      invalid: 'Linkul nu mai e valabil. Dacă primești în continuare mesaje nedorite, scrie-ne la support@getpausa.com.',
      question: 'Nu mai vrei emailuri de la {salon}?',
      already: 'Ești deja dezabonat de la {salon}.',
      one: 'Dezabonează-mă de la {salon}',
      all: 'Dezabonează-mă de la toate saloanele',
      working: 'Se salvează…',
      doneOne: 'Gata. Nu mai primești emailuri cu oferte de la {salon}.',
      doneAll: 'Gata. Nu mai primești emailuri cu oferte de la niciun salon din Pausa.',
      network: 'Nu am putut contacta serverul. Verifică internetul și încearcă din nou.',
      smsMissing: 'Linkul nu e complet. Deschide din nou linkul de dezabonare din SMS.',
      smsQuestion: 'Nu mai vrei SMS-uri de la {salon}?',
      smsDoneOne: 'Gata. Nu mai primești SMS-uri cu oferte de la {salon}.',
      smsDoneAll: 'Gata. Nu mai primești SMS-uri cu oferte de la niciun salon din Pausa.'
    },
    en: {
      loading: 'Loading…',
      missing: 'This link is incomplete. Open the “Unsubscribe” link from the email again.',
      invalid: 'This link is no longer valid. If you keep getting unwanted messages, write to us at support@getpausa.com.',
      question: 'Don’t want emails from {salon} anymore?',
      already: 'You’re already unsubscribed from {salon}.',
      one: 'Unsubscribe me from {salon}',
      all: 'Unsubscribe me from all salons',
      working: 'Saving…',
      doneOne: 'Done. You won’t get offers by email from {salon} anymore.',
      doneAll: 'Done. You won’t get offers by email from any salon on Pausa anymore.',
      network: 'We could not reach the server. Check your internet connection and try again.',
      smsMissing: 'This link is incomplete. Open the opt-out link from the text message again.',
      smsQuestion: 'Don’t want text messages from {salon} anymore?',
      smsDoneOne: 'Done. You won’t get offers by text from {salon} anymore.',
      smsDoneAll: 'Done. You won’t get offers by text from any salon on Pausa anymore.'
    }
  }[lang];

  var box = document.getElementById('unsub');
  if (!box) return;
  var title = document.getElementById('unsub-title');
  var status = document.getElementById('unsub-status');
  var btnOne = document.getElementById('unsub-one');
  var btnAll = document.getElementById('unsub-all');
  var params = new URLSearchParams(window.location.search);
  var token = params.get('t') || '';
  var shortCode = params.get('c') || '';
  var isSms = false;

  function show(text, kind) {
    status.textContent = text;
    status.className = 'form-status' + (kind ? ' ' + kind : '');
  }
  function rpc(fn, body) {
    return fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json().then(function (d) { return { status: r.status, data: d }; }); });
  }

  var salon = '';

  function load() {
    rpc('marketing_unsubscribe_info', { p_token: token })
    .then(function (res) {
      var d = res.data || {};
      if (res.status !== 200 || !d.ok) { show(T.invalid, 'err'); return; }
      salon = d.salon_name;
      isSms = d.channel === 'sms';
      title.textContent = (d.unsubscribed ? T.already : (isSms ? T.smsQuestion : T.question)).replace('{salon}', salon);
      btnOne.textContent = T.one.replace('{salon}', salon);
      btnAll.textContent = T.all;
      btnOne.hidden = !!d.unsubscribed;
      btnAll.hidden = false;
      show('', '');
    })
    .catch(function () { show(T.network, 'err'); });
  }

  if (/^[0-9a-f-]{36}$/i.test(token)) {
    show(T.loading, '');
    load();
  } else if (/^[a-z0-9]{8}$/i.test(shortCode)) {
    // Linkul scurt din SMS: aflăm codul complet de dezabonare
    show(T.loading, '');
    rpc('sms_code_token', { p_code: shortCode })
      .then(function (res) {
        if (res.status !== 200 || typeof res.data !== 'string') { show(T.invalid, 'err'); return; }
        token = res.data;
        load();
      })
      .catch(function () { show(T.network, 'err'); });
  } else {
    show(shortCode ? T.smsMissing : T.missing, 'err');
    return;
  }

  function unsubscribe(all) {
    btnOne.disabled = true;
    btnAll.disabled = true;
    show(T.working, '');
    rpc('marketing_unsubscribe', { p_token: token, p_all: all })
      .then(function (res) {
        var d = res.data || {};
        if (res.status === 200 && d.ok) {
          var done = isSms ? (all ? T.smsDoneAll : T.smsDoneOne) : (all ? T.doneAll : T.doneOne);
          show(done.replace('{salon}', salon), 'ok');
          btnOne.hidden = true;
          btnAll.hidden = all;
        } else {
          show(T.invalid, 'err');
        }
      })
      .catch(function () { show(T.network, 'err'); })
      .then(function () { btnOne.disabled = false; btnAll.disabled = false; });
  }
  btnOne.addEventListener('click', function () { unsubscribe(false); });
  btnAll.addEventListener('click', function () { unsubscribe(true); });
})();
