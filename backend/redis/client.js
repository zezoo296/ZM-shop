const REDIS_URL = process.env.REDIS_URL;
const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 2000;

let client = null;
let enabled = false;
let reconnectTimer = null;
let retryCount = 0;
let stopped = false;

const logError = (message, err) => {
    console.error(`[redis] ${message}`, err?.message || err);
};

const canUseClient = () => enabled && client && client.isOpen;

const safeCall = async (method, args, fallback) => {
    if (!canUseClient()) return fallback;
    try {
        return await client[method](...args);
    } catch (err) {
        logError(`${method} failed`, err);
        return fallback;
    }
};

export const redis = {
    async get(key) {
        return safeCall("get", [key], null);
    },
    async setEx(key, ttl, value) {
        return safeCall("setEx", [key, ttl, value], undefined);
    },
    async del(key) {
        return safeCall("del", [key], 0);
    },
};

const scheduleReconnect = () => {
    if (stopped || !enabled || reconnectTimer) return;
    if (retryCount >= MAX_RETRIES) {
        console.warn("[redis] max reconnect attempts reached; caching disabled until restart");
        enabled = false;
        return;
    }
    retryCount += 1;
    reconnectTimer = setTimeout(async () => {
        reconnectTimer = null;
        if (stopped || !client) return;
        try {
            if (!client.isOpen) {
                await client.connect();
                retryCount = 0;
                console.log("[redis] reconnected");
            }
        } catch (err) {
            logError("reconnect attempt failed", err);
            scheduleReconnect();
        }
    }, RETRY_DELAY_MS);
    if (typeof reconnectTimer.unref === "function") reconnectTimer.unref();
};

export const connectRedis = async () => {
    if (!REDIS_URL) {
        enabled = false;
        console.log("[redis] REDIS_URL not set; caching disabled");
        return;
    }

    let createClient;
    try {
        ({ createClient } = await import("redis"));
    } catch (err) {
        enabled = false;
        logError("redis client package unavailable; caching disabled", err);
        return;
    }

    try {
        stopped = false;
        enabled = true;
        client = createClient({
            url: REDIS_URL,
            socket: {
                reconnectStrategy: (retries) => {
                    if (stopped || retries >= MAX_RETRIES) return false;
                    return Math.min(1000 * (retries + 1), 5000);
                },
            },
        });

        client.on("error", (err) => {
            logError("client error", err);
        });
        client.on("end", () => {
            if (!stopped && enabled) scheduleReconnect();
        });

        await client.connect();
        retryCount = 0;
        console.log("[redis] connected");
    } catch (err) {
        logError("initial connection failed; continuing without cache", err);
        // Leave enabled/client so reconnectStrategy or manual retry can recover.
        // If the client is not open, schedule bounded background retries.
        if (client && !client.isOpen) {
            scheduleReconnect();
        } else if (!client) {
            enabled = false;
        }
    }
};

export const disconnectRedis = async () => {
    stopped = true;
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
    if (!client) return;

    const current = client;
    client = null;
    enabled = false;

    try {
        if (current.isOpen) {
            await Promise.race([
                current.quit(),
                new Promise((resolve) => setTimeout(resolve, 2000)),
            ]);
        } else {
            try {
                current.disconnect();
            } catch {}
        }
        console.log("[redis] disconnected");
    } catch (err) {
        logError("disconnect failed", err);
        try {
            current.disconnect();
        } catch {}
    }
};