// Your Rosace account on the website: the same account as in the Rosace app (Rosace's server keeps it).
// Create one (email, password, emailed 6-digit code), sign in, reset a forgotten password; signed in: your plan,
// the Macs signed in to the account (sign one out), change password, sign out.
(function () {
  var box = document.getElementById('acct');
  var api = box.dataset.api;
  var asked = new URLSearchParams(location.search).get('api');  // a local copy can try a test server
  if (asked && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) api = asked;
  var KEY = 'rosace-session';
  var token = function () { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  var keep = function (t) { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) { /* this visit only */ } };
  var flow = { step: 'create', email: '' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYEOFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

  function call(method, path, body) {
    var headers = { 'Content-Type': 'application/json' };
    if (token()) headers.Authorization = 'Bearer ' + token();
    return fetch(api + (path.indexOf('/v1/') === 0 ? path : '/v1/web/account' + path), { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        if (r.status === 204) return {};
        return r.json().catch(function () { return {}; }).then(function (got) {
          if (!r.ok) throw new Error((got.error && got.error.message) || "That didn't go through. Try again in a minute.");
          return got;
        });
      }, function () { throw new Error("Couldn't reach Rosace. Check your connection and try again."); });
  }

  function field(id, label, type, extra) {
    if (type === 'password') {
      return '<label class="field"><span>' + label + '</span><span class="pwbox"><input id="' + id + '" type="password" ' + (extra || '') + '>' +
        '<button type="button" class="pweye" data-eye="' + id + '" aria-label="Show password" title="Show password">' + EYE + '</button></span></label>';
    }
    return '<label class="field"><span>' + label + '</span><input id="' + id + '" type="' + type + '" ' + (extra || '') + '></label>';
  }
  var $ = function (sel) { return box.querySelector(sel); };
  var val = function (sel) { return ($(sel) && $(sel).value || '').trim(); };
  var say = function (text, kind) { var m = $('.formmsg'); if (m) { m.textContent = text || ''; m.className = 'formmsg' + (kind ? ' ' + kind : ''); } };

  function wire(go) {
    [].forEach.call(box.querySelectorAll('[data-step]'), function (b) {
      b.onclick = function (e) { e.preventDefault(); if ($('#email')) flow.email = val('#email'); flow.step = b.dataset.step; paint(); };
    });
    [].forEach.call(box.querySelectorAll('[data-eye]'), function (b) {
      b.onclick = function () {
        var input = document.getElementById(b.dataset.eye), show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        b.innerHTML = show ? EYEOFF : EYE;
        b.title = show ? 'Hide password' : 'Show password'; b.setAttribute('aria-label', b.title);
        input.focus();
      };
    });
    var form = $('form');
    if (form && go) form.onsubmit = function (e) {
      e.preventDefault();
      var buttons = box.querySelectorAll('button');
      [].forEach.call(buttons, function (b) { b.disabled = true; });
      say('');
      go().catch(function (err) { say(err.message, 'bad'); })
        .then(function () { [].forEach.call(box.querySelectorAll('button'), function (b) { b.disabled = false; }); });
    };
    var first = [].filter.call(box.querySelectorAll('input'), function (i) { return !i.value; })[0];
    if (first) first.focus();
  }

  function signedIn(got) {
    if (got.token) keep(got.token);
    flow = { step: 'signin', email: '' };
    show(got);
  }

  // A new account chooses the free trial or a plan before it can download Rosace.
  function show(a) {
    if (a.access === 'choose') paintChoose(a); else paintAccount(a);
  }

  function dateOf(iso) { return new Date(iso).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }); }

  function paintChoose(a, again) {
    document.body.classList.add('acctwide');
    var open = a.payments_open;
    var paid = function (plan, name, monthly, yearly, videos, blurb) {
      return '<div class="choice"><h3>' + name + '</h3><div class="choiceprice"><b>$' + monthly + '</b> / month</div>' +
        '<p class="for">' + blurb + '</p><ul><li><b>' + videos + ' videos</b> a month turned into clips</li>' +
        '<li>Posting to YouTube, TikTok and Instagram</li><li>Growth dashboard and comments inbox</li></ul>' +
        (open ? '<button type="button" class="btn ghost" data-plan="' + plan + '">Monthly, $' + monthly + '</button>' +
          '<button type="button" class="btn ghost" data-plan="' + plan + '" data-yearly="1">Yearly, $' + yearly + ' <small>2 months free</small></button>'
          : '<button type="button" class="btn ghost" disabled>Opens soon</button>') + '</div>';
    };
    box.innerHTML = '<h1>' + (again ? 'Your free trial has ended' : 'Choose how to start') + '</h1>' +
      '<p class="acctsub">' + (again ? 'Choose a plan to keep using Rosace.' : 'Signed in as <b>' + esc(a.email) +
        '</b>. Pick a plan, then download Rosace.') + '</p>' +
      '<div class="choices">' +
      (again ? '' : '<div class="choice trialchoice"><span class="tag">Start here</span><h3>Free trial</h3>' +
        '<div class="choiceprice"><b>Free</b> for ' + a.trial_days + ' days</div>' +
        '<p class="for">Everything in Creator for a full week. No card needed.</p>' +
        '<ul><li><b>Up to ' + a.trial_videos + ' videos</b> turned into clips</li><li>Posting to YouTube, TikTok and Instagram</li>' +
        '<li>Growth dashboard and comments inbox</li></ul>' +
        '<button type="button" class="btn primary" data-plan="trial">Start free trial</button></div>') +
      paid('creator', 'Creator', 29, 290, 20, 'For creators posting a few long videos a week.') +
      paid('pro', 'Pro', 49, 490, 50, 'For daily uploaders, streamers and several channels.') +
      '</div><p class="formmsg"></p>' +
      (open ? '<p class="acctalt">Payments are handled by Stripe, which adds any sales tax. Cancel anytime. <a href="terms.html#subscriptions">Subscription terms</a></p>'
        : '<p class="acctalt">Paid plans open soon. Start with the free trial today.</p>') +
      (again ? '<p class="acctalt"><a href="#" id="back">Back to your account</a></p>' : '');
    [].forEach.call(box.querySelectorAll('[data-plan]'), function (b) {
      b.onclick = function () {
        [].forEach.call(box.querySelectorAll('[data-plan]'), function (x) { x.disabled = true; });
        say('');
        call('POST', '/plan', { choice: b.dataset.plan, yearly: !!b.dataset.yearly }).then(function (r) {
          if (r.url) { location.href = r.url; return; }  // Stripe's checkout page
          paintAccount(r, true);
        }, function (err) {
          say(err.message, 'bad');
          [].forEach.call(box.querySelectorAll('[data-plan]'), function (x) { x.disabled = false; });
        });
      };
    });
    if ($('#back')) $('#back').onclick = function (e) { e.preventDefault(); load(); };
  }

  function getRosace() {
    var b = $('#dl');
    b.disabled = true;
    call('GET', '/v1/web/download').then(function (r) {
      location.href = r.url;
      b.disabled = false;
      say('Rosace is downloading. Open Rosace.zip in your Downloads folder.', 'good');
    }, function (err) { b.disabled = false; say(err.message, 'bad'); });
  }

  function paint() {
    var f = flow, email = esc(f.email);
    var forms = {
      create: ['Create your Rosace account', 'Your plan, connections and scheduled posts live in it, on every Mac you sign in to.',
        field('email', 'Email', 'email', 'autocomplete="email" required value="' + email + '"') +
        field('password', 'Password', 'password', 'autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"'),
        'Create account', 'Next you\'ll choose a free trial or a plan, then download Rosace.<br>Already have one? <a href="#" data-step="signin">Sign in</a>'],
      signin: ['Sign in to Rosace', 'Use the email and password from the Rosace app or this site.',
        field('email', 'Email', 'email', 'autocomplete="email" required value="' + email + '"') +
        field('password', 'Password', 'password', 'autocomplete="current-password" required'),
        'Sign in', '<a href="#" data-step="forgot">Forgot your password?</a> · New to Rosace? <a href="#" data-step="create">Create an account</a>'],
      confirm: ['Check your email', 'Rosace sent a 6-digit code to <b>' + email + '</b>. It works for 15 minutes.',
        field('code', 'Code', 'text', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6" required placeholder="123456"'),
        'Confirm', 'No email? Check your junk folder, <a href="#" id="resend">send a new code</a>, or <a href="#" data-step="create">use a different email</a>.'],
      forgot: ['Reset your password', 'Rosace emails you a code for setting a new password.',
        field('email', 'Email', 'email', 'autocomplete="email" required value="' + email + '"'),
        'Send code', '<a href="#" data-step="signin">Back to sign in</a>'],
      reset: ['Choose a new password', 'Enter the code Rosace sent to <b>' + email + '</b> and a new password. You\'ll be signed out everywhere else.',
        field('code', 'Code', 'text', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6" required placeholder="123456"') +
        field('password', 'New password', 'password', 'autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"'),
        'Save password', '<a href="#" data-step="forgot">Send a new code</a>'],
    }[f.step];
    box.innerHTML = '<h1>' + forms[0] + '</h1><p class="acctsub">' + forms[1] + '</p>' +
      '<form class="join" novalidate>' + forms[2] + '<button class="btn primary" type="submit">' + forms[3] + '</button>' +
      '<p class="formmsg"></p></form><p class="acctalt">' + forms[4] + '</p>';
    wire(function () {
      var em = val('#email') || f.email;
      flow.email = em;
      if (f.step === 'create' || f.step === 'signin') {
        return call('POST', f.step === 'create' ? '/register' : '/signin', { email: em, password: $('#password').value }).then(function (r) {
          if (r.status === 'confirm') { flow = { step: 'confirm', email: r.email }; paint(); say('Code sent. Check your email.', 'good'); }
          else signedIn(r);
        });
      }
      if (f.step === 'confirm') return call('POST', '/confirm', { email: f.email, code: val('#code') }).then(signedIn);
      if (f.step === 'forgot') return call('POST', '/password/forgot', { email: em }).then(function () {
        flow = { step: 'reset', email: em }; paint(); say('If that email has a Rosace account, a code is on its way.', 'good');
      });
      if (f.step === 'reset') return call('POST', '/password/reset', { email: f.email, code: val('#code'), password: $('#password').value }).then(signedIn);
    });
    if ($('#resend')) $('#resend').onclick = function (e) {
      e.preventDefault();
      call('POST', '/confirm/resend', { email: f.email }).then(function () { say('A new code is on its way.', 'good'); }, function (err) { say(err.message, 'bad'); });
    };
  }

  function paintAccount(a, justChose) {
    document.body.classList.remove('acctwide');
    var plan = a.access === 'paid' ? (a.plan.charAt(0).toUpperCase() + a.plan.slice(1)) + (a.interval === 'year' ? ', yearly' : ', monthly')
      : a.access === 'trial' ? 'Free trial, until ' + dateOf(a.trial_ends_at).replace(/^\w+, /, '')
      : a.access === 'trial_ended' ? 'Free trial ended' : 'Free while testing';
    var start = a.access === 'trial_ended'
      ? '<div class="dlcard"><b>Your free trial has ended.</b> Choose a plan to keep using Rosace.' +
        '<button type="button" class="btn primary" id="choose">Choose a plan</button></div>'
      : '<div class="dlcard">' + (justChose ? '<b>You\'re all set.</b> ' : '') +
        (a.access === 'trial' ? 'Your free trial runs until ' + esc(dateOf(a.trial_ends_at)) + ', with up to ' + a.trial_videos + ' videos. ' : '') +
        'Download Rosace, open it, and sign in with this email and password.' +
        '<button type="button" class="btn primary" id="dl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>Download for Mac</button>' +
        '<small>Unzip Rosace.zip, open Rosace.dmg and drag Rosace into Applications. Needs a Mac with Apple Silicon (M1 or newer) and macOS 14 or later.</small></div>';
    var devices = a.devices.length ? a.devices.map(function (d) {
      var seen = d.last_seen ? 'last used ' + new Date(d.last_seen).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '';
      return '<div class="acctrow"><span><b>' + esc(d.name || (d.kind === 'phone' ? 'iPhone' : 'Mac')) + '</b> <small>' +
        (d.kind === 'phone' ? 'iPhone' : 'Mac') + (d.app_version ? ' · Rosace ' + esc(d.app_version) : '') + (seen ? ' · ' + seen : '') + '</small></span>' +
        '<button type="button" class="btn ghost sm" data-out="' + esc(d.id) + '" data-name="' + esc(d.name || 'this Mac') + '">Sign out</button></div>';
    }).join('') : '<p class="acctsub">No Macs yet. Download Rosace and sign in with this email and password.</p>';
    box.innerHTML = '<h1>Your Rosace account</h1><p class="acctsub">Signed in as <b>' + esc(a.email) + '</b></p>' +
      '<div class="acctgrid"><div><span class="acctlabel">Plan</span><b>' + esc(plan) + '</b></div>' +
      '<div><span class="acctlabel">Member since</span><b>' + esc(new Date(a.created_at).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })) + '</b></div></div>' +
      start + '<h2>Signed in on</h2>' + devices +
      '<div id="pwarea"></div><p class="formmsg"></p>' +
      '<div class="acctactions"><button type="button" class="btn ghost sm" id="pw">Change password</button><button type="button" class="btn ghost sm" id="out">Sign out</button></div>';
    [].forEach.call(box.querySelectorAll('[data-out]'), function (b) {
      b.onclick = function () {
        if (!confirm('Sign ' + b.dataset.name + ' out of your Rosace account?')) return;
        call('DELETE', '/devices/' + encodeURIComponent(b.dataset.out)).then(load, function (err) { say(err.message, 'bad'); });
      };
    });
    if ($('#dl')) $('#dl').onclick = getRosace;
    if ($('#choose')) $('#choose').onclick = function () { paintChoose(a, true); };
    $('#out').onclick = function () { call('POST', '/signout').catch(function () {}).then(function () { keep(''); flow = { step: 'signin', email: '' }; paint(); }); };
    $('#pw').onclick = function () {
      var area = $('#pwarea');
      if (area.innerHTML) { area.innerHTML = ''; return; }
      area.innerHTML = '<form class="join pwform" novalidate>' + field('current', 'Current password', 'password', 'autocomplete="current-password" required') +
        field('password', 'New password', 'password', 'autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"') +
        '<label class="check"><input type="checkbox" id="others"> Sign out everywhere else</label>' +
        '<button class="btn primary" type="submit">Save password</button></form>';
      wire(function () {
        return call('POST', '/password', { current: $('#current').value, password: $('#password').value, sign_out_others: $('#others').checked })
          .then(function (r) { paintAccount(r); say('Password changed.', 'good'); });
      });
    };
  }

  function load() {
    if (!token()) return paint();
    return call('GET', '').then(function (a) {
      if (a.signed_in) show(a); else { keep(''); flow.step = 'signin'; paint(); }
    }, function (err) { box.innerHTML = '<p class="formmsg bad">' + esc(err.message) + '</p>'; });
  }
  if (location.hash === '#signin') flow.step = 'signin';
  var back = new URLSearchParams(location.search).get('checkout');  // back from Stripe's checkout page
  load();
  if (back) setTimeout(function () {
    say(back === 'done' ? 'Thanks for subscribing! Your plan shows here within a minute.' : 'Checkout closed, so nothing was charged.', back === 'done' ? 'good' : '');
  }, 800);
})();
