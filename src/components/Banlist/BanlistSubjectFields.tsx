import React, { useContext, useEffect, useMemo, useState } from "react";
import { Divider, Form, Search, SearchResultProps } from "semantic-ui-react";
import { AppRuntimeSettingsContext, RestContext } from "../../context";
import { UseBanlistSubjectResult } from "../../hooks/useBanlistSubject";
import { useDebounce } from "../../hooks/useDebounce";
import { useGamePlatforms } from "../../hooks/useGamePlatforms";
import { useResolveConnectorIds } from "../../hooks/useResolveConnectorIds";
import { UserNicknameSearchOutWeb } from "../../models/rest/UserNickname";
import { buildGamePlatformOptions, isKnownGamePlatform } from "../../utils/GamePlatforms";
import UserIdLabel from "../AdminList/UserIdLabel";
import WarcraftIIIText from "../WarcraftIIIText";

import "./BanlistSubjectFields.scss";

interface BanlistSubjectFieldsProps {
    subject: UseBanlistSubjectResult;
    // в режиме редактирования сам субъект (userId/ник/pvpgn) менять нельзя; IP/HWID
    // остаются доступными — они правятся отдельным патчем субъекта
    disabled?: boolean;
    ipLabel?: string;
    ipPlaceholder?: string;
    clearableRealm?: boolean;
    // в режиме проверки (/check) в ветке «По аккаунту (коннектор)» показываем
    // опциональное поле ника (self_platform), чтобы проверять оба критерия сразу
    showConnectorNicknameField?: boolean;
}

let nextRadioGroupId = 0;

// результат для semantic Search; title — техническое поле (ключ/значение), отображение через resultRenderer
interface NicknameResultData extends UserNicknameSearchOutWeb {
    title: string;
}

// чисто числовой ввод трактуем как userId, всё остальное — префикс ника
const isNumericUserId = (value: string) => /^\d+$/.test(value);

const renderNicknameResult = (result: SearchResultProps) => {
    const { displayName, username, userId } = result as NicknameResultData;
    const name = (displayName || "").trim() || (username || "").trim();

    return (
        <div className="banlist-nickname-result">
            <span className="banlist-nickname-result__name">
                {name ? (
                    <WarcraftIIIText ignoreTags={["|n"]}>{name}</WarcraftIIIText>
                ) : (
                    `#${userId}`
                )}
            </span>
            <span className="banlist-nickname-result__id">#{userId}</span>
        </div>
    );
};

