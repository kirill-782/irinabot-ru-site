import React, { useContext } from "react";
import { AppRuntimeSettingsContext } from "../../context";
import { BanlistSubjectOutWeb } from "../../models/rest/Banlist";
import { subjectString } from "../../utils/BanlistUtils";
import { isSelfPlatform } from "../../utils/GamePlatforms";
import UserIdLabel from "../AdminList/UserIdLabel";

interface BanlistSubjectLabelProps {
    subject?: BanlistSubjectOutWeb | null;
}

/**
 * Субъект записи бана в компактном виде для таблицы.
 * Когда субъект — это userId, показываем резолвнутый ник (UserIdLabel → ConnectorId)
 * вместо сырого «userId: 12345». Сам ник предзагружается батчем через
 * useResolveConnectorIds на уровне списка, поэтому здесь только отображение.
 * Остальные виды субъекта (PvPGN, IP, HWID) выводим через subjectString (с человекочитаемой платформой).
 */
function BanlistSubjectLabel({ subject }: BanlistSubjectLabelProps) {
    const { language } = useContext(AppRuntimeSettingsContext);
    const t = language.getString;

    if (subject?.matchUserId) {
        return (
            <code className="subject">
                <UserIdLabel userId={subject.matchUserId} />
            </code>
        );
    }

    const rawRealm = subject?.matchPvpgnRealm || undefined;
    const title = isSelfPlatform(rawRealm) ? t("banlistSubjectByNicknameTitle") : rawRealm;

    return (
        <code className="subject" title={title}>
            {subjectString(subject, t)}
        </code>
    );
}

export default BanlistSubjectLabel;
