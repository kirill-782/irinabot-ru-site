import { resolveApiBaseUrl } from "./ApiConfig";

describe("resolveApiBaseUrl", () => {
    test("uses REACT_APP_API_URL when provided and normalizes trailing slash", () => {
        expect(resolveApiBaseUrl("http://localhost:8080", "irinabot.ru")).toBe("http://localhost:8080/");
        expect(resolveApiBaseUrl("http://localhost:8080/", "irinabot.com")).toBe("http://localhost:8080/");
        expect(resolveApiBaseUrl("  http://127.0.0.1:8080///  ", "irinabot.ru")).toBe("http://127.0.0.1:8080/");
    });

    test("falls back to host-based defaults when REACT_APP_API_URL is unset or blank", () => {
        expect(resolveApiBaseUrl(undefined, "irinabot.com")).toBe("https://apicf.irinabot.com/");
        expect(resolveApiBaseUrl("", "irinabot.com")).toBe("https://apicf.irinabot.com/");
        expect(resolveApiBaseUrl("   ", "irinabot.ru")).toBe("https://api.irinabot.ru/");
        expect(resolveApiBaseUrl(undefined, "localhost:3000")).toBe("https://api.irinabot.ru/");
    });
});
