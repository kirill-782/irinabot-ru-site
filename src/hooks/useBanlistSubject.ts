import { useContext, useState } from "react";
import { AppRuntimeSettingsContext } from "../context";
import { BanlistSubjectInWeb, BanlistSubjectOutWeb } from "../models/rest/Banlist";
import { isSelfPlatform, SELF_PLATFORM_CODE } from "../utils/GamePlatforms";
import { BanlistCheckForm } from "./useBanlistCheck";

export type BanlistSubjectMode = "userId" | "nickname" | "pvpgn";

export interface BanlistSubjectDraft {
    subjectMode: BanlistSubjectMode;
    userId: string;
    pvpgnRealm: string;
    pvpgnName: string;
    ipCidr: string;
    hardwareId: string;
}

export interface UseBanlistSubjectResult extends BanlistSubjectDraft {
    setSubjectMode: (mode: BanlistSubjectMode) => void;
    setUserId: (value: string) => void;
    setPvpgnRealm: (value: string) => void;
    setPvpgnName: (value: string) => void;
    setIpCidr: (value: string) => void;
    setHardwareId: (value: string) => void;
    // сбросить поля под указанный субъект (или пусто) — например, при открытии модалки
    reset: (subject?: BanlistSubjectOutWeb | null) => void;
    // проверка для создания: нужен userId, ник (self_platform) либо realm+name; null — всё ок
    validate: () => string | null;
    buildSubject: () => BanlistSubjectInWeb;
    // сборка формы для POST /check: допускает одновременную передачу userId и (self_platform + ник)
    buildCheckForm: () => BanlistCheckForm;
}

export const getBanlistSubjectMode = (
    subject?: BanlistSubjectOutWeb | null
): BanlistSubjectMode => {
    if (!subject || subject.matchUserId) return "userId";
    if (isSelfPlatform(subject.matchPvpgnRealm)) return "nickname";
    if (subject.matchPvpgnRealm || subject.matchPvpgnName) return "pvpgn";
    return "userId";
};

const initialRealmFor = (subject?: BanlistSubjectOutWeb | null): string => {
    const realm = subject?.matchPvpgnRealm || "";
    return isSelfPlatform(realm) ? "" : realm;
};

export const buildBanlistSubjectInput = (state: BanlistSubjectDraft): BanlistSubjectInWeb => {
    const trimmedName = state.pvpgnName.trim();

    return {
        matchUserId: state.subjectMode === "userId" ? state.userId.trim() || null : null,
        matchPvpgnRealm:
            state.subjectMode === "nickname"
                ? trimmedName
                    ? SELF_PLATFORM_CODE
                    : null
                : state.subjectMode === "pvpgn"
                ? state.pvpgnRealm.trim() || null
                : null,
        matchPvpgnName:
            state.subjectMode === "nickname" || state.subjectMode === "pvpgn"
                ? trimmedName || null
                : null,
        matchIpCidr: state.ipCidr.trim() || null,
        matchHardwareId: state.hardwareId.trim() || null,
    };
};

export const buildBanlistCheckForm = (state: BanlistSubjectDraft): BanlistCheckForm => {
    const trimmedName = state.pvpgnName.trim();

    if (state.subjectMode === "userId") {
        return {
            userId: state.userId.trim(),
            pvpgnRealm: trimmedName ? SELF_PLATFORM_CODE : "",
            pvpgnName: trimmedName,
            ip: state.ipCidr.trim(),
            hardwareId: state.hardwareId.trim(),
        };
    }

    if (state.subjectMode === "nickname") {
        return {
            userId: "",
            pvpgnRealm: trimmedName ? SELF_PLATFORM_CODE : "",
            pvpgnName: trimmedName,
            ip: state.ipCidr.trim(),
            hardwareId: state.hardwareId.trim(),
        };
    }

    return {
        userId: "",
        pvpgnRealm: state.pvpgnRealm.trim(),
        pvpgnName: trimmedName,
        ip: state.ipCidr.trim(),
        hardwareId: state.hardwareId.trim(),
    };
};

// Состояние субъекта банлиста (userId / бан по нику self_platform / pvpgn + IP / HWID)
// с валидацией и сборкой тела запроса. Общий для формы записи, модалки нарушения и проверки.
export const useBanlistSubject = (
    initialSubject?: BanlistSubjectOutWeb | null
): UseBanlistSubjectResult => {
    const { language } = useContext(AppRuntimeSettingsContext);
    const t = language.getString;

    const [subjectMode, setSubjectMode] = useState<BanlistSubjectMode>(
        getBanlistSubjectMode(initialSubject)
    );
    const [userId, setUserId] = useState(initialSubject?.matchUserId || "");
    const [pvpgnRealm, setPvpgnRealm] = useState(initialRealmFor(initialSubject));
    const [pvpgnName, setPvpgnName] = useState(initialSubject?.matchPvpgnName || "");
    const [ipCidr, setIpCidr] = useState(initialSubject?.matchIpCidr || "");
    const [hardwareId, setHardwareId] = useState(initialSubject?.matchHardwareId || "");

    const reset = (subject?: BanlistSubjectOutWeb | null) => {
        setSubjectMode(getBanlistSubjectMode(subject));
        setUserId(subject?.matchUserId || "");
        setPvpgnRealm(initialRealmFor(subject));
        setPvpgnName(subject?.matchPvpgnName || "");
        setIpCidr(subject?.matchIpCidr || "");
        setHardwareId(subject?.matchHardwareId || "");
    };

    const validate = (): string | null => {
        if (subjectMode === "userId") {
            if (!userId.trim()) return t("banlistEntryFormUserIdRequired");
        } else if (subjectMode === "nickname") {
            if (!pvpgnName.trim()) return t("banlistEntryFormNicknameRequired");
        } else if (!pvpgnRealm.trim() || !pvpgnName.trim()) {
            return t("banlistEntryFormPvpgnRequired");
        }
        return null;
    };

    const draft: BanlistSubjectDraft = {
        subjectMode,
        userId,
        pvpgnRealm,
        pvpgnName,
        ipCidr,
        hardwareId,
    };

    const buildSubject = (): BanlistSubjectInWeb => buildBanlistSubjectInput(draft);

    const buildCheckForm = (): BanlistCheckForm => buildBanlistCheckForm(draft);

    return {
        subjectMode,
        setSubjectMode,
        userId,
        setUserId,
        pvpgnRealm,
        setPvpgnRealm,
        pvpgnName,
        setPvpgnName,
        ipCidr,
        setIpCidr,
        hardwareId,
        setHardwareId,
        reset,
        validate,
        buildSubject,
        buildCheckForm,
    };
};
