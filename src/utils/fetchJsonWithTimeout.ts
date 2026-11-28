const REQUEST_TIMEOUT_MS = 5000;

export const fetchJsonWithTimeout = async (url: string): Promise<unknown> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);

        return await response.json();
    } finally {
        clearTimeout(timeout);
    }
};
