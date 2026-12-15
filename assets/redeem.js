// Activarea codurilor Pausa (getpausa.com/ro/cod/ și /redeem/).
// Vorbește direct cu Supabase: adresa și cheia publică de mai jos sunt aceleași ca în aplicație (sunt publice).
// Emailul și parola nu se păstrează: după activare, sesiunea se închide.
(function () {
  'use strict';
  var SUPABASE_URL = 'https://hvzsqhdeicjebyhlszsm.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_akMwF6WkApASvQErKZsd-Q_LCfRnFsh';
  var lang = document.documentElement.lang === 'ro' ? 'ro' : 'en';
  var T = {
    ro: {
      checking: 'Se verifică…',
      login: 'Email sau parolă greșită.',
      loginOther: 'Nu te-am putut conecta. Scrie-ne la support@getpausa.com.',
      network: 'Nu am putut contacta serverul. Verifică internetul și încearcă din nou.',
      empty: 'Scrie emailul, parola și codul.',
      ok: 'Gata! {salon} are Starter gratuit până la {date}. Nu mai trebuie să faci nimic: planul se vede în aplicație, la Profil.',
      invalid: 'Codul nu există sau nu mai e activ. Verifică literele și cifrele.',
      expired: 'Codul a expirat.',
      used_up: 'Codul a fost deja folosit de numărul maxim de saloane.',
      already_redeemed: 'Salonul tău a folosit deja acest cod.',
      not_salon: 'Contul acesta nu are un salon. Codurile se activează cu contul de salon.',
      has_higher_plan: 'Salonul tău are deja un plan mai mare decât Starter, așa că acest cod nu i se aplică.',
      too_many_attempts: 'Prea multe încercări greșite. Încearcă din nou peste o oră.',
      generic: 'Codul nu a putut fi activat. Încearcă din nou.'
    },
    en: {
      checking: 'Checking…',
      login: 'Wrong email or password.',
      loginOther: 'We could not sign you in. Write to us at support@getpausa.com.',
      network: 'We could not reach the server. Check your internet connection and try again.',
      empty: 'Enter your email, password and code.',
      ok: 'Done! {salon} has free Starter until {date}. Nothing else to do: you can see your plan in the app, under Profile.',
      invalid: 'This code does not exist or is no longer active. Check the letters and numbers.',
      expired: 'This code has expired.',
      used_up: 'This code has already been used by the maximum number of salons.',
      already_redeemed: 'Your salon has already used this code.',
      not_salon: 'This account has no salon. Codes are activated with a salon account.',
      has_higher_plan: 'Your salon already has a higher plan than Starter, so this code does not apply.',
      too_many_attempts: 'Too many wrong attempts. Please try again in an hour.',
      generic: 'The code could not be activated. Please try again.'
    }
  }[lang];

  var form = document.getElementById('redeem-form');
  if (!form) return;
  var status = document.getElementById('redeem-status');
  var button = form.querySelector('button[type="submit"]');
  var codeInput = form.elements.code;

  var params = new URLSearchParams(window.location.search);
  var preset = params.get('code') || params.get('cod');
  if (preset) codeInput.value = preset.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32);

  function show(text, kind) {
    status.textContent = text;
    status.className = 'form-status' + (kind ? ' ' + kind : '');
  }

  function post(path, body, token) {
    var headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    return fetch(SUPABASE_URL + path, { method: 'POST', headers: headers, body: JSON.stringify(body || {}) })
      .then(function (r) {
        return r.text().then(function (t) {
          var data = null;
          try { data = t ? JSON.parse(t) : null; } catch (e) { data = null; }
          return { status: r.status, data: data };
        });
      });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var email = form.elements.email.value.trim();
    var password = form.elements.password.value;
    var code = codeInput.value.trim();
    if (!email || !password || !code) { show(T.empty, 'err'); return; }

    button.disabled = true;
    show(T.checking, '');
    var token = null;

    post('/auth/v1/token?grant_type=password', { email: email, password: password })
      .then(function (login) {
        if (login.status !== 200 || !login.data || !login.data.access_token) {
          var reason = login.data && (login.data.error_code || login.data.error || '');
          throw { own: true, message: reason === 'invalid_credentials' || reason === 'invalid_grant' ? T.login : T.loginOther };
        }
        token = login.data.access_token;
        return post('/rest/v1/rpc/redeem_promo_code', { p_code: code }, token);
      })
      .then(function (res) {
        var d = res.data || {};
        if (res.status === 200 && d.ok) {
          var date = new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })
            .format(new Date(d.plan_until));
          show(T.ok.replace('{salon}', d.salon_name).replace('{date}', date), 'ok');
          codeInput.value = '';
        } else {
          show(T[d.error] || T.generic, 'err');
        }
      })
      .catch(function (err) {
        show(err && err.own ? err.message : T.network, 'err');
      })
      .then(function () {
        form.elements.password.value = '';
        button.disabled = false;
        if (token) post('/auth/v1/logout', {}, token).catch(function () {});
      });
  });
})();
