import {
    buildBanlistCheckForm,
    buildBanlistSubjectInput,
    getBanlistSubjectMode,
} from "../hooks/useBanlistSubject";
import { LanguageData, LanguageRepositoryKeys } from "../localization/Lang";
import { isBanByNicknameSubject, subjectString } from "./BanlistUtils";

const t = (id: LanguageRepositoryKeys, options?: Record<string, any>) => {
    let result: string = LanguageData[id];
    if (options && result) {
        Object.entries(options).forEach(([k, v]) => {
            result = result.replaceAll(`{${k}}`, String(v ?? ""));
        });
    }
    return result;
};

describe("BanlistUtils self_platform (ban by nickname)", () => {
    test("isBanByNicknameSubject distinguishes self_platform nickname bans from other subjects", () => {
        expect(
            isBanByNicknameSubject({ matchPvpgnRealm: "self_platform", matchPvpgnName: "BadNick" })
        ).toBe(true);
        expect(
            isBanByNicknameSubject({ matchPvpgnRealm: " SELF_PLATFORM ", matchPvpgnName: "BadNick" })
        ).toBe(true);
        expect(isBanByNicknameSubject({ matchUserId: "12345" })).toBe(false);
        expect(
            isBanByNicknameSubject({
                matchUserId: "12345",
                matchPvpgnRealm: "self_platform",
                matchPvpgnName: "BadNick",
            })
        ).toBe(false);
        expect(
            isBanByNicknameSubject({ matchPvpgnRealm: "iccup", matchPvpgnName: "BadNick" })
        ).toBe(false);
        expect(isBanByNicknameSubject(null)).toBe(false);
    });

    test("subjectString renders ban by nickname without exposing self_platform", () => {
        expect(
            subjectString({ matchPvpgnRealm: "self_platform", matchPvpgnName: "BadNick" }, t)
        ).toBe("По нику: BadNick");
        expect(
            subjectString({ matchPvpgnRealm: "self_platform", matchPvpgnName: null }, t)
        ).toBe("По нику: ?");
        expect(subjectString({ matchUserId: "42" }, t)).toBe("userId: 42");
        expect(
            subjectString({ matchPvpgnRealm: "iccup", matchPvpgnName: "Player1" }, t)
        ).toBe("iCCup / Player1");
        expect(subjectString({ matchIpCidr: "10.0.0.1/32" }, t)).toBe("ip: 10.0.0.1/32");
        expect(subjectString({ matchHardwareId: "HWID-1" }, t)).toBe("hwid: HWID-1");
        expect(subjectString(null, t)).toBe("—");
    });
});

describe("useBanlistSubject pure helpers", () => {
    test("getBanlistSubjectMode maps subjects to userId, nickname, or pvpgn", () => {
        expect(getBanlistSubjectMode(undefined)).toBe("userId");
        expect(getBanlistSubjectMode({ matchUserId: "123" })).toBe("userId");
        expect(
            getBanlistSubjectMode({ matchPvpgnRealm: "self_platform", matchPvpgnName: "BadNick" })
        ).toBe("nickname");
        expect(
            getBanlistSubjectMode({ matchPvpgnRealm: "SELF_PLATFORM", matchPvpgnName: "BadNick" })
        ).toBe("nickname");
        expect(
            getBanlistSubjectMode({ matchPvpgnRealm: "iccup", matchPvpgnName: "Player1" })
        ).toBe("pvpgn");
    });

    test("buildBanlistSubjectInput enforces mutual exclusion and emits self_platform in nickname mode", () => {
        expect(
            buildBanlistSubjectInput({
                subjectMode: "userId",
                userId: " 42 ",
                pvpgnRealm: "iccup",
                pvpgnName: "Ignored",
                ipCidr: " 10.0.0.0/24 ",
                hardwareId: " HWID-1 ",
            })
        ).toEqual({
            matchUserId: "42",
            matchPvpgnRealm: null,
            matchPvpgnName: null,
            matchIpCidr: "10.0.0.0/24",
            matchHardwareId: "HWID-1",
        });

        expect(
            buildBanlistSubjectInput({
                subjectMode: "nickname",
                userId: "42",
                pvpgnRealm: "iccup",
                pvpgnName: " BadNick ",
                ipCidr: "",
                hardwareId: "",
            })
        ).toEqual({
            matchUserId: null,
            matchPvpgnRealm: "self_platform",
            matchPvpgnName: "BadNick",
            matchIpCidr: null,
            matchHardwareId: null,
        });

        expect(
            buildBanlistSubjectInput({
                subjectMode: "nickname",
                userId: "",
                pvpgnRealm: "",
                pvpgnName: "   ",
                ipCidr: "10.0.0.5",
                hardwareId: "",
            })
        ).toEqual({
            matchUserId: null,
            matchPvpgnRealm: null,
            matchPvpgnName: null,
            matchIpCidr: "10.0.0.5",
            matchHardwareId: null,
        });

        expect(
            buildBanlistSubjectInput({
                subjectMode: "pvpgn",
                userId: "42",
                pvpgnRealm: " rubattle_net ",
                pvpgnName: " Player1 ",
                ipCidr: "",
                hardwareId: "",
            })
        ).toEqual({
            matchUserId: null,
            matchPvpgnRealm: "rubattle_net",
            matchPvpgnName: "Player1",
            matchIpCidr: null,
            matchHardwareId: null,
        });
    });

    test("buildBanlistCheckForm supports userId alone, nickname alone, combined userId + self_platform, and pvpgn", () => {
        expect(
            buildBanlistCheckForm({
                subjectMode: "userId",
                userId: " 42 ",
                pvpgnRealm: "",
                pvpgnName: "",
                ipCidr: "",
                hardwareId: "",
            })
        ).toEqual({
            userId: "42",
            pvpgnRealm: "",
            pvpgnName: "",
            ip: "",
            hardwareId: "",
        });

        expect(
            buildBanlistCheckForm({
                subjectMode: "userId",
                userId: " 42 ",
                pvpgnRealm: "",
                pvpgnName: " BadNick ",
                ipCidr: " 10.0.0.5 ",
                hardwareId: "",
            })
        ).toEqual({
            userId: "42",
            pvpgnRealm: "self_platform",
            pvpgnName: "BadNick",
            ip: "10.0.0.5",
            hardwareId: "",
        });

        expect(
            buildBanlistCheckForm({
                subjectMode: "nickname",
                userId: "42",
                pvpgnRealm: "iccup",
                pvpgnName: " BadNick ",
                ipCidr: "",
                hardwareId: "",
            })
        ).toEqual({
            userId: "",
            pvpgnRealm: "self_platform",
            pvpgnName: "BadNick",
            ip: "",
            hardwareId: "",
        });

        expect(
            buildBanlistCheckForm({
                subjectMode: "pvpgn",
                userId: "42",
                pvpgnRealm: " iccup ",
                pvpgnName: " Player1 ",
                ipCidr: "",
                hardwareId: " HWID-7 ",
            })
        ).toEqual({
            userId: "",
            pvpgnRealm: "iccup",
            pvpgnName: "Player1",
            ip: "",
            hardwareId: "HWID-7",
        });
    });
});
