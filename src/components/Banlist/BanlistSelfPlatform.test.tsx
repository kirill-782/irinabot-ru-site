import "@testing-library/jest-dom";
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Form } from "semantic-ui-react";
import {
    AppRuntimeSettingsContext,
    AppRuntimeSettingsContextType,
    CacheContext,
    RestContext,
    RestContextType,
    WebsocketContext,
    WebsocketContextType,
} from "../../context";
import { useBanlistSubject } from "../../hooks/useBanlistSubject";
import { LanguageData, LanguageRepositoryKeys } from "../../localization/Lang";
import { BanlistSubjectOutWeb } from "../../models/rest/Banlist";
import { BanlistService } from "../../services/BanlistService";
import { DEFAULT_GAME_PLATFORMS } from "../../utils/GamePlatforms";
import BnetsSection from "../ConfigSettings/BnetsSection";
import BanlistCheckTab from "./BanlistCheckTab";
import BanlistEntryDetailsModal from "./BanlistEntryDetailsModal";
import BanlistSubjectFields from "./BanlistSubjectFields";
import BanlistSubjectLabel from "./BanlistSubjectLabel";

const getString = (id: LanguageRepositoryKeys, options?: Record<string, any>): string => {
    let result: string = LanguageData[id];
    if (options && result) {
        Object.entries(options).forEach(([key, value]) => {
            result = result.replaceAll(`{${key}}`, String(value ?? ""));
        });
    }
    return result;
};

interface TestProvidersProps {
    children: React.ReactNode;
    checkBan?: jest.Mock;
    getEntry?: jest.Mock;
}

function TestProviders({ children, checkBan, getEntry }: TestProvidersProps) {
    const runtimeContext = {
        language: {
            languageRepository: LanguageData,
            getString,
        },
    } as AppRuntimeSettingsContextType;

    const cacheContext = {
        cachedGamePlatforms: DEFAULT_GAME_PLATFORMS,
        cacheGamePlatforms: jest.fn(),
        cachedConnectorIds: {},
        cacheConnectorIdsDispatcher: jest.fn(),
    } as unknown as React.ContextType<typeof CacheContext>;

    const restContext = {
        banlistApi: {
            checkBan: checkBan ?? jest.fn(),
            getEntry: getEntry ?? jest.fn(),
        },
        userNicknameApi: {
            searchNicknames: jest.fn().mockResolvedValue([]),
        },
    } as unknown as RestContextType;

    const websocketContext = {
        ghostSocket: {
            isConnected: jest.fn().mockReturnValue(false),
            send: jest.fn(),
        },
        isGHostSocketConnected: false,
    } as unknown as WebsocketContextType;

    return (
        <AppRuntimeSettingsContext.Provider value={runtimeContext}>
            <WebsocketContext.Provider value={websocketContext}>
                <CacheContext.Provider value={cacheContext}>
                    <RestContext.Provider value={restContext}>{children}</RestContext.Provider>
                </CacheContext.Provider>
            </WebsocketContext.Provider>
        </AppRuntimeSettingsContext.Provider>
    );
}

function SubjectHarness(props: {
    initialSubject?: BanlistSubjectOutWeb | null;
    disabled?: boolean;
    onBuild?: (built: ReturnType<ReturnType<typeof useBanlistSubject>["buildSubject"]>) => void;
    onValidate?: (error: string | null) => void;
}) {
    const subject = useBanlistSubject(props.initialSubject);

    return (
        <Form>
            <BanlistSubjectFields disabled={props.disabled} subject={subject} />
            <button
                onClick={() => {
                    props.onValidate?.(subject.validate());
                    props.onBuild?.(subject.buildSubject());
                }}
                type="button"
            >
                Inspect
            </button>
        </Form>
    );
}

