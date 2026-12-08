(() => {
  'use strict';

  const XMAS = [
    ['#S1 - Renifer', 28], ['#S2 - Renifer ryflowany', 25], ['#S3 - Aniołek', 25],
    ['#S4 - Choinka bubble ryflowana', 35], ['#S5 - Choinka bubble', 25],
    ['#S6 - Choinka żeberkowa', 26], ['#S7 - Dziadek do orzechów', 20],
    ['#S8 - Dziadek do orzechów ryflowany', 25], ['#S9 - Podstawka', 30],
    ['#S10 - Śnieżynki (zestaw 8 szt.)', 25]
  ];
  const MODELS = [
    ['#JES-00 - Wazon', 36], ['#JES-01 - Dynia nr 1', 30], ['#JES-02 - Dynia nr 2', 30],
    ['#JES-03 - Dynia nr 3', 25], ['#JES-04 - Dynia nr 4', 22], ['#JES-05 - Dynia nr 5', 15],
    ['#JES-06 - Dynia nr 6', 22], ['#001 - Kurczak na jajko', 15], ['#003 - Tulipan', 25],
    ['#004 - Królik 20cm', 25], ['#005 - Ludzik z klocków 40cm', 160], ['#006 - Litera PI 26cm', 45],
    ['#007 - Uchwyt na ręcznik', 5], ['#008 - Pojemnik na leki', 18], ['#009 - Klips do kawy', 22],
    ['#010 - Identyfikator dla psa', 15], ['#011 - Maszynka do cukierków', 36],
    ['#012 - Dekoracja Dzień Mamy', 25], ['#013 - Plakietka narodzin', 50]
  ];
  const COLORS = [
    ['Biały', '#ffffff'], ['Czarny', '#1e293b'], ['Czerwony', '#ef4444'],
    ['Niebieski', '#3b82f6'], ['Zielony', '#22c55e'], ['Żółty', '#eab308'],
    ['Różowy', '#ec4899'], ['Inny (opis w uwagach)', 'conic-gradient(#f43f5e,#8b5cf6,#06b6d4,#f43f5e)']
  ];
  const MIN_ORDER = 20;
  const storageKey = 'awydrukujse.cart.v1';
  const models = new Map([...XMAS, ...MODELS].map(([label, price]) => {
    const [code, name] = label.split(' - ');
    return [code, {code, name, label, price}];
  }));
  const ornaments = XMAS.map(([label]) => label.split(' - ')[0]).filter(code => code !== '#S9');
  const bundleBase = ['Tacka', 'Świecznik'];
  const colorNames = COLORS.map(([name]) => name);
  const defaultColor = COLORS[0][0];
  const amount = new Intl.NumberFormat('pl');

  function modelSubtotal(code, quantity) {
    const price = models.get(code).price;
    return price * (code === '#003' ? quantity - Math.floor(quantity / 5) : quantity);
  }

  function normalizeLine(line) {
    if (!line || !Number.isSafeInteger(line.quantity) || line.quantity < 1) return null;
    const {kind, quantity, code, color, codes} = line;
    if (kind === 'model') {
      return models.has(code) && colorNames.includes(color) ? {kind, code, quantity, color} : null;
    }
    if (kind !== 'bundle' || !Array.isArray(codes) || (codes.length !== 2 && codes.length !== 3) ||
      !codes.every(model => ornaments.includes(model))) return null;

    const partCount = bundleBase.length + codes.length;
    // Starsze zestawy miały jeden kolor wspólny dla wszystkich elementów.
    const colors = line.colors ?? Array(partCount).fill(color);
    if (!Array.isArray(colors) || colors.length !== partCount || !colors.every(name => colorNames.includes(name))) return null;
    return {kind, codes, quantity, colors};
  }

  let lines = [];
  let memoryOnly = false;

  function getLines() {
    if (memoryOnly) return lines;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      lines = Array.isArray(saved) ? saved.map(normalizeLine).filter(Boolean) : [];
    } catch (_) {
      // Jeśli przeglądarka blokuje pamięć lokalną, dane nadal działają na bieżącej stronie.
    }
    return lines;
  }

  function cartCount(items) {
    return items.reduce((sum, line) => sum + line.quantity, 0);
  }

  function lineTitle(line) {
    return line.kind === 'model' ? models.get(line.code).name : 'Zestaw świąteczny z ' + line.codes.length + ' ozdobami';
  }

  function bundlePartNames(line, withCodes = false) {
    const chosen = line.codes.map(code => {
      const model = models.get(code);
      return withCodes ? model.label : model.name;
    });
    return [...bundleBase, ...chosen];
  }

  function bundleContents(line, withCodes = false) {
    return bundlePartNames(line, withCodes).map((part, index) => part + ' (' + line.colors[index] + ')').join(' + ');
  }

  function describeLine(line) {
    const product = line.kind === 'model'
      ? models.get(line.code).label + ' · kolor: ' + line.color
      : lineTitle(line) + ' (rabat zestawowy) — ' + bundleContents(line, true);
    return line.quantity + ' × ' + product;
  }

  function summary(items) {
    const counts = new Map();
    for (const line of items) {
      if (line.kind === 'model') counts.set(line.code, (counts.get(line.code) || 0) + line.quantity);
    }
    const subtotal = Array.from(counts, ([code, quantity]) => modelSubtotal(code, quantity)).reduce((sum, price) => sum + price, 0);
    const bundles = items.some(line => line.kind === 'bundle');
    if (bundles) {
      return {
        title: subtotal ? 'Modele poza zestawami: ' + amount.format(subtotal) + ' zł' : 'Cena zestawu w wycenie',
        note: 'Cenę zestawu z rabatem podam w odpowiedzi na zapytanie.'
      };
    }
    const total = Math.max(MIN_ORDER, subtotal);
    return {
      title: 'Orientacyjnie ' + amount.format(total) + ' zł',
      note: subtotal < MIN_ORDER
        ? 'Suma za modele: ' + amount.format(subtotal) + ' zł. Minimum zamówienia to ' + MIN_ORDER + ' zł.'
        : 'Szacunek za modele. Cenę i koszt ewentualnej wysyłki potwierdzę w wycenie.'
    };
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  const dialog = element('dialog', 'dialog cart-dialog');
  dialog.id = 'cartDialog';
  dialog.setAttribute('aria-labelledby', 'cartTitle');
  dialog.innerHTML = [
    '<div class="dialog-content">',
    '  <div class="cart-heading"><h2 id="cartTitle">Koszyk do wyceny</h2><button class="button button-outline" type="button" data-close-cart>Zamknij</button></div>',
    '  <p class="cart-empty">Koszyk jest pusty. Wybierz modele w katalogu albo złóż zestaw świąteczny.</p>',
    '  <div class="cart-items"></div>',
    '  <div class="cart-total" aria-live="polite" hidden><strong></strong><p></p></div>',
    '  <div class="cart-actions"><button class="button button-outline" type="button" data-close-cart>Wybieraj dalej</button>',
    '    <a class="button button-primary" data-quote-cart hidden>Przejdź do wyceny</a>',
    '  </div>',
    '</div>'
  ].join('\n');
  const list = dialog.querySelector('.cart-items');
  const empty = dialog.querySelector('.cart-empty');
  const total = dialog.querySelector('.cart-total');
  const checkout = dialog.querySelector('[data-quote-cart]');
  const scriptUrl = document.currentScript.src;
  const homeUrl = new URL(location.protocol === 'file:' ? 'index.html' : './', scriptUrl);
  const checkoutUrl = new URL('?koszyk=1#zamowienie', homeUrl);
  const pageRoots = [document, ...Array.from(document.querySelectorAll('template'), template => template.content)];
  if (location.protocol === 'file:') {
    for (const root of pageRoots) {
      root.querySelectorAll('a[href="/"], a[href^="/#"], a[href^="/?"]').forEach(link => {
        link.href = homeUrl.href + link.getAttribute('href').slice(1);
      });
    }
  }
  checkout.href = checkoutUrl.href;
  const notice = element('div', 'cart-notice');
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  document.body.append(dialog, notice);

  const triggers = document.querySelectorAll('[data-open-cart]');
  triggers.forEach(button => {
    button.hidden = false;
    button.setAttribute('aria-controls', dialog.id);
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', openCart);
  });

  let noticeTimer;

  function announce(text) {
    notice.textContent = text;
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.hidden = true; }, 2500);
  }

  function updateCart(items, rebuild = true) {
    lines = items.map(normalizeLine).filter(Boolean);
    try {
      localStorage.setItem(storageKey, JSON.stringify(lines));
    } catch (_) {
      memoryOnly = true;
    }
    refresh(rebuild);
  }

  function addLine(line) {
    const items = getLines();
    const match = items.findIndex(current => current.kind === line.kind &&
      (line.kind === 'model'
        ? current.code === line.code && current.color === line.color
        : current.codes.join() === line.codes.join() && current.colors.join() === line.colors.join()));
    if (match < 0) {
      updateCart([...items, line]);
    } else {
      const quantity = items[match].quantity + line.quantity;
      if (!Number.isSafeInteger(quantity)) return;
      updateCart(items.map((current, index) => index === match ? {...current, quantity} : current));
    }
    announce('Dodano do koszyka: ' + lineTitle(line));
  }

  function populateColors(select, selected = defaultColor) {
    for (const color of colorNames) select.add(new Option(color, color, color === defaultColor, color === selected));
  }

  function populateOrnaments(select, selected = '') {
    for (const code of ornaments) {
      const isSelected = code === selected;
      select.add(new Option(models.get(code).name, code, isSelected, isSelected));
    }
  }

  function renderBundleEditor(line, row) {
    const details = element('details', 'cart-bundle-editor');
    const heading = element('summary', '', 'Zmień skład zestawu');
    const form = element('form', 'cart-bundle-edit');
    const sizeLabel = element('label', 'bundle-field', 'Liczba ozdób');
    const size = element('select', 'field');
    for (const count of [2, 3]) {
      const selected = count === line.codes.length;
      size.add(new Option(count + ' ozdoby', String(count), selected, selected));
    }
    sizeLabel.append(size);

    const fields = element('div', 'cart-part-grid');
    const choices = Array.from({length: 3}, (_, index) => {
      const label = element('label', 'bundle-field', 'Ozdoba ' + (index + 1));
      const select = element('select', 'field');
      select.required = true;
      select.add(new Option('Wybierz model', ''));
      populateOrnaments(select, line.codes[index]);
      label.append(select);
      fields.append(label);
      return select;
    });

    const third = choices[2];
    function updateThirdChoice() {
      third.disabled = size.value !== '3';
      third.parentElement.hidden = third.disabled;
    }
    size.addEventListener('change', updateThirdChoice);
    updateThirdChoice();

    const actions = element('div', 'cart-bundle-edit-actions');
    const save = element('button', 'button button-primary', 'Zapisz skład');
    save.type = 'submit';
    const cancel = element('button', 'button button-outline', 'Anuluj');
    cancel.type = 'button';
    cancel.addEventListener('click', () => {
      form.reset();
      updateThirdChoice();
      details.open = false;
      heading.focus();
    });
    actions.append(save, cancel);
    form.append(sizeLabel, fields, actions);
    details.append(heading, form);

    form.addEventListener('submit', event => {
      event.preventDefault();
      const index = Number(row.dataset.index);
      const items = getLines();
      const current = items[index];
      if (!current || JSON.stringify(current) !== row.dataset.lineState) {
        refresh();
        return;
      }

      const codes = choices.filter(select => !select.disabled).map(select => select.value);
      const colors = Array.from({length: bundleBase.length + codes.length}, (_, part) => current.colors[part] ?? defaultColor);
      const updated = normalizeLine({...current, codes, colors});
      if (!updated) return;

      items[index] = updated;
      updateCart(items, false);
      const replacement = renderLine(updated, index);
      row.replaceWith(replacement);
      replacement.querySelector('.cart-bundle-editor > summary').focus();
    });
    return details;
  }

  function renderBundleColors(line) {
    const details = element('details', 'cart-bundle-colors');
    const fields = element('div', 'cart-part-grid');
    bundlePartNames(line).forEach((name, index) => {
      const label = element('label', 'bundle-field', name);
      const select = element('select', 'field');
      select.dataset.bundlePart = index;
      select.setAttribute('aria-label', 'Kolor elementu ' + (index + 1) + ' – ' + name);
      populateColors(select, line.colors[index]);
      label.append(select);
      fields.append(label);
    });
    details.append(element('summary', '', 'Zmień kolory elementów'), fields);
    return details;
  }

  function renderLine(line, index) {
    const row = element('div', 'cart-line');
    row.dataset.index = index;
    if (line.kind === 'bundle') row.dataset.lineState = JSON.stringify(line);
    const title = lineTitle(line);
    row.append(element('h3', '', title));
    const info = line.kind === 'bundle'
      ? bundleContents(line)
      : amount.format(models.get(line.code).price) + (line.code === '#S10' ? ' zł za zestaw' : ' zł za sztukę');
    row.append(element('p', 'cart-line-info', info));
    const controls = element('div', line.kind === 'bundle' ? 'cart-line-controls cart-bundle-controls' : 'cart-line-controls');
    const quantityLabel = element('label', '', line.kind === 'bundle' ? 'Liczba zestawów' : 'Liczba sztuk');
    const input = element('input', 'field');
    input.type = 'number';
    input.min = '1';
    input.max = String(Number.MAX_SAFE_INTEGER);
    input.step = '1';
    input.required = true;
    input.inputMode = 'numeric';
    input.value = line.quantity;
    input.dataset.quantity = '';
    input.setAttribute('aria-label', quantityLabel.textContent + ' – ' + title);
    quantityLabel.append(input);
    controls.append(quantityLabel);
    if (line.kind === 'model') {
      const colorLabel = element('label', '', 'Kolor');
      const select = element('select', 'field');
      select.dataset.color = '';
      select.setAttribute('aria-label', 'Kolor – ' + title);
      populateColors(select, line.color);
      colorLabel.append(select);
      controls.append(colorLabel);
    }
    const remove = element('button', 'text-button', 'Usuń');
    remove.type = 'button';
    remove.dataset.remove = '';
    remove.setAttribute('aria-label', 'Usuń – ' + title);
    controls.append(remove);
    row.append(controls);
    if (line.kind === 'bundle') row.append(renderBundleEditor(line, row), renderBundleColors(line));
    return row;
  }

  function renderTotals(items) {
    empty.hidden = items.length > 0;
    total.hidden = checkout.hidden = !items.length;
    if (!items.length) return;
    const estimate = summary(items);
    total.firstElementChild.textContent = estimate.title;
    total.lastElementChild.textContent = estimate.note;
  }

  function refresh(rebuild = true) {
    const items = getLines();
    const quantity = cartCount(items);
    triggers.forEach(button => {
      const badge = button.querySelector('[data-cart-count]');
      if (badge) badge.textContent = quantity;
    });
    if (dialog.open) {
      if (rebuild) list.replaceChildren(...items.map(renderLine));
      renderTotals(items);
    }
    document.dispatchEvent(new Event('cartchange'));
  }

  function openCart() {
    const items = getLines();
    list.replaceChildren(...items.map(renderLine));
    renderTotals(items);
    dialog.showModal();
    notice.hidden = true;
  }

  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('[data-close-cart]')) {
      dialog.close();
      return;
    }
    if (!event.target.closest('[data-remove]')) return;
    const row = event.target.closest('.cart-line');
    const index = Number(row.dataset.index);
    updateCart(getLines().filter((_, position) => position !== index));
    const nextRow = list.children[Math.min(index, list.children.length - 1)];
    (nextRow?.querySelector('[data-remove]') || dialog.querySelector('[data-close-cart]')).focus();
  });
  list.addEventListener('change', event => {
    const field = event.target;
    if (!field.matches('[data-quantity], [data-color], [data-bundle-part]')) return;
    const row = field.closest('.cart-line');
    const index = Number(row.dataset.index);
    const items = getLines();
    const oldLine = items[index];
    if (!oldLine) return;
    if (row.dataset.lineState && JSON.stringify(oldLine) !== row.dataset.lineState) {
      refresh();
      return;
    }
    const line = {...oldLine};
    if (field.hasAttribute('data-quantity')) {
      if (!field.checkValidity()) {
        field.value = oldLine.quantity;
        return;
      }
      line.quantity = field.valueAsNumber;
    } else if (field.hasAttribute('data-bundle-part')) {
      line.colors = [...line.colors];
      line.colors[Number(field.dataset.bundlePart)] = field.value;
      row.querySelector('.cart-line-info').textContent = bundleContents(line);
    } else {
      line.color = field.value;
    }
    items[index] = line;
    if (line.kind === 'bundle') row.dataset.lineState = JSON.stringify(line);
    updateCart(items, false);
  });

  checkout.addEventListener('click', event => {
    if (!document.getElementById('orderForm')) return;
    event.preventDefault();
    dialog.close();
    document.dispatchEvent(new Event('cartquote'));
  });

  function addModel(code) {
    addLine({kind: 'model', code, quantity: 1, color: defaultColor});
  }

  for (const root of pageRoots) {
    root.querySelectorAll('[data-add-model]').forEach(button => {
      if (models.has(button.dataset.addModel)) button.hidden = false;
    });
  }
  document.addEventListener('click', event => {
    const code = event.target.closest('[data-add-model]')?.dataset.addModel;
    if (models.has(code)) addModel(code);
  });

  function normalizeModelSearch(text) {
    return text.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/^#/, '');
  }

  const search = document.getElementById('catalogSearch');
  if (search) {
    const input = document.getElementById('modelSearch');
    const status = document.getElementById('modelSearchStatus');
    const results = document.getElementById('modelSearchResults');
    const categoryByCode = {
      '#001': 'wielkanoc', '#003': 'wielkanoc', '#004': 'wielkanoc',
      '#007': 'organizacja', '#008': 'organizacja', '#009': 'organizacja'
    };

    function modelLink(code) {
      const anchor = '#model-' + code.slice(1).toLowerCase();
      if (code.startsWith('#S')) return new URL('kategorie/boze_narodzenie.html' + anchor, scriptUrl).href;
      if (code.startsWith('#JES-')) return new URL('kategorie/jesien.html' + anchor, scriptUrl).href;
      const category = categoryByCode[code];
      const page = category ? 'kategorie/' + category + '.html' : 'realizacje.html';
      return new URL(page + anchor, scriptUrl).href;
    }

    function showSearchResults() {
      const query = normalizeModelSearch(input.value);
      const exact = models.get('#' + query.toUpperCase());
      const words = query.split(/\s+/);
      const matches = !query ? [] : exact ? [exact] : [...models.values()].filter(model => {
        const label = normalizeModelSearch(model.label);
        return words.every(word => label.includes(word));
      });

      status.textContent = query && !matches.length ? 'Nie znaleziono pasujących modeli.' : '';
      results.hidden = !matches.length;
      results.replaceChildren(...matches.map(model => {
        const item = element('li', 'catalog-search-item');
        const details = element('div', 'catalog-search-model');
        const unit = model.code === '#S10' ? ' zestaw' : ' szt.';
        details.append(element('strong', '', model.name));
        details.append(element('span', 'field-help', model.code + ' · ' + amount.format(model.price) + ' zł /' + unit));
        const actions = element('div', 'catalog-search-actions');
        const link = element('a', 'text-button', 'Zobacz model');
        link.href = modelLink(model.code);
        link.setAttribute('aria-label', 'Zobacz model – ' + model.name);
        const button = element('button', 'button button-outline', 'Dodaj do koszyka');
        button.type = 'button';
        button.setAttribute('aria-label', 'Dodaj do koszyka – ' + model.name);
        button.addEventListener('click', () => addModel(model.code));
        actions.append(link, button);
        item.append(details, actions);
        return item;
      }));
    }

    input.addEventListener('input', showSearchResults);
    search.hidden = false;
    showSearchResults();
  }

  const bundle = document.querySelector('#bundleForm');
  if (bundle) {
    const bundleSize = bundle.elements.decorations;
    const selects = Array.from(bundle.querySelectorAll('[data-bundle-choice]'));
    const colorSelects = Array.from(bundle.querySelectorAll('[data-bundle-color]'));
    selects.forEach(select => populateOrnaments(select));
    colorSelects.forEach(select => populateColors(select));
    const third = selects[2];
    const thirdColor = colorSelects[colorSelects.length - 1];
    function updateBundle() {
      third.disabled = thirdColor.disabled = bundleSize.value !== '3';
      third.closest('.bundle-choice').hidden = third.disabled;
    }
    bundleSize.addEventListener('change', updateBundle);
    updateBundle();
    bundle.hidden = false;
    bundle.addEventListener('submit', event => {
      event.preventDefault();
      const codes = selects.filter(select => !select.disabled).map(select => select.value);
      const colors = colorSelects.filter(select => !select.disabled).map(select => select.value);
      addLine({kind: 'bundle', codes, quantity: 1, colors});
      bundle.reset();
      updateBundle();
    });
  }

  window.addEventListener('storage', event => {
    if (event.key === storageKey) refresh();
  });
  window.addEventListener('pageshow', () => refresh());

  window.awydrukujseCart = {
    XMAS,
    MODELS,
    COLORS,
    MIN_ORDER,
    modelSubtotal,
    getLines,
    cartCount,
    describeLine,
    summary,
    clearIfUnchanged(snapshot) {
      if (JSON.stringify(getLines()) === snapshot) updateCart([]);
    }
  };
  refresh();
})();
