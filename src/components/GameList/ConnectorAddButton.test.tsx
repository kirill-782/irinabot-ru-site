import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "@kokomi/react-semantic-toasts";
import {
    AppRuntimeSettingsContext,
    AppRuntimeSettingsContextType,
    AuthContext,
    AuthContextType,
    RestContext,
    RestContextType,
    WebsocketContext,
    WebsocketContextType,
} from "../../context";
import { LanguageData } from "../../localization/Lang";
import { GameListGame, GameListGameFlags } from "../../models/websocket/ServerGameList";
import { EXTERNAL_GAME_CONNECTOR_REQUIRED_ERROR_TYPE } from "../../utils/ApiUtils";
import ConnectorAddButton from "./ConnectorAddButton";

jest.mock("@kokomi/react-semantic-toasts", () => ({
    toast: jest.fn(),
}));

const mockedToast = toast as jest.Mock;

const createRestGame = (options: { id?: number; hasPassword?: boolean } = {}): GameListGame => {
    const id = options.id ?? 123;
    const flags = options.hasPassword ? 2 : 0;

    return {
        name: "External Game",
        gameFlags: new GameListGameFlags(flags),
        gameVersion: "1.26a",
        mapId: 1,
        gamePosition: 0,
        gameCounter: -id,
        gameTicks: 0,
        creatorID: 0,
        iccupHost: "",
        maxPlayers: 10,
        orderID: 1,
        players: [],
        restGame: {
            id,
            ownerBotName: "external-bot",
        },
    };
};

const renderButton = (game: GameListGame, getGame: jest.Mock) => {
    const settingsContext = {
        language: { languageRepository: LanguageData },
        linkCopyMode: { copy: false, setCopy: jest.fn() },
    } as unknown as AppRuntimeSettingsContextType;

    const authContext = {
        auth: {
            currentAuth: { connectorId: 1 },
        },
        dispatchAuth: jest.fn(),
    } as unknown as AuthContextType;

    const restContext = {
        gameApi: { getGame },
    } as unknown as RestContextType;

    const wsContext = {
        ghostSocket: { send: jest.fn() },
        connectorSocket: { send: jest.fn() },
    } as unknown as WebsocketContextType;

    return render(
        <WebsocketContext.Provider value={wsContext}>
            <AuthContext.Provider value={authContext}>
                <AppRuntimeSettingsContext.Provider value={settingsContext}>
                    <RestContext.Provider value={restContext}>
                        <ConnectorAddButton game={game} />
                    </RestContext.Provider>
                </AppRuntimeSettingsContext.Provider>
            </AuthContext.Provider>
        </WebsocketContext.Provider>
    );
};

describe("ConnectorAddButton", () => {
    beforeEach(() => {
        mockedToast.mockClear();
        (window as unknown as { ym?: jest.Mock }).ym = jest.fn();
        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("shows OBT connector warning toast on external-game-connector-required 403", async () => {
        const getGame = jest.fn().mockRejectedValue({
            response: {
                status: 403,
                data: {
                    type: EXTERNAL_GAME_CONNECTOR_REQUIRED_ERROR_TYPE,
                    title: "OBT connector required",
                    status: 403,
                    detail: "External games require VIP or OBT connector",
                },
            },
        });

        renderButton(createRestGame({ id: 77 }), getGame);
        fireEvent.click(screen.getByRole("button"));

        await waitFor(() => {
            expect(mockedToast).toHaveBeenCalledTimes(1);
        });

        expect(getGame).toHaveBeenCalledWith(77, undefined);
        expect(mockedToast).toHaveBeenCalledWith({
            title: LanguageData.connectorAddButtonRestErrorExternalConnectorRequiredTitle,
            description: LanguageData.connectorAddButtonRestErrorExternalConnectorRequired,
            icon: "warning sign",
            color: "orange",
            time: 15000,
        });
    });

    test("closes password modal and shows OBT connector warning toast for password-protected external game", async () => {
        const getGame = jest.fn().mockRejectedValue({
            response: {
                status: 403,
                data: {
                    type: EXTERNAL_GAME_CONNECTOR_REQUIRED_ERROR_TYPE,
                    title: "OBT connector required",
                    status: 403,
                    detail: "External games require VIP or OBT connector",
                },
            },
        });

        renderButton(createRestGame({ id: 88, hasPassword: true }), getGame);
        fireEvent.click(screen.getByRole("button"));

        const passwordInput = await screen.findByRole("textbox");
        fireEvent.change(passwordInput, { target: { value: "secret" } });
        fireEvent.click(screen.getByRole("button", { name: LanguageData.connectorAddButtonEnter }));

        await waitFor(() => {
            expect(mockedToast).toHaveBeenCalledTimes(1);
        });

        expect(getGame).toHaveBeenCalledWith(88, "secret");
        expect(screen.queryByText(LanguageData.connectorAddButtonEnterClosedGame)).toBeNull();
        expect(mockedToast).toHaveBeenCalledWith({
            title: LanguageData.connectorAddButtonRestErrorExternalConnectorRequiredTitle,
            description: LanguageData.connectorAddButtonRestErrorExternalConnectorRequired,
            icon: "warning sign",
            color: "orange",
            time: 15000,
        });
    });

    test("keeps generic 403 forbidden error toast for wrong password", async () => {
        const getGame = jest.fn().mockRejectedValue({
            response: {
                status: 403,
                data: {
                    title: "Forbidden",
                    status: 403,
                },
            },
        });

        renderButton(createRestGame({ id: 99 }), getGame);
        fireEvent.click(screen.getByRole("button"));

        await waitFor(() => {
            expect(mockedToast).toHaveBeenCalledTimes(1);
        });

        expect(mockedToast).toHaveBeenCalledWith({
            title: LanguageData.connectorAddButtonRestErrorTitle,
            description: LanguageData.connectorAddButtonRestErrorForbidden,
            icon: "x",
            color: "red",
            time: 15000,
        });
    });

    test("keeps 404 not found error toast", async () => {
        const getGame = jest.fn().mockRejectedValue({
            response: {
                status: 404,
            },
        });

        renderButton(createRestGame({ id: 100 }), getGame);
        fireEvent.click(screen.getByRole("button"));

        await waitFor(() => {
            expect(mockedToast).toHaveBeenCalledTimes(1);
        });

        expect(mockedToast).toHaveBeenCalledWith({
            title: LanguageData.connectorAddButtonRestErrorTitle,
            description: LanguageData.connectorAddButtonRestErrorNotFound,
            icon: "x",
            color: "red",
            time: 15000,
        });
    });
});
