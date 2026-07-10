import { getAddress, JsonRpcProvider, toBeHex } from "ethers";

function requireEnvironmentVariable(name: string): string {
    const value = process.env[name]?.trim();

    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }

    return value;
}

function parseBlockNumber(value: string | undefined): number {
    const blockNumber = Number(value ?? "21695414");

    if (!Number.isSafeInteger(blockNumber) || blockNumber < 0) {
        throw new Error("START_BLOCK_NUMBER must be a non-negative safe integer");
    }

    return blockNumber;
}

function parseRpcUrl(value: string): string {
    const url = new URL(value);

    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
        throw new Error("ETHEREUM_RPC_URL must use HTTPS unless it targets localhost");
    }

    return url.toString();
}

interface TransactionReceipt {
    transactionHash: string;
    from: string;
    to: string | null;
}

function isTransactionReceipt(value: unknown): value is TransactionReceipt {
    return typeof value === "object"
        && value !== null
        && "transactionHash" in value
        && typeof value.transactionHash === "string"
        && "from" in value
        && typeof value.from === "string"
        && "to" in value
        && (typeof value.to === "string" || value.to === null);
}

const provider = new JsonRpcProvider(parseRpcUrl(requireEnvironmentVariable("ETHEREUM_RPC_URL")));
const currentBlockNumber = parseBlockNumber(process.env.START_BLOCK_NUMBER);

async function getTransactionReceipts(blockNumber: number): Promise<TransactionReceipt[]> {
    const response: unknown = await provider.send("eth_getBlockReceipts", [toBeHex(blockNumber)]);

    if (!Array.isArray(response) || !response.every(isTransactionReceipt)) {
        throw new Error("Ethereum RPC returned invalid block receipts");
    }

    return response;
}

async function main(): Promise<void> {
    const interestedAddresses = new Set([
        "0x5Ea7685503af99933Aa3b0d604f267172D8515AE",
        "0x0319CdC822312F67c018d747470660F7a1FE2C61",
    ].map((address) => getAddress(address)));

    const transactions = await getTransactionReceipts(currentBlockNumber);
    const interestedTransactions = transactions.filter(
        (transaction) => transaction.to !== null && interestedAddresses.has(getAddress(transaction.to))
    );

    const fullTransactions = await Promise.all(
        interestedTransactions.map(({ transactionHash }) => provider.getTransaction(transactionHash))
    );

    console.log(fullTransactions);
}

main().catch(() => {
    console.error("Indexer failed");
    process.exit(1);
});
