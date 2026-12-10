import React, { useContext, useMemo } from "react";
import { Divider, Form } from "semantic-ui-react";
import { AppRuntimeSettingsContext } from "../../context";
import { UseBanlistSubjectResult } from "../../hooks/useBanlistSubject";
import { useGamePlatforms } from "../../hooks/useGamePlatforms";
import { buildGamePlatformOptions, isKnownGamePlatform } from "../../utils/GamePlatforms";

interface BanlistSubjectFieldsProps {
    subject: UseBanlistSubjectResult;
    // в режиме редактирования сам субъект (userId/pvpgn) менять нельзя; IP/HWID
    // остаются доступными — они правятся отдельным патчем субъекта
    disabled?: boolean;
    // имя radio-группы (уникальное в пределах страницы)
    radioName?: string;
}

// Поля субъекта банлиста: режим userId/pvpgn + ник/realm и доп. IP/HWID.
// Рендерится внутри <Form>. Состояние держит useBanlistSubject.
function BanlistSubjectFields(props: BanlistSubjectFieldsProps) {
    const { subject, disabled, radioName = "subjectMode" } = props;

    const { language } = useContext(AppRuntimeSettingsContext);
    const t = language.getString;
    const platforms = useGamePlatforms();

    const realmOptions = useMemo(
        () => buildGamePlatformOptions(platforms, t, subject.pvpgnRealm),
        [platforms, t, subject.pvpgnRealm]
    );

    const pvpgnDisabled = Boolean(disabled) || subject.subjectMode !== "pvpgn";
    const isLegacyRealm =
        subject.subjectMode === "pvpgn" &&
        Boolean(subject.pvpgnRealm.trim()) &&
        !isKnownGamePlatform(subject.pvpgnRealm, platforms);

    return (
        <>
            <Form.Group inline>
                <Form.Radio
                    checked={subject.subjectMode === "userId"}
                    disabled={disabled}
                    label={t("banlistEntryFormByUserId")}
                    name={radioName}
                    onChange={() => subject.setSubjectMode("userId")}
                />
                <Form.Radio
                    checked={subject.subjectMode === "pvpgn"}
                    disabled={disabled}
                    label={t("banlistEntryFormByPvpgn")}
                    name={radioName}
                    onChange={() => subject.setSubjectMode("pvpgn")}
                />
            </Form.Group>

            <Form.Group widths="equal">
                <Form.Input
                    disabled={disabled || subject.subjectMode !== "userId"}
                    label="userId"
                    onChange={(_, data) => subject.setUserId(data.value)}
                    placeholder="u-8f2a-9001"
                    value={subject.userId}
                />
                <Form.Dropdown
                    disabled={pvpgnDisabled}
                    error={isLegacyRealm}
                    label="pvpgnRealm"
                    onChange={(_, data) => subject.setPvpgnRealm(String(data.value ?? ""))}
                    options={realmOptions}
                    placeholder={t("gamePlatformPlaceholder")}
                    selection
                    value={subject.pvpgnRealm}
                />
                <Form.Input
                    disabled={disabled || subject.subjectMode !== "pvpgn"}
                    label="pvpgnName"
                    onChange={(_, data) => subject.setPvpgnName(data.value)}
                    placeholder="nickname"
                    value={subject.pvpgnName}
                />
            </Form.Group>

            <Divider horizontal>{t("banlistEntryFormAdditional")}</Divider>

            <Form.Group widths="equal">
                <Form.Input
                    label="IP (CIDR)"
                    onChange={(_, data) => subject.setIpCidr(data.value)}
                    placeholder="10.0.0.0/24"
                    value={subject.ipCidr}
                />
                <Form.Input
                    label="Hardware ID"
                    onChange={(_, data) => subject.setHardwareId(data.value)}
                    placeholder="HWID-xxxx"
                    value={subject.hardwareId}
                />
            </Form.Group>
        </>
    );
}

export default BanlistSubjectFields;
