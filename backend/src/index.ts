import express from "express";
import { HDNodeWallet } from "ethers6";
import { mnemonicToSeedSync, validateMnemonic } from "bip39";
import cors from "cors";
import { randomBytes, scrypt } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import { config } from "./config.js";

const pool = new Pool({ connectionString: config.databaseUrl });

if (!validateMnemonic(config.walletMnemonic)) {
    throw new Error("WALLET_MNEMONIC is not a valid BIP-39 mnemonic");
}

const seed = mnemonicToSeedSync(config.walletMnemonic);

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));
app.use(cors({
    origin(origin, callback) {
        callback(null, !origin || config.corsOrigins.includes(origin));
    },
}));

interface SignupBody {
    username: string;
    password: string;
}

function parseSignupBody(body: unknown): SignupBody | null {
    if (typeof body !== "object" || body === null || !("username" in body) || !("password" in body)) {
        return null;
    }

    const { username, password } = body;

    if (
        typeof username !== "string"
        || !/^[A-Za-z0-9_.-]{3,64}$/.test(username)
        || typeof password !== "string"
        || password.length < 12
        || password.length > 128
    ) {
        return null;
    }

    return { username, password };
}

function hashPassword(password: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const salt = randomBytes(16);

        scrypt(password, salt, 64, (error, derivedKey) => {
            if (error) {
                reject(error);
                return;
            }

            resolve(`scrypt:${salt.toString("hex")}:${derivedKey.toString("hex")}`);
        });
    });
}

function isUniqueViolation(error: unknown): error is { code: "23505" } {
    return typeof error === "object"
        && error !== null
        && "code" in error
        && error.code === "23505";
}

app.post("/signup", async (req, res) => {
    const signup = parseSignupBody(req.body as unknown);

    if (!signup) {
        res.status(400).json({
            error: "Username must be 3-64 safe characters and password must be 12-128 characters",
        });
        return;
    }

    let connection: PoolClient | undefined;

    try {
        const passwordHash = await hashPassword(signup.password);
        connection = await pool.connect();
        await connection.query("BEGIN");

        const result = await connection.query(
            'INSERT INTO "BinanceUsers" (username, "passwordHash", "depositAddress", balance) VALUES($1, $2, $3, $4) RETURNING id',
            [signup.username, passwordHash, "", "0"]
        );

        const userId: unknown = result.rows[0]?.id;

        if (typeof userId !== "number" || !Number.isSafeInteger(userId)) {
            throw new Error("Database returned an invalid user id");
        }

        const hdNode = HDNodeWallet.fromSeed(seed);
        const child = hdNode.derivePath(`m/44'/60'/${userId}'/0`);

        await connection.query(
            'UPDATE "BinanceUsers" SET "depositAddress"=$1 WHERE id=$2',
            [child.address, userId]
        );
        await connection.query("COMMIT");

        res.status(201).json({ userId });
    } catch (error: unknown) {
        await connection?.query("ROLLBACK").catch(() => undefined);

        if (isUniqueViolation(error)) {
            res.status(400).json({ error: "Username already exists!" });
        } else {
            res.status(500).json({ error: "Something went wrong" });
        }
    } finally {
        connection?.release();
    }
});

async function start(): Promise<void> {
    await pool.query("SELECT 1");
    app.listen(config.port, () => {
        console.log(`Server running on port ${config.port}`);
    });
}

start().catch(() => {
    console.error("Failed to start server");
    process.exit(1);
});