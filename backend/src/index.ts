import express from "express";
import type { Request, Response } from "express";
import { HDNodeWallet } from "ethers6";
import { mnemonicToSeedSync } from "bip39";
import { MNUENOMICS } from "./config.js";
import cors from "cors";
import { Client } from "pg";
import { pathToFileURL } from "url";

/**
 * Minimal surface of `pg.Client` used by the request handlers. Declaring it
 * explicitly lets the handlers be unit tested with a lightweight mock instead
 * of a real database connection.
 */
export interface QueryClient {
    query(text: string, values?: unknown[]): Promise<{ rows: any[] }>;
}

/**
 * Deterministically derives the deposit wallet for a given user id from the
 * seed. Extracted as a pure function so the derivation is unit testable.
 */
export function deriveWalletForUser(seed: Buffer, userId: number | string): { address: string; privateKey: string } {
    const hdNode = HDNodeWallet.fromSeed(seed);
    const child = hdNode.derivePath(`m/44'/60'/${userId}'/0`);
    return { address: child.address, privateKey: child.privateKey };
}

/**
 * Builds the `/signup` route handler bound to a database client and seed.
 */
export function createSignupHandler(client: QueryClient, seed: Buffer) {
    return async (req: Request, res: Response) => {
        const username = req.body.username;
        const password = req.body.password;

        try {
            const rows = await client.query(
                'INSERT INTO "BinanceUser" (username, password, "depositeAddress", "privateKey", balance) VALUES($1, $2, $3, $4, $5) RETURNING id',
                [username, password, "", "", "0"]
            );

            const userId = rows.rows[0].id;
            const { address, privateKey } = deriveWalletForUser(seed, userId);

            await client.query(
                'UPDATE "BinanceUser" SET "depositeAddress"=$1, "privateKey"=$2 WHERE id=$3',
                [address, privateKey, userId]
            );

            res.json({ userId });

        } catch (e: any) {

            if (e.code === '23505') {
                res.status(400).json({ error: "Username already exists!" });
            } else {
                res.status(500).json({ error: "Something went wrong" });
            }
        }
    };
}

/**
 * Assembles the express app around a database client and seed.
 */
export function createApp(client: QueryClient, seed: Buffer) {
    const app = express();
    app.use(express.json());
    app.use(cors());

    app.post("/signup", createSignupHandler(client, seed));

    app.get("/depositAddress/:userId", (req, res) => {

    });

    return app;
}

export function start() {
    const client = new Client("postgresql://postgres:mysecretpassword@localhost:5432/postgres");
    client.connect();

    const seed = mnemonicToSeedSync(MNUENOMICS);
    const app = createApp(client, seed);

    app.listen(3000, () => {
        console.log("Server running on port 3000");
    });
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
    start();
}
