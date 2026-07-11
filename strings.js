/**
 * Строки интерфейса popup для ручного переключателя языка.
 *
 * Почему это отдельный файл, а не chrome.i18n.getMessage():
 * chrome.i18n.getMessage() всегда берёт язык из настроек браузера и не
 * принимает язык как параметр — это подтверждённое ограничение платформы
 * (официально отклонённый feature request), а не недосмотр. Раз мы хотим
 * переключатель языка ВНУТРИ popup независимо от языка браузера, строки
 * приходится держать здесь и брать по currentLanguage вручную.
 *
 * _locales/ru/messages.json и _locales/en/messages.json остаются как есть
 * и по-прежнему нужны — они управляют именем/описанием расширения в самом
 * браузере (тултип на иконке, страница управления расширениями, магазин),
 * а туда добраться из popup.js в принципе нельзя, это зона браузера.
 *
 * Тексты ниже продублированы из _locales/ru и _locales/en/messages.json
 * намеренно —
 * это тот самый случай, когда дублирование неизбежно из-за ограничения
 * платформы, а не небрежность.
 */

(function (global) {
  'use strict';

  const STRINGS = {
    ru: {
      extensionName: 'Конвертер валют',
      refreshRatesTitle: 'Обновить курсы',
      openInWindowTitle: 'Открыть в отдельном окне',
      amountLabel: 'Сумма',
      searchCodeOrNamePlaceholder: 'Код или название…',
      emptyFavoritesMessage: 'Добавьте валюту ниже, чтобы сравнивать её здесь.',
      addCurrencyPlaceholder: 'Добавить валюту в избранное…',
      loadingRates: 'Загрузка курсов…',
      justNow: 'только что',
      rateUpdated: function (time) { return 'Курс обновлён: ' + time; },
      noDataAvailable: 'Нет данных',
      removeFromFavoritesAria: function (code) { return 'Убрать ' + code + ' из избранного'; },
      rateUpdateFailedFallback: 'Не удалось обновить курс, показаны последние известные данные',
      errorBadStatus: function (status) { return 'Не удалось загрузить курсы: сервис ответил статусом ' + status; },
      errorInvalidFormat: 'Не удалось загрузить курсы: сервис вернул некорректные данные',
      errorNetwork: 'Не удалось загрузить курсы: нет соединения с интернетом',
      errorUnknown: 'Не удалось загрузить курсы: неизвестная ошибка',
      noConnectionMessage: 'Нет соединения с сервисом курсов',
      detachWindowFailed: 'Не удалось открыть отдельное окно',
      nothingFound: 'Ничего не найдено',
      switchLanguageTitle: 'Переключить язык'
    },
    en: {
      extensionName: 'Currency Converter',
      refreshRatesTitle: 'Refresh rates',
      openInWindowTitle: 'Open in a separate window',
      amountLabel: 'Amount',
      searchCodeOrNamePlaceholder: 'Code or name…',
      emptyFavoritesMessage: 'Add a currency below to compare it here.',
      addCurrencyPlaceholder: 'Add a currency to favorites…',
      loadingRates: 'Loading rates…',
      justNow: 'just now',
      rateUpdated: function (time) { return 'Rate updated: ' + time; },
      noDataAvailable: 'No data',
      removeFromFavoritesAria: function (code) { return 'Remove ' + code + ' from favorites'; },
      rateUpdateFailedFallback: "Couldn't refresh the rate, showing last known data",
      errorBadStatus: function (status) { return "Couldn't load rates: the service responded with status " + status; },
      errorInvalidFormat: "Couldn't load rates: the service returned unexpected data",
      errorNetwork: "Couldn't load rates: no internet connection",
      errorUnknown: "Couldn't load rates: unknown error",
      noConnectionMessage: "Couldn't connect to the rates service",
      detachWindowFailed: "Couldn't open a separate window",
      nothingFound: 'Nothing found',
      switchLanguageTitle: 'Switch language'
    }
  };

  global.STRINGS = STRINGS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
