(() => {
  'use strict';

  const measurementId = 'G-JMW6TQL3YB';
  const consentKey = 'cookieConsent';
  const disableFlag = 'ga-disable-' + measurementId;
  const denied = {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  };
  let allowed = false;
  let started = false;

  const banner = document.createElement('aside');
  banner.className = 'cookie-banner';
  banner.id = 'cookieBar';
  banner.hidden = true;
  banner.setAttribute('aria-labelledby', 'cookieTitle');
  banner.innerHTML = [
    '<strong id="cookieTitle">Ustawienia cookies</strong>',
    '<p>Za Twoją zgodą używam Google Analytics do pomiaru odwiedzin i skuteczności kontaktu.</p>',
    '<div class="actions">',
    '<button type="button" class="button button-outline" id="cookieNo">Odrzuć</button>',
    '<button type="button" class="button button-primary" id="cookieYes">Akceptuję</button>',
    '</div>'
  ].join('');
  document.body.append(banner);

  const footer = document.querySelector('.footer-bottom');
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'text-button';
  settings.id = 'cookieSettings';
  settings.textContent = 'Ustawienia cookies';
  (footer.querySelector('div') || footer).append(settings);

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function applyConsent(choice) {
    allowed = choice === 'yes' && location.protocol !== 'file:';
    window[disableFlag] = !allowed;
    banner.hidden = choice === 'yes' || choice === 'no';

    if (started) {
      gtag('consent', 'update', {...denied, analytics_storage: allowed ? 'granted' : 'denied'});
      return;
    }
    if (!allowed) return;

    started = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', denied);
    gtag('consent', 'update', {...denied, analytics_storage: 'granted'});
    gtag('js', new Date());
    gtag('config', measurementId);

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(script);
  }

  function choose(choice) {
    try {
      localStorage.setItem(consentKey, choice);
    } catch (_) {}
    applyConsent(choice);
  }

  function track(name, parameters = {}) {
    if (allowed) gtag('event', name, parameters);
  }

  let savedChoice;
  try {
    savedChoice = localStorage.getItem(consentKey);
  } catch (_) {}
  applyConsent(savedChoice);

  const reject = banner.querySelector('#cookieNo');
  reject.addEventListener('click', () => choose('no'));
  banner.querySelector('#cookieYes').addEventListener('click', () => choose('yes'));
  settings.addEventListener('click', () => {
    banner.hidden = false;
    reject.focus();
  });
  window.addEventListener('storage', event => {
    if (event.key === consentKey || event.key === null) applyConsent(event.newValue);
  });

  window.awydrukujseAnalytics = {track};
})();
