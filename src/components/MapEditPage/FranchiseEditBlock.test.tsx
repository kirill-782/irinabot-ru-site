import "@testing-library/jest-dom";
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
    AppRuntimeSettingsContext,
    AppRuntimeSettingsContextType,
    AuthContext,
    AuthContextType,
    MapContext,
    MapContextType,
    RestContext,
    RestContextType,
} from "../../context";
import { LanguageData, LanguageRepositoryKeys } from "../../localization/Lang";
import { Franchise } from "../../models/rest/Franchise";
import { ApiTokenHolder } from "../../utils/ApiTokenHolder";
import FranchiseEditBlock from "./FranchiseEditBlock";

jest.mock("@kokomi/react-semantic-toasts", () => ({
    toast: jest.fn(),
}));

class MockApiTokenHolder extends ApiTokenHolder {
    private readonly authorities: string[];

    constructor(authorities: string[]) {
        super("mock-token");
        this.authorities = authorities;
    }

    public hasAuthority(authority: string) {
        return this.authorities.some((item) => item.toLocaleLowerCase() === authority.toLocaleLowerCase());
    }
}

const getString = (id: LanguageRepositoryKeys, options?: Record<string, any>): string => {
    let result: string = LanguageData[id];
    if (options && result) {
        Object.entries(options).forEach(([key, value]) => {
            result = result.replaceAll(`{${key}}`, String(value ?? ""));
        });
    }
    return result;
};

interface RenderOptions {
    authorities: string[];
    getFranchises?: jest.Mock<Promise<Franchise[]>>;
    createFranchise?: jest.Mock<Promise<Franchise>>;
    franchiseId?: number;
}

function renderFranchiseEditBlock({
    authorities,
    getFranchises = jest.fn().mockResolvedValue([]),
    createFranchise = jest.fn(),
    franchiseId,
}: RenderOptions) {
    const runtimeContext = {
        language: {
            languageRepository: LanguageData,
            getString,
        },
    } as AppRuntimeSettingsContextType;

    const authContext = {
        auth: {
            apiToken: new MockApiTokenHolder(authorities),
        },
        dispatchAuth: jest.fn(),
    } as unknown as AuthContextType;

    const mapContext = {
        map: {
            id: 101,
            owner: true,
        },
        setMap: jest.fn(),
    } as unknown as MapContextType;

    const restContext = {
        mapsApi: {
            getFranchises,
            createFranchise,
            addMapToFranchise: jest.fn(),
            removeMapFromFranchise: jest.fn(),
            setMapAsLead: jest.fn(),
        },
    } as unknown as RestContextType;

    return {
        getFranchises,
        createFranchise,
        ...render(
            <AppRuntimeSettingsContext.Provider value={runtimeContext}>
                <AuthContext.Provider value={authContext}>
                    <RestContext.Provider value={restContext}>
                        <MapContext.Provider value={mapContext}>
                            <FranchiseEditBlock flags={franchiseId ? { franchiseId } : undefined} />
                        </MapContext.Provider>
                    </RestContext.Provider>
                </AuthContext.Provider>
            </AppRuntimeSettingsContext.Provider>
        ),
    };
}

