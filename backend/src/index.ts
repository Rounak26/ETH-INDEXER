import express from "express";
import type { ErrorRequestHandler } from "express";
import { HDNodeWallet } from "ethers6";
import { mnemonicToSeedSync } from "bip39";
import { MNUENOMICS } from "./config.js";
import cors from "cors";
import { DatabaseError, Pool, type PoolClient } from "pg";

const pool = new Pool({
    connectionString: "postgresql://postgres:mysecretpassword@localhost:5432/postgres"
});
const seed = mnemonicToSeedSync(MNUENOMICS);

const app = express();
app.use(express.json());
app.use(cors());

app.post("/signup", async (req, res, next) => {
    const username = req.body.username;
    const password = req.body.password;
    let client: PoolClient | undefined;
    let transactionStarted = false;

    try {
        client = await pool.connect();
        await client.query("BEGIN");
        transactionStarted = true;

        const result = await client.query<{ id: number }>(
            'INSERT INTO "BinanceUser" (username, password, "depositeAddress", "privateKey", balance) VALUES($1, $2, $3, $4, $5) RETURNING id',
            [username, password, "", "", "0"]
        );

        const user = result.rows[0];
        if (!user) {
            throw new Error("User insert did not return an id");
        }

        const userId = user.id;
        const hdNode = HDNodeWallet.fromSeed(seed);
        const child = hdNode.derivePath(`m/44'/60'/${userId}'/0`);

        await client.query(
            'UPDATE "BinanceUser" SET "depositeAddress"=$1, "privateKey"=$2 WHERE id=$3',
            [child.address, child.privateKey, userId]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        res.status(201).json({ userId });
    } catch (error: unknown) {
        if (transactionStarted && client) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError: unknown) {
                next(new AggregateError(
                    [error, rollbackError],
                    "Signup failed and the database transaction could not be rolled back"
                ));
                return;
            }
        }

        if (error instanceof DatabaseError && error.code === "23505") {
            res.status(409).json({ error: "Username already exists!" });
            return;
        }

        next(error);
    } finally {
        client?.release();
    }
});

app.get("/depositAddress/:userId", (_req, res) => {
    res.status(501).json({ error: "Deposit address lookup is not implemented" });
});

const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
    console.error("Unhandled request error", error);

    if (res.headersSent) {
        next(error);
        return;
    }

    res.status(500).json({ error: "Something went wrong" });
};

app.use(errorHandler);

pool.on("error", error => {
    console.error("Unexpected error on idle PostgreSQL client", error);
});

await pool.query("SELECT 1");

app.listen(3000, () => {
    console.log("Server running on port 3000");
});
