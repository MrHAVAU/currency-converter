/**
 * Справочник валют ISO 4217.
 * Список выверен по реальному ответу используемого API (open.er-api.com),
 * чтобы каждый код гарантированно находил курс.
 */
const CURRENCIES = [
  { code: 'AED', name: 'Дирхам ОАЭ' },
  { code: 'AFN', name: 'Афганский афгани' },
  { code: 'ALL', name: 'Албанский лек' },
  { code: 'AMD', name: 'Армянский драм' },
  { code: 'ANG', name: 'Нидерландский антильский гульден' },
  { code: 'AOA', name: 'Ангольская кванза' },
  { code: 'ARS', name: 'Аргентинское песо' },
  { code: 'AUD', name: 'Австралийский доллар' },
  { code: 'AWG', name: 'Арубский флорин' },
  { code: 'AZN', name: 'Азербайджанский манат' },
  { code: 'BAM', name: 'Конвертируемая марка Боснии и Герцеговины' },
  { code: 'BBD', name: 'Барбадосский доллар' },
  { code: 'BDT', name: 'Бангладешская така' },
  { code: 'BGN', name: 'Болгарский лев' },
  { code: 'BHD', name: 'Бахрейнский динар' },
  { code: 'BIF', name: 'Бурундийский франк' },
  { code: 'BMD', name: 'Бермудский доллар' },
  { code: 'BND', name: 'Брунейский доллар' },
  { code: 'BOB', name: 'Боливийский боливиано' },
  { code: 'BRL', name: 'Бразильский реал' },
  { code: 'BSD', name: 'Багамский доллар' },
  { code: 'BTN', name: 'Бутанский нгултрум' },
  { code: 'BWP', name: 'Ботсванская пула' },
  { code: 'BYN', name: 'Белорусский рубль' },
  { code: 'BZD', name: 'Белизский доллар' },
  { code: 'CAD', name: 'Канадский доллар' },
  { code: 'CDF', name: 'Конголезский франк' },
  { code: 'CHF', name: 'Швейцарский франк' },
  { code: 'CLP', name: 'Чилийское песо' },
  { code: 'CNY', name: 'Китайский юань' },
  { code: 'COP', name: 'Колумбийское песо' },
  { code: 'CRC', name: 'Костариканский колон' },
  { code: 'CUP', name: 'Кубинское песо' },
  { code: 'CVE', name: 'Эскудо Кабо-Верде' },
  { code: 'CZK', name: 'Чешская крона' },
  { code: 'DJF', name: 'Джибутийский франк' },
  { code: 'DKK', name: 'Датская крона' },
  { code: 'DOP', name: 'Доминиканское песо' },
  { code: 'DZD', name: 'Алжирский динар' },
  { code: 'EGP', name: 'Египетский фунт' },
  { code: 'ERN', name: 'Эритрейская накфа' },
  { code: 'ETB', name: 'Эфиопский быр' },
  { code: 'EUR', name: 'Евро' },
  { code: 'FJD', name: 'Доллар Фиджи' },
  { code: 'FKP', name: 'Фунт Фолклендских островов' },
  { code: 'GBP', name: 'Фунт стерлингов' },
  { code: 'GEL', name: 'Грузинский лари' },
  { code: 'GHS', name: 'Ганский седи' },
  { code: 'GIP', name: 'Гибралтарский фунт' },
  { code: 'GMD', name: 'Гамбийский даласи' },
  { code: 'GNF', name: 'Гвинейский франк' },
  { code: 'GTQ', name: 'Гватемальский кетсаль' },
  { code: 'GYD', name: 'Гайанский доллар' },
  { code: 'HKD', name: 'Гонконгский доллар' },
  { code: 'HNL', name: 'Гондурасская лемпира' },
  { code: 'HTG', name: 'Гаитянский гурд' },
  { code: 'HUF', name: 'Венгерский форинт' },
  { code: 'IDR', name: 'Индонезийская рупия' },
  { code: 'ILS', name: 'Новый израильский шекель' },
  { code: 'INR', name: 'Индийская рупия' },
  { code: 'IQD', name: 'Иракский динар' },
  { code: 'IRR', name: 'Иранский риал' },
  { code: 'ISK', name: 'Исландская крона' },
  { code: 'JMD', name: 'Ямайский доллар' },
  { code: 'JOD', name: 'Иорданский динар' },
  { code: 'JPY', name: 'Японская иена' },
  { code: 'KES', name: 'Кенийский шиллинг' },
  { code: 'KGS', name: 'Киргизский сом' },
  { code: 'KHR', name: 'Камбоджийский риель' },
  { code: 'KMF', name: 'Коморский франк' },
  { code: 'KRW', name: 'Южнокорейская вона' },
  { code: 'KWD', name: 'Кувейтский динар' },
  { code: 'KYD', name: 'Доллар Островов Кайман' },
  { code: 'KZT', name: 'Казахстанский тенге' },
  { code: 'LAK', name: 'Лаосский кип' },
  { code: 'LBP', name: 'Ливанский фунт' },
  { code: 'LKR', name: 'Шри-ланкийская рупия' },
  { code: 'LRD', name: 'Либерийский доллар' },
  { code: 'LSL', name: 'Лесотский лоти' },
  { code: 'LYD', name: 'Ливийский динар' },
  { code: 'MAD', name: 'Марокканский дирхам' },
  { code: 'MDL', name: 'Молдавский лей' },
  { code: 'MGA', name: 'Малагасийский ариари' },
  { code: 'MKD', name: 'Македонский денар' },
  { code: 'MMK', name: 'Мьянманский кьят' },
  { code: 'MNT', name: 'Монгольский тугрик' },
  { code: 'MOP', name: 'Патака Макао' },
  { code: 'MRU', name: 'Мавританская угия' },
  { code: 'MUR', name: 'Маврикийская рупия' },
  { code: 'MVR', name: 'Мальдивская руфия' },
  { code: 'MWK', name: 'Малавийская квача' },
  { code: 'MXN', name: 'Мексиканское песо' },
  { code: 'MYR', name: 'Малайзийский ринггит' },
  { code: 'MZN', name: 'Мозамбикский метикал' },
  { code: 'NAD', name: 'Намибийский доллар' },
  { code: 'NGN', name: 'Нигерийская найра' },
  { code: 'NIO', name: 'Никарагуанская кордоба' },
  { code: 'NOK', name: 'Норвежская крона' },
  { code: 'NPR', name: 'Непальская рупия' },
  { code: 'NZD', name: 'Новозеландский доллар' },
  { code: 'OMR', name: 'Оманский риал' },
  { code: 'PAB', name: 'Панамский бальбоа' },
  { code: 'PEN', name: 'Перуанский соль' },
  { code: 'PGK', name: 'Кина Папуа — Новой Гвинеи' },
  { code: 'PHP', name: 'Филиппинское песо' },
  { code: 'PKR', name: 'Пакистанская рупия' },
  { code: 'PLN', name: 'Польский злотый' },
  { code: 'PYG', name: 'Парагвайский гуарани' },
  { code: 'QAR', name: 'Катарский риал' },
  { code: 'RON', name: 'Румынский лей' },
  { code: 'RSD', name: 'Сербский динар' },
  { code: 'RUB', name: 'Российский рубль' },
  { code: 'RWF', name: 'Руандийский франк' },
  { code: 'SAR', name: 'Саудовский риял' },
  { code: 'SBD', name: 'Доллар Соломоновых Островов' },
  { code: 'SCR', name: 'Сейшельская рупия' },
  { code: 'SDG', name: 'Суданский фунт' },
  { code: 'SEK', name: 'Шведская крона' },
  { code: 'SGD', name: 'Сингапурский доллар' },
  { code: 'SHP', name: 'Фунт Святой Елены' },
  { code: 'SLE', name: 'Сьерра-леонский леоне' },
  { code: 'SOS', name: 'Сомалийский шиллинг' },
  { code: 'SRD', name: 'Суринамский доллар' },
  { code: 'SSP', name: 'Южносуданский фунт' },
  { code: 'STN', name: 'Добра Сан-Томе и Принсипи' },
  { code: 'SYP', name: 'Сирийский фунт' },
  { code: 'SZL', name: 'Свазилендский лилангени' },
  { code: 'THB', name: 'Тайский бат' },
  { code: 'TJS', name: 'Таджикский сомони' },
  { code: 'TMT', name: 'Туркменский манат' },
  { code: 'TND', name: 'Тунисский динар' },
  { code: 'TOP', name: 'Тонганская паанга' },
  { code: 'TRY', name: 'Турецкая лира' },
  { code: 'TTD', name: 'Доллар Тринидада и Тобаго' },
  { code: 'TWD', name: 'Новый тайваньский доллар' },
  { code: 'TZS', name: 'Танзанийский шиллинг' },
  { code: 'UAH', name: 'Украинская гривна' },
  { code: 'UGX', name: 'Угандийский шиллинг' },
  { code: 'USD', name: 'Доллар США' },
  { code: 'UYU', name: 'Уругвайское песо' },
  { code: 'UZS', name: 'Узбекский сум' },
  { code: 'VES', name: 'Венесуэльский боливар' },
  { code: 'VND', name: 'Вьетнамский донг' },
  { code: 'VUV', name: 'Вануатский вату' },
  { code: 'WST', name: 'Самоанская тала' },
  { code: 'XAF', name: 'Франк КФА (BEAC)' },
  { code: 'XCD', name: 'Восточно-карибский доллар' },
  { code: 'XOF', name: 'Франк КФА (BCEAO)' },
  { code: 'XPF', name: 'Франк КФП' },
  { code: 'YER', name: 'Йеменский риал' },
  { code: 'ZAR', name: 'Южноафриканский рэнд' },
  { code: 'ZMW', name: 'Замбийская квача' },
  { code: 'ZWG', name: 'Зимбабвийский ZiG' }
];