describe("FranchiseEditBlock creation UI", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("hides create button without FRANCHISE_CREATE even if FRANCHISE_CREATE_GLOBAL is present", async () => {
        const getFranchises = jest.fn().mockResolvedValue([{ id: 1, owner: "alice", leadMapId: null }]);

        renderFranchiseEditBlock({
            authorities: ["FRANCHISE_EDIT", "FRANCHISE_CREATE_GLOBAL"],
            getFranchises,
        });

        await waitFor(() => {
            expect(screen.getByText(LanguageData.franchiseEditBlockFranchiseLabel)).toBeInTheDocument();
        });

        expect(
            screen.queryByRole("button", { name: LanguageData.franchiseEditBlockCreateButton })
        ).not.toBeInTheDocument();
    });

    test("renders block with create button when user has FRANCHISE_CREATE even with empty franchise list", async () => {
        const getFranchises = jest
            .fn<Promise<Franchise[]>, []>()
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ id: 15, owner: "me", leadMapId: null }]);
        const createFranchise = jest.fn().mockResolvedValue({ id: 15, owner: "me", leadMapId: null });

        renderFranchiseEditBlock({
            authorities: ["FRANCHISE_CREATE", "FRANCHISE_EDIT"],
            getFranchises,
            createFranchise,
        });

        const openButton = await screen.findByRole("button", {
            name: LanguageData.franchiseEditBlockCreateButton,
        });
        fireEvent.click(openButton);

        expect(screen.getByText(LanguageData.franchiseEditBlockCreateModalHeader)).toBeInTheDocument();
        expect(screen.getByText(LanguageData.franchiseEditBlockCreateSelfDescription)).toBeInTheDocument();
        expect(screen.queryByLabelText(LanguageData.franchiseEditBlockCreateOwnerLabel)).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: LanguageData.create }));

        await waitFor(() => {
            expect(createFranchise).toHaveBeenCalledWith({});
        });

        await waitFor(() => {
            expect(getFranchises).toHaveBeenCalledTimes(2);
        });

        await waitFor(() => {
            expect(screen.queryByText(LanguageData.franchiseEditBlockCreateModalHeader)).not.toBeInTheDocument();
        });

        // Newly created franchise is listed and selected, enabling the Save button
        expect(screen.getAllByText("#15 — me").length).toBeGreaterThan(0);
        expect(screen.getByRole("button", { name: LanguageData.save })).toBeEnabled();
    });

    test("shows owner field with FRANCHISE_CREATE_GLOBAL and sends trimmed owner or empty payload", async () => {
        const getFranchises = jest
            .fn<Promise<Franchise[]>, []>()
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ id: 21, owner: "other_owner", leadMapId: null }])
            .mockResolvedValueOnce([
                { id: 21, owner: "other_owner", leadMapId: null },
                { id: 22, owner: "me", leadMapId: null },
            ]);
        const createFranchise = jest
            .fn<Promise<Franchise>, [{ owner?: string | null }?]>()
            .mockResolvedValueOnce({ id: 21, owner: "other_owner", leadMapId: null })
            .mockResolvedValueOnce({ id: 22, owner: "me", leadMapId: null });

        renderFranchiseEditBlock({
            authorities: ["FRANCHISE_CREATE", "FRANCHISE_CREATE_GLOBAL", "FRANCHISE_EDIT"],
            getFranchises,
            createFranchise,
        });

        const openButton = await screen.findByRole("button", {
            name: LanguageData.franchiseEditBlockCreateButton,
        });
        fireEvent.click(openButton);

        const ownerInput = screen.getByLabelText(LanguageData.franchiseEditBlockCreateOwnerLabel);
        fireEvent.change(ownerInput, { target: { value: "  other_owner  " } });
        fireEvent.click(screen.getByRole("button", { name: LanguageData.create }));

        await waitFor(() => {
            expect(createFranchise).toHaveBeenCalledWith({ owner: "other_owner" });
        });

        await waitFor(() => {
            expect(screen.queryByText(LanguageData.franchiseEditBlockCreateModalHeader)).not.toBeInTheDocument();
        });

        // Submitting with empty owner sends {}
        fireEvent.click(screen.getByRole("button", { name: LanguageData.franchiseEditBlockCreateButton }));
        fireEvent.click(screen.getByRole("button", { name: LanguageData.create }));

        await waitFor(() => {
            expect(createFranchise).toHaveBeenLastCalledWith({});
        });
    });

    test("shows API error in modal and keeps modal open when creation fails", async () => {
        const getFranchises = jest.fn().mockResolvedValue([]);
        const createFranchise = jest.fn().mockRejectedValue({
            response: {
                status: 403,
                data: {
                    code: 403,
                    message: "Forbidden owner",
                },
            },
        });

        renderFranchiseEditBlock({
            authorities: ["FRANCHISE_CREATE", "FRANCHISE_CREATE_GLOBAL"],
            getFranchises,
            createFranchise,
        });

        const openButton = await screen.findByRole("button", {
            name: LanguageData.franchiseEditBlockCreateButton,
        });
        fireEvent.click(openButton);

        const ownerInput = screen.getByLabelText(LanguageData.franchiseEditBlockCreateOwnerLabel);
        fireEvent.change(ownerInput, { target: { value: "someone" } });
        fireEvent.click(screen.getByRole("button", { name: LanguageData.create }));

        await waitFor(() => {
            expect(screen.getByText("403: Forbidden owner")).toBeInTheDocument();
        });

        expect(screen.getByText(LanguageData.franchiseEditBlockCreateModalHeader)).toBeInTheDocument();
        expect(ownerInput).toHaveValue("someone");
    });
});
