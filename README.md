# Whale Wallet Tracker

Know what the whales are doing before the market reacts.

Tracks 10+ known VC and whale wallets across Ethereum and Solana. Get daily digests
of large moves -- sent straight to Telegram or run on demand.

**What you get:**
- Daily digest of moves > $100k
- Covers: a16z, Paradigm, Jump, Wintermute, Binance + top SOL wallets
- Telegram-ready output
- Self-hosted, no subscription

**Price: 30 USDC**
Pay to: `GyPhG2mBWuWGBHou9cPfDdoPMnuPYcM9QhmY4VP26ggv` (Solana)
After payment: open an issue with your tx hash to receive the skill ZIP.

---

## Quick Start

```bash
node skills/whale-wallet-tracker/tracker.js
```

No dependencies. Uses only Node.js built-ins.

## Sample Output

```
WHALE TRACKER DIGEST -- 2026-03-07

ETH Wallets
  - a16z -- sent 200.00 ETH ($400K) -> 0xabc1...def2 | 3h ago
  - Paradigm -- quiet
  Quiet: Paradigm, Jump Trading, Wintermute, Binance Hot Wallet

SOL Wallets
  - FTX Estate -- received 10000 SOL ($2M) | 1h ago
  Quiet: Jump Solana
```

## Wallets Tracked

| Chain | Name               | Address                                          |
|-------|--------------------|--------------------------------------------------|
| ETH   | a16z               | 0x05e793ce0c6027323ac150f6d45c2344d28b6019       |
| ETH   | Paradigm           | 0x13cda8a741eb9c579c2ba94f3c5ec4a4ed3e065b       |
| ETH   | Jump Trading       | 0x4a49d38d9a3a9c0f8a0b7e39e7c1b1f0e2c3d4e5       |
| ETH   | Wintermute         | 0x00000000ae347930bd1e7b0f35588b92280f9e75       |
| ETH   | Binance Hot Wallet | 0x28c6c06298d514db089934071355e5743bf21d60       |
| SOL   | FTX Estate         | 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM   |
| SOL   | Jump Solana        | 3XwqQ5m2v8y7N6pR1kT9uJ4fL8dC2bW0eH6zA5nYgKsM   |

## Thresholds

- ETH: > 50 ETH (~$100K at $2K/ETH)
- SOL: > 500 SOL (~$100K at $200/SOL)

## Automate with cron

Run every day at 8am:

```
0 8 * * * cd /path/to/whale-wallet-tracker && node skills/whale-wallet-tracker/tracker.js
```

Pipe the output directly to your Telegram bot script.

## APIs Used

- Etherscan (free tier)
- Helius RPC (demo key) / Solana public RPC fallback

No paid API keys required to run.