describe("Banlist self_platform (ban by nickname) UI", () => {
    test("BanlistSubjectLabel renders human-readable nickname label and tooltip without self_platform", () => {
        render(
            <TestProviders>
                <BanlistSubjectLabel
                    subject={{ matchPvpgnRealm: "self_platform", matchPvpgnName: "BadNick" }}
                />
            </TestProviders>
        );

        const label = screen.getByText("По нику: BadNick");
        expect(label).toBeInTheDocument();
        expect(label).toHaveAttribute("title", LanguageData.banlistSubjectByNicknameTitle);
        expect(document.body.textContent).not.toContain("self_platform");
        expect(document.body.textContent).not.toContain(LanguageData.gamePlatformSelfPlatform);
    });

    test("BanlistEntryDetailsModal renders self_platform entry as ban by nickname without technical codes", async () => {
        const getEntry = jest.fn().mockResolvedValue({
            id: 77,
            enabled: true,
            action: "ENTER_GAME_RESTRICTION",
            subject: {
                id: 10,
                matchPvpgnRealm: "self_platform",
                matchPvpgnName: "BadNick",
            },
        });

        render(
            <TestProviders getEntry={getEntry}>
                <BanlistEntryDetailsModal
                    banlistApi={{ getEntry } as unknown as BanlistService}
                    banlistId={1}
                    entryId={77}
                    onClose={jest.fn()}
                    open
                />
            </TestProviders>
        );

        await waitFor(() => {
            expect(screen.getByText("По нику: BadNick")).toBeInTheDocument();
        });

        expect(screen.getByText(LanguageData.banlistEntryDetailsByNicknameLabel)).toBeInTheDocument();
        expect(screen.getAllByText(/BadNick/).length).toBeGreaterThanOrEqual(2);
        expect(screen.getByText(`(${LanguageData.banlistEntryDetailsByNicknameHint})`)).toBeInTheDocument();
        expect(document.body.textContent).not.toContain("self_platform");
        expect(document.body.textContent).not.toContain(LanguageData.gamePlatformSelfPlatform);
        expect(document.body.textContent).not.toContain("PvPGN");
    });

    test("BanlistSubjectFields supports creating and editing ban by nickname while hiding self_platform in PvPGN dropdown", () => {
        const onBuild = jest.fn();
        const onValidate = jest.fn();

        render(
            <TestProviders>
                <SubjectHarness onBuild={onBuild} onValidate={onValidate} />
            </TestProviders>
        );

        // Switch to "По нику (коннектор)"
        fireEvent.click(screen.getByLabelText(LanguageData.banlistEntryFormByNickname));
        expect(screen.getByText(LanguageData.banlistEntryFormByNicknameHint)).toBeInTheDocument();

        // Empty nickname fails validation
        fireEvent.click(screen.getByRole("button", { name: "Inspect" }));
        expect(onValidate).toHaveBeenLastCalledWith(LanguageData.banlistEntryFormNicknameRequired);

        // Entering nickname produces matchPvpgnRealm = "self_platform" + matchPvpgnName
        const nickInput = screen.getByLabelText(LanguageData.banlistEntryFormNicknameLabel);
        fireEvent.change(nickInput, { target: { value: "BadNick" } });
        fireEvent.click(screen.getByRole("button", { name: "Inspect" }));

        expect(onValidate).toHaveBeenLastCalledWith(null);
        expect(onBuild).toHaveBeenLastCalledWith({
            matchUserId: null,
            matchPvpgnRealm: "self_platform",
            matchPvpgnName: "BadNick",
            matchIpCidr: null,
            matchHardwareId: null,
        });

        // Switch to PvPGN mode: self_platform must NOT appear in server dropdown
        fireEvent.click(screen.getByLabelText(LanguageData.banlistEntryFormByPvpgn));
        expect(screen.getByText("iCCup")).toBeInTheDocument();
        expect(screen.queryByText("self_platform")).not.toBeInTheDocument();
        expect(screen.queryByText(LanguageData.gamePlatformSelfPlatform)).not.toBeInTheDocument();
    });

    test("BanlistSubjectFields initializes edit mode for existing self_platform subject without exposing technical code", () => {
        render(
            <TestProviders>
                <SubjectHarness
                    disabled
                    initialSubject={{
                        id: 5,
                        matchPvpgnRealm: "self_platform",
                        matchPvpgnName: "ExistingNick",
                    }}
                />
            </TestProviders>
        );

        const nickRadio = screen.getByLabelText(
            LanguageData.banlistEntryFormByNickname
        ) as HTMLInputElement;
        expect(nickRadio.checked).toBe(true);
        expect(nickRadio.disabled).toBe(true);
        expect(screen.getByDisplayValue("ExistingNick")).toBeInTheDocument();
        expect(document.body.textContent).not.toContain("self_platform");
    });

    test("BanlistCheckTab checks by nickname alone and simultaneously with userId", async () => {
        const checkBan = jest.fn().mockResolvedValue({
            restrictions: [
                {
                    id: 99,
                    action: "ENTER_GAME_RESTRICTION",
                    reason: "Spam",
                    subject: {
                        matchPvpgnRealm: "self_platform",
                        matchPvpgnName: "BadNick",
                    },
                },
            ],
        });

        render(
            <TestProviders checkBan={checkBan}>
                <BanlistCheckTab banlistId={5} />
            </TestProviders>
        );

        // 1) Combined check: userId + connector nickname simultaneously in default mode
        const searchInput = screen.getByLabelText(LanguageData.banlistEntryFormNicknameLabel);
        fireEvent.change(searchInput, { target: { value: "12345" } });
        const optionalNickInput = screen.getByLabelText(
            LanguageData.banlistCheckConnectorNicknameLabel
        );
        fireEvent.change(optionalNickInput, { target: { value: "BadNick" } });

        fireEvent.click(screen.getByRole("button", { name: LanguageData.banlistCheckButton }));

        await waitFor(() => {
            expect(checkBan).toHaveBeenCalledWith(5, {
                userId: "12345",
                pvpgnRealm: "self_platform",
                pvpgnName: "BadNick",
                ip: null,
                hardwareId: null,
            });
        });

        expect(screen.getByText("По нику: BadNick")).toBeInTheDocument();
        expect(document.body.textContent).not.toContain("self_platform");

        // 2) Standalone check by nickname ("По нику (коннектор)" mode)
        checkBan.mockClear();
        fireEvent.click(screen.getByLabelText(LanguageData.banlistEntryFormByNickname));
        fireEvent.click(screen.getByRole("button", { name: LanguageData.banlistCheckButton }));

        await waitFor(() => {
            expect(checkBan).toHaveBeenCalledWith(5, {
                userId: null,
                pvpgnRealm: "self_platform",
                pvpgnName: "BadNick",
                ip: null,
                hardwareId: null,
            });
        });
    });

    test("BnetsSection (host presets) keeps self_platform hidden in realm selector", () => {
        render(
            <TestProviders>
                <BnetsSection
                    bnets={{
                        accounts: [{ realmTag: "iccup", refreshInterval: 60, priorityAccount: "" }],
                    }}
                    onBnetsChange={jest.fn()}
                />
            </TestProviders>
        );

        expect(screen.getAllByText("iCCup").length).toBeGreaterThan(0);
        expect(screen.getByText("RuBattle.Net")).toBeInTheDocument();
        expect(screen.queryByText("self_platform")).not.toBeInTheDocument();
        expect(screen.queryByText(LanguageData.gamePlatformSelfPlatform)).not.toBeInTheDocument();
        expect(screen.queryByText(LanguageData.banlistEntryFormByNickname)).not.toBeInTheDocument();
    });
});
