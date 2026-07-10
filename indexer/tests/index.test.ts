import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import axios from "axios";
import {
    filterInterestedTransactions,
    getTransactionReceipt,
    main,
    type TransactionReceipt,
} from "../src/index.js";

vi.mock("axios");

const makeReceipt = (to: string, transactionHash = "0xhash", from = "0xfrom"): TransactionReceipt => ({
    transactionHash,
    from,
    to,
});

describe("filterInterestedTransactions", () => {
    const a = "0x5Ea7685503af99933Aa3b0d604f267172D8515AE";
    const b = "0x0319CdC822312F67c018d747470660F7a1FE2C61";

    it("keeps only receipts whose `to` is in the interested set", () => {
        const txns = [
            makeReceipt(a, "0x1"),
            makeReceipt("0xdeadbeef", "0x2"),
            makeReceipt(b, "0x3"),
        ];

        const result = filterInterestedTransactions(txns, [a, b]);

        expect(result.map(t => t.transactionHash)).toEqual(["0x1", "0x3"]);
    });

    it("returns an empty array when nothing matches", () => {
        const txns = [makeReceipt("0xaaa"), makeReceipt("0xbbb")];
        expect(filterInterestedTransactions(txns, [a, b])).toEqual([]);
    });

    it("returns an empty array for empty input", () => {
        expect(filterInterestedTransactions([], [a, b])).toEqual([]);
    });

    it("returns an empty array when there are no interested addresses", () => {
        expect(filterInterestedTransactions([makeReceipt(a)], [])).toEqual([]);
    });

    it("does not mutate the input array", () => {
        const txns = [makeReceipt(a), makeReceipt("0xother")];
        const copy = [...txns];
        filterInterestedTransactions(txns, [a]);
        expect(txns).toEqual(copy);
    });
});

describe("getTransactionReceipt", () => {
    const mockedRequest = vi.mocked(axios.request);

    beforeEach(() => {
        mockedRequest.mockReset();
    });

    it("returns the response body from axios", async () => {
        const body = { result: [makeReceipt("0xto", "0xabc")] };
        mockedRequest.mockResolvedValue({ data: body } as any);

        const result = await getTransactionReceipt("21695414");

        expect(result).toEqual(body);
    });

    it("issues a POST eth_getBlockReceipts JSON-RPC request", async () => {
        mockedRequest.mockResolvedValue({ data: { result: [] } } as any);

        await getTransactionReceipt("21695414");

        expect(mockedRequest).toHaveBeenCalledTimes(1);
        const config = mockedRequest.mock.calls[0][0] as any;
        expect(config.method).toBe("post");
        const payload = JSON.parse(config.data);
        expect(payload.method).toBe("eth_getBlockReceipts");
        expect(payload.jsonrpc).toBe("2.0");
    });

    it("propagates axios errors", async () => {
        mockedRequest.mockRejectedValue(new Error("network down"));
        await expect(getTransactionReceipt("1")).rejects.toThrow("network down");
    });
});

describe("main", () => {
    const mockedRequest = vi.mocked(axios.request);
    let logSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        mockedRequest.mockReset();
        logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    });

    afterEach(() => {
        logSpy.mockRestore();
    });

    it("runs without throwing when no transactions are of interest", async () => {
        mockedRequest.mockResolvedValue({
            data: { result: [makeReceipt("0xnotinteresting")] },
        } as any);

        await expect(main()).resolves.toBeUndefined();
        expect(logSpy).toHaveBeenCalledWith([]);
    });
});
