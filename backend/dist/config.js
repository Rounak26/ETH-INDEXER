export const MNUENOMICS = "abandon ability able about above absent absorb abstract absurd abuse access accident";
// Postgres connection string for the users database.
export const DATABASE_URL = "postgresql://postgres:mysecretpassword@localhost:5432/postgres";
// Table that holds user accounts and their derived deposit addresses.
export const BINANCE_USER_TABLE = "BinanceUser";
// BIP-44 derivation path for a user's Ethereum deposit wallet.
export function userDerivationPath(userId) {
    return `m/44'/60'/${userId}'/0`;
}
//# sourceMappingURL=config.js.map