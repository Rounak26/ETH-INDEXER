import { JsonRpcProvider } from "ethers";
import axios from "axios";
import { pathToFileURL } from "url";

let CURRENT_BLOCK_NUMBER = 21695414;

const provider = new JsonRpcProvider('https://eth-mainnet.g.alchemy.com/v2/VS_G9xDMQG_HPhdkfLB5r')

export interface TransactionReceipt {
    transactionHash: string;
    from: string;
    to: string;
}

export interface TransactionReceiptResponse {
    result: TransactionReceipt[]
}

/**
 * Returns only the receipts whose `to` address is one of the addresses we care
 * about. Kept as a pure function so it can be unit tested without any network
 * access.
 */
export function filterInterestedTransactions(
    transactions: TransactionReceipt[],
    interestedAddress: string[]
): TransactionReceipt[] {
    return transactions.filter(x => interestedAddress.includes(x.to));
}

export async function main() {
    // get the interested addresses from the DB

    const interestedAddress = ["0x5Ea7685503af99933Aa3b0d604f267172D8515AE", "0x0319CdC822312F67c018d747470660F7a1FE2C61"];

    const transactions = await getTransactionReceipt(CURRENT_BLOCK_NUMBER.toString());

    const interestedTransactions = filterInterestedTransactions(transactions?.result ?? [], interestedAddress);

    const fullTxns = await Promise.all(interestedTransactions.map(async ({transactionHash}) => {
        const txn = await provider.getTransaction(transactionHash);
        return txn;
    }))

    console.log(fullTxns)

    // Bad approach => Update the balance in the database. 

}

export async function getTransactionReceipt(blockNumber: string): Promise<TransactionReceiptResponse> {
    let data = JSON.stringify({
        "id": 1,
        "jsonrpc": "2.0",
        "method": "eth_getBlockReceipts",
        "params": [
          "0x14B0BB7" // TODO: add block number here
        ]
      });
      
      let config = {
        method: 'post',
        maxBodyLength: Infinity,
        url: 'https://eth-mainnet.g.alchemy.com/v2/e3fUoPqdyoLlCGWNHdY2lEOaovOsKddu',
        headers: { 
          'accept': 'application/json', 
          'content-type': 'application/json', 
          'Cookie': '_cfuvid=Qn1QTPgL8vHUo0A_cayd0JmLEtgJy5VQKGI5IFuem44-1737735399258-0.0.1.1-604800000'
        },
        data : data
      };
      
      const response = await axios.request(config)
      return response.data;
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
    main()
}
