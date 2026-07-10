import { JsonRpcProvider } from "ethers";
import axios from "axios";
let CURRENT_BLOCK_NUMBER = 21695414;

const provider = new JsonRpcProvider('https://eth-mainnet.g.alchemy.com/v2/VS_G9xDMQG_HPhdkfLB5r')

async function main() {
    // get the interested addresses from the DB

    const interestedAddress = ["0x5Ea7685503af99933Aa3b0d604f267172D8515AE", "0x0319CdC822312F67c018d747470660F7a1FE2C61"];

    const transactions = await getTransactionReceipt(CURRENT_BLOCK_NUMBER.toString());

    const interestedTransactions = transactions.result.filter(
        transaction => transaction.to !== null && interestedAddress.includes(transaction.to)
    );

    const fullTxns = await Promise.all(interestedTransactions.map(async ({transactionHash}) => {
        try {
            const txn = await provider.getTransaction(transactionHash);
            if (txn === null) {
                throw new Error("Transaction was not found");
            }

            return txn;
        } catch (error: unknown) {
            throw new Error(`Failed to fetch transaction ${transactionHash}`, { cause: error });
        }
    }));

    console.log(fullTxns);

    // Bad approach => Update the balance in the database. 

}

interface TransactionReceipt {
    transactionHash: string;
    from: string;
    to: string | null;
}

interface JsonRpcError {
    code: number;
    message: string;
}

interface TransactionReceiptResponse {
    result?: TransactionReceipt[];
    error?: JsonRpcError;
}

async function getTransactionReceipt(blockNumber: string): Promise<{ result: TransactionReceipt[] }> {
    const data = JSON.stringify({
        "id": 1,
        "jsonrpc": "2.0",
        "method": "eth_getBlockReceipts",
        "params": [
          `0x${BigInt(blockNumber).toString(16)}`
        ]
    });
      
    const config = {
        method: 'post',
        maxBodyLength: Infinity,
        url: 'https://eth-mainnet.g.alchemy.com/v2/e3fUoPqdyoLlCGWNHdY2lEOaovOsKddu',
        headers: { 
          'accept': 'application/json', 
          'content-type': 'application/json'
        },
        data : data
    };

    try {
        const response = await axios.request<TransactionReceiptResponse>(config);

        if (response.data.error) {
            throw new Error(
                `Ethereum RPC error ${response.data.error.code}: ${response.data.error.message}`
            );
        }

        if (!Array.isArray(response.data.result)) {
            throw new Error("Ethereum RPC response did not contain transaction receipts");
        }

        return { result: response.data.result };
    } catch (error: unknown) {
        throw new Error(`Failed to fetch receipts for block ${blockNumber}`, { cause: error });
    }
}

try {
    await main();
} catch (error: unknown) {
    console.error("Indexer failed", error);
    throw error;
}
