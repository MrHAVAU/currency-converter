/**
 * Background service worker (Chrome) / event page (Firefox).
 *
 * Архитектурное решение: курсы запрашиваются ОДИН раз с фиксированной
 * валютой-якорем (USD) и кэшируются целиком. Конвертация любой пары
 * валют (в т.ч. не-USD в не-USD) считается на стороне popup через
 * кросс-курс: amount * (rates[to] / rates[from]).
 * Это гарантирует ровно один сетевой запрос независимо от того,
 * сколько валют добавлено в избранное — что укладывается в бесплатный
 * лимит API (safe: не чаще 1 раза в час).
 */

const RUNTIME = typeof browser !== 'undefined' ? browser : chrome;

const API_URL = 'https://open.er-api.com/v6/latest/USD';
const ANCHOR_CURRENCY = 'USD';
const CACHE_KEY = 'ratesCache';
const ALARM_NAME = 'refresh-rates';
const REFRESH_INTERVAL_MINUTES = 60;
const STALE_THRESHOLD_MS = REFRESH_INTERVAL_MINUTES * 60 * 1000;

/**
 * Выполняет запрос к API и возвращает нормализованный объект кэша.
 *
 * Ошибки бросаются с полем .code (машиночитаемый код), а не готовым
 * текстом на русском: background-скрипт не знает, на каком языке
 * сейчас работает popup, поэтому перевод в текст для пользователя
 * делает popup.js через chrome.i18n.getMessage().
 */
async function fetchRates() {
  let response;
  try {
    response = await fetch(API_URL, { cache: 'no-store' });
  } catch (networkError) {
    throw Object.assign(new Error('network_error'), { code: 'NETWORK_ERROR' });
  }

  if (!response.ok) {
    throw Object.assign(new Error('bad_status'), { code: 'BAD_STATUS', status: response.status });
  }

  const data = await response.json();
  if (!data || typeof data !== 'object' || !data.rates || typeof data.rates !== 'object') {
    throw Object.assign(new Error('invalid_format'), { code: 'INVALID_FORMAT' });
  }

  const rates = Object.assign({}, data.rates);
  rates[ANCHOR_CURRENCY] = 1; // защитная нормализация, если якорь вдруг отсутствует в ответе

  return {
    base: ANCHOR_CURRENCY,
    rates,
    timestamp: Date.now(),
    lastUpdateUtc: typeof data.time_last_update_utc === 'string' ? data.time_last_update_utc : null
  };
}

/**
 * Возвращает актуальный кэш курсов, при необходимости обновляя его.
 * @param {boolean} force — игнорировать проверку "устарел ли кэш".
 */
async function refreshRatesIfStale(force) {
  const stored = await RUNTIME.storage.local.get(CACHE_KEY);
  const cache = stored ? stored[CACHE_KEY] : null;
  const isStale = !cache || (Date.now() - cache.timestamp) > STALE_THRESHOLD_MS;

  if (!force && cache && !isStale) {
    return { cache, refreshed: false };
  }

  try {
    const fresh = await fetchRates();
    await RUNTIME.storage.local.set({ [CACHE_KEY]: fresh });
    return { cache: fresh, refreshed: true };
  } catch (error) {
    if (cache) {
      // Сеть недоступна или сервис упал — отдаём последний известный кэш,
      // чтобы popup не остался без данных вовсе.
      return {
        cache,
        refreshed: false,
        errorCode: error.code || 'UNKNOWN',
        errorStatus: typeof error.status === 'number' ? error.status : null
      };
    }
    throw error;
  }
}

// Слушатели регистрируются синхронно на верхнем уровне файла —
// это обязательное условие для корректного "пробуждения" service worker
// в Chrome по событиям alarms/onInstalled/onMessage.

RUNTIME.runtime.onInstalled.addListener(() => {
  RUNTIME.alarms.create(ALARM_NAME, { periodInMinutes: REFRESH_INTERVAL_MINUTES });
  refreshRatesIfStale(true).catch(() => {});
});

RUNTIME.runtime.onStartup.addListener(() => {
  refreshRatesIfStale(false).catch(() => {});
});

RUNTIME.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    refreshRatesIfStale(true).catch(() => {});
  }
});

RUNTIME.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'REFRESH_RATES') {
    return false;
  }
  refreshRatesIfStale(Boolean(message.force))
    .then((result) => sendResponse({
      ok: true,
      cache: result.cache,
      errorCode: result.errorCode || null,
      errorStatus: typeof result.errorStatus === 'number' ? result.errorStatus : null
    }))
    .catch((error) => sendResponse({
      ok: false,
      errorCode: error.code || 'UNKNOWN',
      errorStatus: typeof error.status === 'number' ? error.status : null
    }));
  return true; // сообщаем, что sendResponse будет вызван асинхронно
});
