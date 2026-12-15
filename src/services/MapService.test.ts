import Axios from "axios";
import { MapService } from "./MapService";

jest.mock("axios");

const mockedAxios = Axios as jest.Mocked<typeof Axios>;

describe("MapService.createFranchise", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("sends POST /v1/franchises with empty JSON object when owner is omitted or blank", async () => {
        const created = { id: 42, owner: "current_user", leadMapId: null };
        mockedAxios.request.mockResolvedValue({ data: created });

        const service = new MapService({
            baseURL: "https://api.irinabot.ru/",
            headers: { Authorization: "Bearer test-token" },
        });

        const resultNoArg = await service.createFranchise();
        expect(resultNoArg).toEqual(created);
        expect(mockedAxios.request).toHaveBeenLastCalledWith(
            expect.objectContaining({
                baseURL: "https://api.irinabot.ru/",
                url: "/v1/franchises",
                method: "POST",
                headers: expect.objectContaining({
                    Authorization: "Bearer test-token",
                    "content-type": "application/json",
                }),
                data: "{}",
            })
        );

        await service.createFranchise({ owner: "   " });
        expect(mockedAxios.request).toHaveBeenLastCalledWith(
            expect.objectContaining({
                url: "/v1/franchises",
                method: "POST",
                data: "{}",
            })
        );
    });

    test("sends trimmed owner when provided", async () => {
        const created = { id: 77, owner: "target_user", leadMapId: null };
        mockedAxios.request.mockResolvedValue({ data: created });

        const service = new MapService({ baseURL: "https://api.irinabot.ru/" });

        const result = await service.createFranchise({ owner: "  target_user  " });
        expect(result).toEqual(created);
        expect(mockedAxios.request).toHaveBeenCalledWith(
            expect.objectContaining({
                url: "/v1/franchises",
                method: "POST",
                headers: expect.objectContaining({
                    "content-type": "application/json",
                }),
                data: JSON.stringify({ owner: "target_user" }),
            })
        );
    });
});
