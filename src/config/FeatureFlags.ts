// Фичафлаги веб-приложения. Работают как языковой пакет: до старта сайта App грузит
// GET /v1/features/webapp (плоский объект «ключ → boolean») и накладывает ответ поверх
// FeatureFlagData. Ключи, которых нет в ответе, а при ошибке запроса и весь набор,
// берутся отсюда — это запечённый фоллбек ответа.

export type FeatureFlagRepository = typeof FeatureFlagData;
export type FeatureFlagKeys = keyof FeatureFlagRepository;

export const FeatureFlagData = {
    // Админ-листы: пункт «Утилиты» → «Бета тест» → «Админ-листы» и страницы /admin-list/*
    adminList: true,
    // Банлисты: пункт «Утилиты» → «Бета тест» → «Банлисты» и страницы /banlist/*
    banlist: true,
    // Действие NOTIFY в списке действий уровня градации банлиста. Выключено, пока бекенд
    // с NOTIFY не раскатан в прод
    banlistNotifyAction: false,
    // Пункт «Утилиты» → «Бета тест» → «Мои фичи» (платные фичи аккаунта)
    entitlements: true,
    // Загрузка списка игр через REST (GET /v1/games)
    gameListRest: true,
    // Загрузка списка игр через вебсокет хостбота
    gameListWebsocket: true,
};
