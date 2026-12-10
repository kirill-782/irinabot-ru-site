import { convertErrorResponseToString } from "./ApiUtils";

describe("convertErrorResponseToString", () => {
    test("formats RFC 7807 unknown-pvpgn-realm error with realm param", () => {
        const error = {
            response: {
                status: 400,
                data: {
                    type: "urn:irinabot:error:hostbot:banlist:unknown-pvpgn-realm",
                    title: "Unknown PvPGN realm",
                    status: 400,
                    detail: "Unknown PvPGN realm: foo",
                    params: { realm: "foo" },
                },
            },
        };

        expect(convertErrorResponseToString(error)).toBe(
            "Неизвестная платформа PvPGN: «foo». Выберите платформу из списка."
        );
    });

    test("formats RFC 7807 unknown-realm-tag error with and without realm param", () => {
        const withRealm = {
            response: {
                status: 400,
                data: {
                    type: "urn:irinabot:error:hostbot:preset:unknown-realm-tag",
                    title: "Unknown realm tag",
                    status: 400,
                    detail: "Unknown realm tag: I",
                    params: { realm: "I" },
                },
            },
        };
        const emptyRealm = {
            response: {
                status: 400,
                data: {
                    type: "urn:irinabot:error:hostbot:preset:unknown-realm-tag",
                    title: "Unknown realm tag",
                    status: 400,
                    detail: "Realm tag must be a known game platform code",
                    params: { realm: "" },
                },
            },
        };

        expect(convertErrorResponseToString(withRealm)).toBe(
            "Неизвестный код платформы «I» в аккаунтах Battle.net. Выберите платформу из списка."
        );
        expect(convertErrorResponseToString(emptyRealm)).toBe(
            "Не указан код платформы в аккаунтах Battle.net. Выберите платформу из списка."
        );
    });

    test("falls back to detail/title for generic RFC 7807 ProblemDetail", () => {
        expect(
            convertErrorResponseToString({
                response: {
                    status: 400,
                    data: {
                        type: "urn:irinabot:error:hostbot:request:validation",
                        title: "Validation failed",
                        detail: "Field name must not be blank",
                    },
                },
            })
        ).toBe("Field name must not be blank");

        expect(
            convertErrorResponseToString({
                response: {
                    status: 403,
                    data: {
                        type: "about:blank",
                        title: "Forbidden",
                    },
                },
            })
        ).toBe("Forbidden");
    });

    test("preserves legacy { code, message } format and status fallback", () => {
        expect(
            convertErrorResponseToString({
                response: {
                    status: 400,
                    data: { code: 40001, message: "Bad map" },
                },
            })
        ).toBe("40001: Bad map");

        expect(
            convertErrorResponseToString({
                response: { status: 502, data: "" },
            })
        ).toBe("Server status 502");
    });
});
