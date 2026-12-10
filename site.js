// Phones and tablets: Rosace only runs on a Mac, so the download becomes "Send to my Mac".
(function () {
  var ua = navigator.userAgent;
  // iPads say "Macintosh" but have a touch screen; Macs don't.
  var handheld = /iPhone|iPad|iPod|Android|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (handheld) document.documentElement.classList.add('handheld');

  var send = document.getElementById('sendtomac');
  if (send) send.addEventListener('click', function () {
    var link = 'https://getrosace.com/#download';
    if (navigator.share) {
      navigator.share({ title: 'Rosace for Mac', text: 'Download Rosace on my Mac', url: link }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(link).then(function () { send.lastChild.textContent = 'Link copied'; });
    } else {
      location.href = 'mailto:?subject=' + encodeURIComponent('Rosace for Mac') + '&body=' + encodeURIComponent(link);
    }
  });

  // Early-access form.
  var form = document.getElementById('joinform');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = form.querySelector('.formmsg'), button = form.querySelector('button');
    var email = form.email.value.trim();
    msg.className = 'formmsg';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      msg.textContent = 'Add your email so we can reach you.';
      msg.classList.add('bad');
      form.email.focus();
      return;
    }
    if (form.website.value) return; // filled in by a bot
    var data = {
      email: email,
      channel: form.channel.value.trim(),
      platforms: [].slice.call(form.querySelectorAll('input[name=platforms]:checked')).map(function (b) { return b.value; }).join(', '),
      device: handheld ? 'phone or tablet' : 'computer'
    };
    button.disabled = true;
    msg.textContent = 'Sending…';
    fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); })
      .then(function () {
        form.classList.add('sent');
        msg.textContent = "You're on the list. We'll email you when your spot opens.";
        msg.classList.add('good');
      })
      .catch(function () {
        button.disabled = false;
        msg.textContent = "That didn't go through. Check your connection and try again.";
        msg.classList.add('bad');
      });
  });

  // Phones: a "Get early access" bar once the top buttons scroll away, hidden again at the form.
  var sticky = document.querySelector('.stickycta'), ctas = document.querySelector('.hero .ctas'), join = document.getElementById('join');
  if (sticky && ctas && join && 'IntersectionObserver' in window) {
    var seen = { ctas: true, join: false };
    var update = function () { sticky.classList.toggle('show', !seen.ctas && !seen.join); };
    new IntersectionObserver(function (es) { es.forEach(function (x) { seen[x.target === ctas ? 'ctas' : 'join'] = x.isIntersecting; }); update(); })
      .observe(ctas);
    new IntersectionObserver(function (es) { es.forEach(function (x) { seen.join = x.isIntersecting; }); update(); }).observe(join);
  }
})();

// Pricing: Monthly / Yearly switch.
(() => {
  const plans = document.querySelector('.plans[data-term]');
  const buttons = document.querySelectorAll('.term [data-term]');
  buttons.forEach(b => b.addEventListener('click', () => {
    plans.dataset.term = b.dataset.term;
    buttons.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  }));
})();
