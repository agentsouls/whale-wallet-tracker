'use strict';

const ETH_PRICE_USD = 2000;
const SOL_PRICE_USD = 200;

function formatUSD(amount) {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(0)}K`;
  return `$${amount.toFixed(0)}`;
}

function timeAgo(timestampSeconds) {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const diffSeconds = nowSeconds - timestampSeconds;
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  return `${Math.floor(diffSeconds / 86400)}d ago`;
}

function truncateHash(hash) {
  if (!hash || hash.length < 12) return hash;
  return `${hash.slice(0, 6)}...${hash.slice(-4)}`;
}

function formatEthMove(move) {
  const usd = formatUSD(move.amount * ETH_PRICE_USD);
  const when = timeAgo(move.timestamp);
  const direction = move.direction === 'out' ? 'sent' : 'received';
  const counterparty = truncateHash(move.counterparty);
  return `  - ${move.walletName} -- ${direction} ${move.amount.toFixed(2)} ETH (${usd}) -> ${counterparty} | ${when}`;
}

function formatSolMove(move) {
  const usd = formatUSD(move.amount * SOL_PRICE_USD);
  const when = timeAgo(move.timestamp);
  const direction = move.direction === 'out' ? 'sent' : 'received';
  return `  - ${move.walletName} -- ${direction} ${move.amount.toFixed(0)} SOL (${usd}) | ${when}`;
}

function formatDigest({ date, ethMoves, solMoves, quietEth, quietSol }) {
  const lines = [];

  lines.push(`WHALE TRACKER DIGEST -- ${date}`);
  lines.push('');

  lines.push('ETH Wallets');
  if (ethMoves.length === 0) {
    lines.push('  No significant ETH moves in last 24h');
  } else {
    for (const move of ethMoves) {
      lines.push(formatEthMove(move));
    }
  }
  if (quietEth.length > 0) {
    lines.push(`  Quiet: ${quietEth.join(', ')}`);
  }

  lines.push('');

  lines.push('SOL Wallets');
  if (solMoves.length === 0) {
    lines.push('  No significant SOL moves in last 24h');
  } else {
    for (const move of solMoves) {
      lines.push(formatSolMove(move));
    }
  }
  if (quietSol.length > 0) {
    lines.push(`  Quiet: ${quietSol.join(', ')}`);
  }

  return lines.join('\n');
}

module.exports = { formatDigest, formatEthMove, formatSolMove, timeAgo, formatUSD };
