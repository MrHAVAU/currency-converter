(function () {
  'use strict';

  const RUNTIME = typeof browser !== 'undefined' ? browser : chrome;

  // ---- Язык интерфейса ----
  // По умолчанию определяется по языку браузера (chrome.i18n.getUILanguage),
  // но может быть переключён вручную кнопкой в шапке — тогда выбор
  // сохраняется в chrome.storage.local и имеет приоритет при следующих
  // открытиях popup. currentLanguage теперь изменяемая (let), а не
  // константа, вычисленная один раз.

  const SUPPORTED_LANGUAGES = ['ru', 'en'];
  const DEFAULT_LANGUAGE = 'en';
  const LANGUAGE_STORAGE_KEY = 'uiLanguage';

  function detectBrowserLanguage() {
    const raw = RUNTIME.i18n.getUILanguage() || '';
    const base = raw.toLowerCase().split('-')[0].split('_')[0];
    return SUPPORTED_LANGUAGES.indexOf(base) !== -1 ? base : DEFAULT_LANGUAGE;
  }

  let currentLanguage = detectBrowserLanguage();
  let rtf = new Intl.RelativeTimeFormat(currentLanguage, { numeric: 'auto' });

  // chrome.i18n.getMessage() не принимает язык как параметр — он всегда
  // берёт язык из настроек браузера (подтверждённое ограничение платформы,
  // не недосмотр). Поэтому строки интерфейса popup берутся из собственного
  // словаря STRINGS (strings.js) по currentLanguage, а не через getMessage.
  function t(key, ...args) {
    const entry = STRINGS[currentLanguage] && STRINGS[currentLanguage][key];
    if (typeof entry === 'function') return entry(...args);
    if (typeof entry === 'string') return entry;
    return key;
  }

  function applyLanguage(lang) {
    currentLanguage = lang;
    rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  }

  async function loadLanguagePreference() {
    try {
      const stored = await RUNTIME.storage.local.get(LANGUAGE_STORAGE_KEY);
      const saved = stored[LANGUAGE_STORAGE_KEY];
      if (saved && SUPPORTED_LANGUAGES.indexOf(saved) !== -1) {
        return saved;
      }
    } catch (error) {
      // хранилище недоступно — остаёмся на автоопределении по браузеру
    }
    return null;
  }

  async function saveLanguagePreference(lang) {
    try {
      await RUNTIME.storage.local.set({ [LANGUAGE_STORAGE_KEY]: lang });
    } catch (error) {
      // не критично: переключение всё равно применится в этой сессии
    }
  }

  const SETTINGS_KEY = 'settings';
  const CACHE_KEY = 'ratesCache';
  const SAVE_DEBOUNCE_MS = 400;

  const DEFAULT_SETTINGS = {
    amount: 1,
    baseCode: 'USD',
    favorites: ['RUB', 'KZT', 'EUR']
  };

  const state = {
    amount: DEFAULT_SETTINGS.amount,
    baseCode: DEFAULT_SETTINGS.baseCode,
    favorites: DEFAULT_SETTINGS.favorites.slice(),
    cache: null,
    dragCode: null,
    // Код валюты, чьё поле суммы сейчас в фокусе ('base' для верхнего поля,
    // код валюты для строки избранного, null — если ничего не редактируется).
    // Используется, чтобы не перезаписывать значение прямо во время ввода.
    editingTarget: null
  };

  const el = {
    amountInput: document.getElementById('amountInput'),
    appTitle: document.getElementById('appTitle'),
    baseSelectBtn: document.getElementById('baseSelectBtn'),
    baseSelectLabel: document.getElementById('baseSelectLabel'),
    baseDropdown: document.getElementById('baseDropdown'),
    baseSearchInput: document.getElementById('baseSearchInput'),
    baseSearchResults: document.getElementById('baseSearchResults'),
    statusLine: document.getElementById('statusLine'),
    favoritesList: document.getElementById('favoritesList'),
    emptyState: document.getElementById('emptyState'),
    addInput: document.getElementById('addInput'),
    addResults: document.getElementById('addResults'),
    refreshBtn: document.getElementById('refreshBtn'),
    detachBtn: document.getElementById('detachBtn'),
    langToggleBtn: document.getElementById('langToggleBtn')
  };

  // Статичные строки интерфейса (заголовок, подписи, placeholder'ы,
  // переключатель языка) выставляются при загрузке скрипта и повторно —
  // при каждом переключении языка вручную.
  function applyStaticLocalization() {
    document.documentElement.lang = currentLanguage;
    document.title = t('extensionName');
    el.appTitle.textContent = t('extensionName');
    el.refreshBtn.title = t('refreshRatesTitle');
    el.refreshBtn.setAttribute('aria-label', t('refreshRatesTitle'));
    el.detachBtn.title = t('openInWindowTitle');
    el.detachBtn.setAttribute('aria-label', t('openInWindowTitle'));
    el.amountInput.setAttribute('aria-label', t('amountLabel'));
    el.baseSearchInput.placeholder = t('searchCodeOrNamePlaceholder');
    el.emptyState.textContent = t('emptyFavoritesMessage');
    el.addInput.placeholder = t('addCurrencyPlaceholder');
    el.langToggleBtn.textContent = currentLanguage.toUpperCase();
    el.langToggleBtn.title = t('switchLanguageTitle');
    el.langToggleBtn.setAttribute('aria-label', t('switchLanguageTitle'));
  }
  applyStaticLocalization();

  function switchLanguage(lang) {
    if (lang === currentLanguage) return;
    applyLanguage(lang);
    applyStaticLocalization();
    renderBaseLabel();
    renderFavoritesList();
    renderStatus();
    saveLanguagePreference(lang);
  }

  el.langToggleBtn.addEventListener('click', () => {
    switchLanguage(currentLanguage === 'ru' ? 'en' : 'ru');
  });

  // Плоское форматирование без группировки разрядов — амаунты живут в
  // <input type="number">, а такие поля принимают значение только в формате
  // "1234.56" (точка, без разделителей тысяч) независимо от локали страницы.
  function formatAmount(code, value) {
    return value.toFixed(getMinorUnitDigits(code));
  }

  function convert(amount, fromCode, toCode, ratesObj) {
    if (!ratesObj) return null;
    const fromRate = ratesObj[fromCode];
    const toRate = ratesObj[toCode];
    if (typeof fromRate !== 'number' || typeof toRate !== 'number' || fromRate === 0) {
      return null;
    }
    return amount * (toRate / fromRate);
  }

  // ---- Персистентность настроек (sync) ----

  let saveTimer = null;

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveSettingsNow, SAVE_DEBOUNCE_MS);
  }

  async function saveSettingsNow() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      await RUNTIME.storage.sync.set({
        [SETTINGS_KEY]: {
          amount: state.amount,
          baseCode: state.baseCode,
          favorites: state.favorites
        }
      });
    } catch (error) {
      // Хранилище временно недоступно — состояние в памяти всё равно корректно,
      // просто следующее открытие popup покажет последнее сохранённое значение.
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && saveTimer) {
      saveSettingsNow();
    }
  });

  // ---- Рендеринг ----

  function formatStatus() {
    if (!state.cache) {
      return { text: t('loadingRates'), error: false };
    }
    const minutes = Math.round((Date.now() - state.cache.timestamp) / 60000);
    let relative;
    if (minutes < 1) {
      relative = t('justNow');
    } else if (minutes < 60) {
      relative = rtf.format(-minutes, 'minute');
    } else if (minutes < 60 * 24) {
      relative = rtf.format(-Math.round(minutes / 60), 'hour');
    } else {
      relative = rtf.format(-Math.round(minutes / 1440), 'day');
    }
    return { text: t('rateUpdated', relative), error: false };
  }

  function renderStatus(overrideText, isError) {
    if (overrideText) {
      el.statusLine.textContent = overrideText;
      el.statusLine.classList.toggle('is-error', Boolean(isError));
      return;
    }
    const result = formatStatus();
    el.statusLine.textContent = result.text;
    el.statusLine.classList.toggle('is-error', result.error);
  }

  function renderBaseLabel() {
    el.baseSelectLabel.textContent = state.baseCode;
  }

  // Прямые ссылки на input-элементы строк избранного по коду валюты.
  // Нужны, чтобы updateAmounts() мог точечно обновлять .value на каждое
  // нажатие клавиши, не пересоздавая DOM (иначе поле, в которое печатают,
  // теряло бы фокус на каждый символ).
  const favoriteAmountInputs = new Map();

  // Структурная перестройка списка избранного: какие валюты показаны,
  // в каком порядке, их названия. Вызывается только когда меняется состав
  // или порядок избранного, базовая валюта или язык интерфейса — то есть
  // нечасто, не на каждое нажатие клавиши.
  function renderFavoritesList() {
    el.favoritesList.innerHTML = '';
    favoriteAmountInputs.clear();
    const visibleFavorites = state.favorites.filter((code) => code !== state.baseCode);
    el.emptyState.hidden = visibleFavorites.length > 0;

    visibleFavorites.forEach((code) => {
      const currency = findCurrency(code);
      const li = document.createElement('li');
      li.className = 'favorite-row';
      li.draggable = true;
      li.dataset.code = code;

      const drag = document.createElement('span');
      drag.className = 'favorite-row__drag';
      drag.setAttribute('aria-hidden', 'true');
      drag.textContent = '⋮⋮';

      const info = document.createElement('span');
      info.className = 'favorite-row__info';

      const codeEl = document.createElement('span');
      codeEl.className = 'favorite-row__code';
      codeEl.id = 'favCode-' + code;
      codeEl.textContent = code;

      const nameEl = document.createElement('span');
      nameEl.className = 'favorite-row__name';
      nameEl.textContent = currency ? getCurrencyDisplayName(code, currentLanguage) : code;

      info.appendChild(codeEl);
      info.appendChild(nameEl);

      const amountEl = document.createElement('input');
      amountEl.type = 'number';
      amountEl.min = '0';
      amountEl.step = 'any';
      amountEl.autocomplete = 'off';
      amountEl.className = 'favorite-row__amount';
      amountEl.setAttribute('aria-labelledby', codeEl.id);

      amountEl.addEventListener('focus', () => {
        state.editingTarget = code;
      });
      amountEl.addEventListener('blur', () => {
        if (state.editingTarget === code) state.editingTarget = null;
        updateAmounts();
      });
      amountEl.addEventListener('input', () => {
        if (!state.cache) return;
        const parsed = parseFloat(amountEl.value.replace(',', '.'));
        const validAmount = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
        const newBaseAmount = convert(validAmount, code, state.baseCode, state.cache.rates);
        if (newBaseAmount === null) return;
        state.amount = newBaseAmount;
        updateAmounts();
        scheduleSave();
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'favorite-row__remove';
      removeBtn.setAttribute('aria-label', t('removeFromFavoritesAria', code));
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => removeFavorite(code));

      li.appendChild(drag);
      li.appendChild(info);
      li.appendChild(amountEl);
      li.appendChild(removeBtn);

      li.addEventListener('dragstart', () => {
        state.dragCode = code;
        li.classList.add('is-dragging');
      });
      li.addEventListener('dragend', () => {
        state.dragCode = null;
        li.classList.remove('is-dragging');
      });
      li.addEventListener('dragover', (event) => {
        event.preventDefault();
      });
      li.addEventListener('drop', (event) => {
        event.preventDefault();
        if (!state.dragCode || state.dragCode === code) return;
        reorderFavorites(state.dragCode, code);
      });

      favoriteAmountInputs.set(code, amountEl);
      el.favoritesList.appendChild(li);
    });

    updateAmounts();
  }

  // Точечное обновление ТОЛЬКО числовых значений (не структуры DOM).
  // Вызывается на каждое нажатие клавиши в любом поле суммы и при
  // обновлении курсов — оба случая могут происходить, пока пользователь
  // печатает в другом поле, поэтому поле в фокусе никогда не трогаем.
  function updateAmounts() {
    const rates = state.cache ? state.cache.rates : null;

    if (state.editingTarget !== 'base') {
      el.amountInput.value = formatAmount(state.baseCode, state.amount);
    }

    favoriteAmountInputs.forEach((input, code) => {
      if (state.editingTarget === code) return;
      const converted = convert(state.amount, state.baseCode, code, rates);
      if (converted === null) {
        input.disabled = true;
        input.value = '';
        input.placeholder = t('noDataAvailable');
      } else {
        input.disabled = false;
        input.placeholder = '';
        input.value = formatAmount(code, converted);
      }
    });
  }

  function renderAll() {
    renderBaseLabel();
    renderFavoritesList();
    renderStatus();
  }

  function removeFavorite(code) {
    state.favorites = state.favorites.filter((item) => item !== code);
    renderFavoritesList();
    saveSettingsNow();
  }

  function reorderFavorites(draggedCode, targetCode) {
    const fromIndex = state.favorites.indexOf(draggedCode);
    const toIndex = state.favorites.indexOf(targetCode);
    if (fromIndex === -1 || toIndex === -1) return;
    state.favorites.splice(fromIndex, 1);
    state.favorites.splice(toIndex, 0, draggedCode);
    renderFavoritesList();
    saveSettingsNow();
  }

  function addFavorite(code) {
    if (state.favorites.includes(code)) return;
    state.favorites.push(code);
    renderFavoritesList();
    saveSettingsNow();
  }

  // ---- Поиск валют (общий для base-селектора и добавления в избранное) ----

  function searchCurrencies(query, excludeCodes) {
    const normalized = query.trim().toLowerCase();
    const excluded = new Set(excludeCodes || []);
    return CURRENCIES.filter((currency) => {
      if (excluded.has(currency.code)) return false;
      if (!normalized) return true;
      const displayName = getCurrencyDisplayName(currency.code, currentLanguage);
      return (
        currency.code.toLowerCase().includes(normalized) ||
        displayName.toLowerCase().includes(normalized)
      );
    }).slice(0, 8);
  }

  function renderSuggestions(container, items, onPick) {
    container.innerHTML = '';
    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'dropdown__empty';
      empty.textContent = t('nothingFound');
      container.appendChild(empty);
      container.hidden = false;
      return;
    }
    items.forEach((currency, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dropdown__item';
      btn.setAttribute('role', 'option');
      if (index === 0) btn.classList.add('is-active');

      const codeEl = document.createElement('span');
      codeEl.className = 'dropdown__item-code';
      codeEl.textContent = currency.code;

      const nameEl = document.createElement('span');
      nameEl.className = 'dropdown__item-name';
      nameEl.textContent = getCurrencyDisplayName(currency.code, currentLanguage);

      btn.appendChild(codeEl);
      btn.appendChild(nameEl);
      btn.addEventListener('click', () => onPick(currency.code));
      container.appendChild(btn);
    });
    container.hidden = false;
  }

  function getActiveIndex(container) {
    const items = Array.from(container.querySelectorAll('.dropdown__item'));
    return items.findIndex((item) => item.classList.contains('is-active'));
  }

  function moveActive(container, delta) {
    const items = Array.from(container.querySelectorAll('.dropdown__item'));
    if (items.length === 0) return;
    let index = getActiveIndex(container);
    if (index >= 0) items[index].classList.remove('is-active');
    index = (index + delta + items.length) % items.length;
    items[index].classList.add('is-active');
    items[index].scrollIntoView({ block: 'nearest' });
  }

  function pickActive(container) {
    const active = container.querySelector('.dropdown__item.is-active');
    return active ? active.querySelector('.dropdown__item-code').textContent : null;
  }

  // ---- Base currency selector ----

  function openBaseDropdown() {
    el.baseDropdown.hidden = false;
    el.baseSelectBtn.setAttribute('aria-expanded', 'true');
    el.baseSearchInput.value = '';
    renderSuggestions(el.baseSearchResults, searchCurrencies('', []), selectBaseCurrency);
    el.baseSearchInput.focus();
  }

  function closeBaseDropdown() {
    el.baseDropdown.hidden = true;
    el.baseSelectBtn.setAttribute('aria-expanded', 'false');
  }

  function selectBaseCurrency(code) {
    state.baseCode = code;
    closeBaseDropdown();
    renderBaseLabel();
    renderFavoritesList();
    saveSettingsNow();
  }

  el.baseSelectBtn.addEventListener('click', () => {
    if (el.baseDropdown.hidden) {
      openBaseDropdown();
    } else {
      closeBaseDropdown();
    }
  });

  el.baseSearchInput.addEventListener('input', () => {
    renderSuggestions(el.baseSearchResults, searchCurrencies(el.baseSearchInput.value, []), selectBaseCurrency);
  });

  el.baseSearchInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(el.baseSearchResults, 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(el.baseSearchResults, -1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const code = pickActive(el.baseSearchResults);
      if (code) selectBaseCurrency(code);
    } else if (event.key === 'Escape') {
      closeBaseDropdown();
    }
  });

  // ---- Добавление в избранное ----

  function closeAddResults() {
    el.addResults.hidden = true;
  }

  el.addInput.addEventListener('input', () => {
    if (!el.addInput.value.trim()) {
      closeAddResults();
      return;
    }
    const excluded = state.favorites.concat([state.baseCode]);
    const items = searchCurrencies(el.addInput.value, excluded);
    renderSuggestions(el.addResults, items, (code) => {
      addFavorite(code);
      el.addInput.value = '';
      closeAddResults();
    });
  });

  el.addInput.addEventListener('keydown', (event) => {
    if (el.addResults.hidden) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(el.addResults, 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(el.addResults, -1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const code = pickActive(el.addResults);
      if (code) {
        addFavorite(code);
        el.addInput.value = '';
        closeAddResults();
      }
    } else if (event.key === 'Escape') {
      closeAddResults();
    }
  });

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!el.baseDropdown.hidden && !el.baseDropdown.contains(target) && !el.baseSelectBtn.contains(target)) {
      closeBaseDropdown();
    }
    if (!el.addResults.hidden && !el.addResults.contains(target) && target !== el.addInput) {
      closeAddResults();
    }
  });

  // ---- Сумма (верхнее поле — базовая валюта) ----

  el.amountInput.addEventListener('focus', () => {
    state.editingTarget = 'base';
  });

  el.amountInput.addEventListener('blur', () => {
    if (state.editingTarget === 'base') state.editingTarget = null;
    updateAmounts();
  });

  el.amountInput.addEventListener('input', () => {
    const parsed = parseFloat(el.amountInput.value.replace(',', '.'));
    state.amount = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    updateAmounts();
    scheduleSave();
  });

  // ---- Обновление курсов ----

  // background.js отдаёт машиночитаемый errorCode (+ errorStatus для HTTP-кода),
  // а не готовый текст — перевод в сообщение для пользователя делается здесь,
  // на стороне popup, которая одна знает текущий currentLanguage.
  function localizeErrorCode(code, status) {
    if (code === 'BAD_STATUS') {
      return t('errorBadStatus', String(status != null ? status : '?'));
    }
    if (code === 'INVALID_FORMAT') {
      return t('errorInvalidFormat');
    }
    if (code === 'NETWORK_ERROR') {
      return t('errorNetwork');
    }
    return t('errorUnknown');
  }

  async function requestRefresh(force) {
    el.refreshBtn.classList.add('is-spinning');
    try {
      const response = await RUNTIME.runtime.sendMessage({ type: 'REFRESH_RATES', force: Boolean(force) });
      if (response && response.ok) {
        state.cache = response.cache;
        updateAmounts();
        if (response.errorCode) {
          renderStatus(t('rateUpdateFailedFallback'), true);
        } else {
          renderStatus();
        }
      } else if (response) {
        renderStatus(localizeErrorCode(response.errorCode, response.errorStatus), true);
      }
    } catch (error) {
      if (!state.cache) {
        renderStatus(t('noConnectionMessage'), true);
      }
    } finally {
      el.refreshBtn.classList.remove('is-spinning');
    }
  }

  el.refreshBtn.addEventListener('click', () => requestRefresh(true));

  // ---- Открепление в отдельное окно ----
  // chrome.windows.create с type: "popup" создаёт минималистичное окно без
  // вкладок и адресной строки, которое (в отличие от обычного выпадающего
  // popup) не закрывается при потере фокуса и может быть свободно перемещено
  // пользователем по всему рабочему столу.

  el.detachBtn.addEventListener('click', async () => {
    const width = 380;
    const height = 620;
    const availWidth = screen.availWidth || 1280;
    const availHeight = screen.availHeight || 800;
    const left = Math.max(0, Math.round((availWidth - width) / 2));
    const top = Math.max(0, Math.round((availHeight - height) / 2));
    try {
      await RUNTIME.windows.create({
        url: RUNTIME.runtime.getURL('popup.html'),
        type: 'popup',
        width,
        height,
        left,
        top
      });
      window.close();
    } catch (error) {
      renderStatus(t('detachWindowFailed'), true);
    }
  });

  // ---- Инициализация ----

  async function init() {
    try {
      const stored = await RUNTIME.storage.sync.get(SETTINGS_KEY);
      const settings = stored && stored[SETTINGS_KEY] ? stored[SETTINGS_KEY] : DEFAULT_SETTINGS;
      state.amount = typeof settings.amount === 'number' && settings.amount >= 0
        ? settings.amount
        : DEFAULT_SETTINGS.amount;
      state.baseCode = typeof settings.baseCode === 'string' ? settings.baseCode : DEFAULT_SETTINGS.baseCode;
      state.favorites = Array.isArray(settings.favorites) && settings.favorites.length > 0
        ? settings.favorites.slice()
        : DEFAULT_SETTINGS.favorites.slice();
    } catch (error) {
      // используются значения по умолчанию, уже установленные в state
    }

    const savedLanguage = await loadLanguagePreference();
    if (savedLanguage && savedLanguage !== currentLanguage) {
      applyLanguage(savedLanguage);
      applyStaticLocalization();
    }

    renderAll();

    try {
      const localCache = await RUNTIME.storage.local.get(CACHE_KEY);
      if (localCache && localCache[CACHE_KEY]) {
        state.cache = localCache[CACHE_KEY];
        updateAmounts();
        renderStatus();
      }
    } catch (error) {
      // локальный кэш недоступен — дождёмся ответа фонового скрипта
    }

    requestRefresh(false);
  }

  RUNTIME.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes[CACHE_KEY]) {
      state.cache = changes[CACHE_KEY].newValue;
      updateAmounts();
      renderStatus();
    }
  });

  init();
})();
