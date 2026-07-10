import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import { mnemonicToSeedSync } from "bip39";
import { MNUENOMICS } from "../src/config.js";
import {
    deriveWalletForUser,
    createSignupHandler,
    createApp,
    type QueryClient,
} from "../src/index.js";

const seed = mnemonicToSeedSync(MNUENOMICS);

describe("deriveWalletForUser", () => {
    it("returns a checksummed address and a private key", () => {
        const { address, privateKey } = deriveWalletForUser(seed, 1);
        expect(address).toMatch(/^0x[0-9a-fA-F]{40}$/);
        expect(privateKey).toMatch(/^0x[0-9a-fA-F]{64}$/);
    });

    it("is deterministic for the same user id", () => {
        expect(deriveWalletForUser(seed, 7)).toEqual(deriveWalletForUser(seed, 7));
    });

    it("derives different wallets for different user ids", () => {
        const a = deriveWalletForUser(seed, 1);
        const b = deriveWalletForUser(seed, 2);
        expect(a.address).not.toBe(b.address);
        expect(a.privateKey).not.toBe(b.privateKey);
    });
});

function mockRes() {
    const res: any = {};
    res.statusCode = 200;
    res.body = undefined;
    res.status = vi.fn((code: number) => {
        res.statusCode = code;
        return res;
    });
    res.json = vi.fn((payload: unknown) => {
        res.body = payload;
        return res;
    });
    return res;
}

describe("createSignupHandler", () => {
    it("inserts the user, derives + persists the wallet, and returns the id", async () => {
        const query = vi
            .fn()
            .mockResolvedValueOnce({ rows: [{ id: 42 }] }) // INSERT ... RETURNING id
            .mockResolvedValueOnce({ rows: [] }); // UPDATE
        const client: QueryClient = { query };

        const handler = createSignupHandler(client, seed);
        const res = mockRes();
        await handler({ body: { username: "alice", password: "pw" } } as any, res);

        expect(res.json).toHaveBeenCalledWith({ userId: 42 });

        // First call inserts with the provided credentials.
        expect(query.mock.calls[0][1]).toEqual(["alice", "pw", "", "", "0"]);

        // Second call persists the wallet derived for user 42.
        const expectedWallet = deriveWalletForUser(seed, 42);
        expect(query.mock.calls[1][1]).toEqual([
            expectedWallet.address,
            expectedWallet.privateKey,
            42,
        ]);
    });

    it("returns 400 when the username already exists (pg 23505)", async () => {
        const client: QueryClient = {
            query: vi.fn().mockRejectedValue({ code: "23505" }),
        };
        const handler = createSignupHandler(client, seed);
        const res = mockRes();

        await handler({ body: { username: "dup", password: "pw" } } as any, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.body).toEqual({ error: "Username already exists!" });
    });

    it("returns 500 on any other database error", async () => {
        const client: QueryClient = {
            query: vi.fn().mockRejectedValue({ code: "08006" }),
        };
        const handler = createSignupHandler(client, seed);
        const res = mockRes();

        await handler({ body: { username: "bob", password: "pw" } } as any, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.body).toEqual({ error: "Something went wrong" });
    });
});

describe("createApp (integration)", () => {
    it("wires up POST /signup end to end", async () => {
        const query = vi
            .fn()
            .mockResolvedValueOnce({ rows: [{ id: 99 }] })
            .mockResolvedValueOnce({ rows: [] });
        const app = createApp({ query }, seed);

        const response = await request(app)
            .post("/signup")
            .send({ username: "carol", password: "pw" })
            .set("Content-Type", "application/json");

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ userId: 99 });
        expect(query).toHaveBeenCalledTimes(2);
    });
});
