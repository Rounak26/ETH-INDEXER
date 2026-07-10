function requireEnvironmentVariable(name: string): string {
    const value = process.env[name]?.trim();

    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }

    return value;
}

function parseCorsOrigins(value: string | undefined): string[] {
    if (!value?.trim()) {
        return [];
    }

    return value.split(",").map((origin) => {
        const normalizedOrigin = new URL(origin.trim()).origin;

        if (!normalizedOrigin.startsWith("http://") && !normalizedOrigin.startsWith("https://")) {
            throw new Error("CORS_ORIGINS must contain HTTP(S) origins");
        }

        return normalizedOrigin;
    });
}

function parsePort(value: string | undefined): number {
    const port = Number(value ?? "3000");

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("PORT must be an integer between 1 and 65535");
    }

    return port;
}

export const config = {
    corsOrigins: parseCorsOrigins(process.env.CORS_ORIGINS),
    databaseUrl: requireEnvironmentVariable("DATABASE_URL"),
    port: parsePort(process.env.PORT),
    walletMnemonic: requireEnvironmentVariable("WALLET_MNEMONIC"),
};