/**
 * Валюты, для которых общепринятое число знаков после запятой отличается от 2.
 */
const MINOR_UNIT_OVERRIDES = {
  BIF: 0, CLP: 0, DJF: 0, GNF: 0, ISK: 0, JPY: 0, KMF: 0, KRW: 0,
  PYG: 0, RWF: 0, UGX: 0, VND: 0, VUV: 0, XAF: 0, XOF: 0, XPF: 0,
  BHD: 3, IQD: 3, JOD: 3, KWD: 3, LYD: 3, OMR: 3, TND: 3
};

function getMinorUnitDigits(code) {
  return Object.prototype.hasOwnProperty.call(MINOR_UNIT_OVERRIDES, code)
    ? MINOR_UNIT_OVERRIDES[code]
    : 2;
}

function findCurrency(code) {
  return CURRENCIES.find((currency) => currency.code === code) || null;
}

/**
 * Кэш локализованных названий валют для языков, отличных от русского.
 * Русские названия не кэшируются отдельно — они уже лежат в CURRENCIES
 * и не меняются, поэтому для нынешних пользователей текст останется
 * буквально тем же самым, что и раньше.
 */
const displayNameCache = new Map();

/**
 * Локализованное название валюты для отображения в интерфейсе.
 *
 * Для русского языка возвращает существующее выверенное название из
 * CURRENCIES — поведение для текущих пользователей не меняется ни на
 * символ. Для остальных языков название генерируется на лету через
 * нативный Intl.DisplayNames — ручной перевод не нужен вообще, в том
 * числе для языков сверх английского, если понадобится добавить их
 * позже.
 *
 * Поддержка браузеров: Intl.DisplayNames с type: "currency" — стабильная
 * возможность, доступна в Chrome и Firefox с апреля 2021 года.
 *
 * @param {string} code - код валюты ISO 4217, например "USD"
 * @param {string} locale - код языка интерфейса, например "ru" или "en"
 * @returns {string} локализованное название валюты (или сам код как
 *   безопасный фолбэк, если перевода нет вовсе)
 */
function getCurrencyDisplayName(code, locale) {
  if (locale === 'ru') {
    const currency = findCurrency(code);
    return currency ? currency.name : code;
  }

  const cacheKey = locale + ':' + code;
  if (displayNameCache.has(cacheKey)) {
    return displayNameCache.get(cacheKey);
  }

  let name;
  try {
    name = new Intl.DisplayNames([locale, 'en'], {
      type: 'currency',
      fallback: 'code'
    }).of(code) || code;
  } catch (error) {
    name = code;
  }

  displayNameCache.set(cacheKey, name);
  return name;
}