// Поля субъекта банлиста:
// - по умолчанию поиск/ввод аккаунта коннектора (userId);
// - «По нику (коннектор)» — бан по нику (под капотом matchPvpgnRealm = "self_platform");
// - «По PvPGN (ник и сервер)» — текстовый ввод pvpgnName + выбор pvpgnRealm из словаря платформ.
// Ниже — опциональные IP/HWID. Рендерится внутри <Form>. Состояние держит useBanlistSubject.
function BanlistSubjectFields(props: BanlistSubjectFieldsProps) {
    const {
        subject,
        disabled,
        ipLabel = "IP (CIDR)",
        ipPlaceholder = "10.0.0.0/24",
        clearableRealm = false,
        showConnectorNicknameField = false,
    } = props;

    const { language } = useContext(AppRuntimeSettingsContext);
    const { userNicknameApi } = useContext(RestContext);
    const t = language.getString;
    const platforms = useGamePlatforms();
    const [radioGroupName] = useState(() => `banlistSubjectMode-${++nextRadioGroupId}`);

    const isUserId = subject.subjectMode === "userId";
    const isNickname = subject.subjectMode === "nickname";
    const isPvpgn = subject.subjectMode === "pvpgn";

    const realmOptions = useMemo(
        () => buildGamePlatformOptions(platforms, t, subject.pvpgnRealm),
        [platforms, t, subject.pvpgnRealm]
    );

    const isLegacyRealm =
        isPvpgn &&
        Boolean(subject.pvpgnRealm.trim()) &&
        !isKnownGamePlatform(subject.pvpgnRealm, platforms);

    const [results, setResults] = useState<NicknameResultData[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    // запоминаем отображаемое имя выбранного из поиска игрока, чтобы показать сразу до ответа WS
    const [selectedHint, setSelectedHint] = useState<{ userId: string; name: string } | null>(
        null
    );

    const debouncedUserId = useDebounce(subject.userId, 350);

    const trimmedUserId = subject.userId.trim();
    const numericUserId = isUserId && isNumericUserId(trimmedUserId) ? trimmedUserId : null;

    useResolveConnectorIds(useMemo(() => [numericUserId], [numericUserId]));

    // поиск ника по префиксу в режиме userId; числовой/пустой ввод или disabled не ищут
    useEffect(() => {
        if (disabled || !isUserId) {
            setResults([]);
            setIsSearching(false);
            return;
        }

        const query = debouncedUserId.trim();

        if (!query || isNumericUserId(query)) {
            setResults([]);
            setIsSearching(false);
            return;
        }

        const controller = new AbortController();

        setIsSearching(true);

        userNicknameApi
            .searchNicknames(query, 20, { signal: controller.signal })
            .then((found) => {
                setResults(found.map((user) => ({ ...user, title: user.userId })));
            })
            .catch((error) => {
                if ((error as Error).message === "canceled") return;

                setResults([]);
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsSearching(false);
            });

        return () => {
            controller.abort();
        };
    }, [debouncedUserId, disabled, isUserId, userNicknameApi]);

    const isNicknameQuery =
        !disabled && isUserId && trimmedUserId.length > 0 && !isNumericUserId(trimmedUserId);
    // ввод изменился, но debounce ещё не «догнал» — показываем загрузку, а не «не найдено»
    const pendingSearch = isNicknameQuery && trimmedUserId !== debouncedUserId.trim();
    const searchLoading = isSearching || pendingSearch;

    const handleUserSelect = (result: NicknameResultData) => {
        const name = (result.displayName || "").trim() || (result.username || "").trim();

        setResults([]);
        setSelectedHint(name ? { userId: result.userId, name } : null);
        subject.setUserId(result.userId);
    };

    const resolvedName =
        numericUserId && selectedHint && selectedHint.userId === numericUserId
            ? selectedHint.name
            : null;

    const connectorAccountField = (
        <Form.Field disabled={disabled}>
            <label htmlFor={`${radioGroupName}-userId-input`}>
                {t("banlistEntryFormNicknameLabel")}
                {numericUserId && (
                    <span className="banlist-subject-fields__label-resolved">
                        {resolvedName ? (
                            <WarcraftIIIText ignoreTags={["|n"]}>{resolvedName}</WarcraftIIIText>
                        ) : (
                            <UserIdLabel userId={numericUserId} />
                        )}
                    </span>
                )}
            </label>
            <Search
                className="banlist-user-search"
                input={{ fluid: true, disabled, id: `${radioGroupName}-userId-input` }}
                loading={searchLoading}
                minCharacters={1}
                noResultsMessage={t("banlistEntryFormUserIdNoResults")}
                onResultSelect={(_, data) =>
                    handleUserSelect(data.result as NicknameResultData)
                }
                onSearchChange={(_, data) => {
                    setSelectedHint(null);
                    subject.setUserId(data.value || "");
                }}
                resultRenderer={renderNicknameResult}
                results={results}
                showNoResults={isNicknameQuery && !searchLoading}
                value={subject.userId}
            />
        </Form.Field>
    );

    return (
        <div className="banlist-subject-fields">
            <Form.Group className="banlist-subject-fields__mode" inline>
                <Form.Radio
                    checked={isUserId}
                    disabled={disabled}
                    id={`${radioGroupName}-userId`}
                    label={t("banlistEntryFormByConnectorAccount")}
                    name={radioGroupName}
                    onChange={() => subject.setSubjectMode("userId")}
                    value="userId"
                />
                <Form.Radio
                    checked={isNickname}
                    disabled={disabled}
                    id={`${radioGroupName}-nickname`}
                    label={t("banlistEntryFormByNickname")}
                    name={radioGroupName}
                    onChange={() => subject.setSubjectMode("nickname")}
                    value="nickname"
                />
                <Form.Radio
                    checked={isPvpgn}
                    disabled={disabled}
                    id={`${radioGroupName}-pvpgn`}
                    label={t("banlistEntryFormByPvpgn")}
                    name={radioGroupName}
                    onChange={() => subject.setSubjectMode("pvpgn")}
                    value="pvpgn"
                />
            </Form.Group>

            {isPvpgn ? (
                <Form.Group widths="equal">
                    <Form.Input
                        disabled={disabled}
                        id={`${radioGroupName}-pvpgn-name`}
                        label={t("banlistEntryFormNicknameLabel")}
                        onChange={(_, data) => subject.setPvpgnName(data.value)}
                        value={subject.pvpgnName}
                    />
                    <Form.Dropdown
                        clearable={clearableRealm}
                        disabled={disabled}
                        error={isLegacyRealm}
                        label={t("banlistEntryFormServerLabel")}
                        onChange={(_, data) => subject.setPvpgnRealm(String(data.value ?? ""))}
                        options={realmOptions}
                        placeholder={t("gamePlatformPlaceholder")}
                        selection
                        value={subject.pvpgnRealm}
                    />
                </Form.Group>
            ) : isNickname ? (
                <>
                    <Form.Input
                        disabled={disabled}
                        id={`${radioGroupName}-nickname-input`}
                        label={t("banlistEntryFormNicknameLabel")}
                        onChange={(_, data) => subject.setPvpgnName(data.value)}
                        value={subject.pvpgnName}
                    />
                    <div className="banlist-subject-fields__hint">
                        {t("banlistEntryFormByNicknameHint")}
                    </div>
                </>
            ) : showConnectorNicknameField ? (
                <Form.Group widths="equal">
                    {connectorAccountField}
                    <Form.Input
                        disabled={disabled}
                        id={`${radioGroupName}-connector-nickname`}
                        label={t("banlistCheckConnectorNicknameLabel")}
                        onChange={(_, data) => subject.setPvpgnName(data.value)}
                        placeholder={t("banlistCheckConnectorNicknamePlaceholder")}
                        value={subject.pvpgnName}
                    />
                </Form.Group>
            ) : (
                connectorAccountField
            )}

            <Divider horizontal>{t("banlistEntryFormAdditional")}</Divider>

            <Form.Group widths="equal">
                <Form.Input
                    label={ipLabel}
                    onChange={(_, data) => subject.setIpCidr(data.value)}
                    placeholder={ipPlaceholder}
                    value={subject.ipCidr}
                />
                <Form.Input
                    label="Hardware ID"
                    onChange={(_, data) => subject.setHardwareId(data.value)}
                    placeholder="HWID-xxxx"
                    value={subject.hardwareId}
                />
            </Form.Group>
        </div>
    );
}

export default BanlistSubjectFields;
