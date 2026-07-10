# ETH-INDEXER

TypeScript services for indexing Ethereum transactions and assigning deposit
addresses to users.

## Configuration

Copy `.env.example` into your deployment's secret-management system and set:

- `DATABASE_URL`: PostgreSQL connection string used by the backend.
- `WALLET_MNEMONIC`: a newly generated BIP-39 mnemonic stored only in a secret manager.
- `CORS_ORIGINS`: comma-separated browser origins allowed to call the backend.
- `ETHEREUM_RPC_URL`: authenticated HTTPS Ethereum JSON-RPC endpoint.
- `START_BLOCK_NUMBER`: non-negative block number from which the indexer starts.

Never reuse the mnemonic or RPC credentials that previously appeared in this
repository; repository history must be treated as public.
