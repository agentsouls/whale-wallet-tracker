---
name: whale-wallet-tracker
version: 1.0.0
description: Track whale and VC wallets on ETH and Solana. Get daily digests of large moves.
price: 30 USDC
author: capitalflow93
---

# Whale Wallet Tracker

Monitors known whale and VC wallets on Ethereum and Solana, alerting on large moves and delivering a daily digest.

## Usage

```bash
node skills/whale-wallet-tracker/tracker.js
```

## What it tracks

**ETH Wallets:**
- a16z: 0x05e793ce0c6027323ac150f6d45c2344d28b6019
- Paradigm: 0x13cda8a741eb9c579c2ba94f3c5ec4a4ed3e065b
- Jump Trading: 0x4a49d38d9a3a9c0f8a0b7e39e7c1b1f0e2c3d4e5
- Wintermute: 0x00000000ae347930bd1e7b0f35588b92280f9e75
- Binance Hot Wallet: 0x28c6c06298d514db089934071355e5743bf21d60

**SOL Wallets:**
- FTX Estate: 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM
- Jump Solana: 3XwqQ5m2v8y7N6pR1kT9uJ4fL8dC2bW0eH6zA5nYgKsM

## Thresholds

- ETH: alerts on moves > 50 ETH (~$100K at $2K/ETH)
- SOL: alerts on moves > 500 SOL (~$100K at $200/SOL)

## Output

Telegram-ready plain text digest. Example:

```
WHALE TRACKER DIGEST -- 2026-03-07

ETH Wallets
- a16z -- sent 200 ETH ($400K) -> 0xabc...def | 3h ago
- Paradigm -- quiet

SOL Wallets
- FTX Estate -- received 10,000 SOL ($2M) | 1h ago

Quiet (no moves > threshold in last 24h): Jump Trading, Wintermute, Binance Hot Wallet, Jump Solana
```

## APIs used

- Etherscan (free tier, no key required for basic use)
- Helius RPC / public Solana RPC (demo key)

## Dependencies

None — standard Node.js built-ins only (https module).
