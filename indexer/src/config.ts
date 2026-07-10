// Base URL for Alchemy's Ethereum mainnet JSON-RPC endpoint.
// The API key is appended per usage so the host is defined only once.
export const ALCHEMY_MAINNET_BASE_URL = "https://eth-mainnet.g.alchemy.com/v2";

// Build a full Alchemy mainnet RPC URL for the given API key.
export function alchemyMainnetUrl(apiKey: string): string {
    return `${ALCHEMY_MAINNET_BASE_URL}/${apiKey}`;
}

// API keys used against the Alchemy mainnet endpoint.
export const ALCHEMY_PROVIDER_API_KEY = "VS_G9xDMQG_HPhdkfLB5r";
export const ALCHEMY_RECEIPTS_API_KEY = "e3fUoPqdyoLlCGWNHdY2lEOaovOsKddu";
