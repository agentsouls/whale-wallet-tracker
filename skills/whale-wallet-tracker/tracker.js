'use strict';

const https = require('https');
const { formatDigest } = require('./formatter');

// ---------------------------------------------------------------------------
// Watchlist
// ---------------------------------------------------------------------------

const ETH_WALLETS = [
  { name: 'a16z',             address: '0x05e793ce0c6027323ac150f6d45c2344d28b6019' },
  { name: 'Paradigm',         address: '0x13cda8a741eb9c579c2ba94f3c5ec4a4ed3e065b' },
  { name: 'Jump Trading',     address: '0x4a49d38d9a3a9c0f8a0b7e39e7c1b1f0e2c3d4e5' },
  { name: 'Wintermute',       address: '0x00000000ae347930bd1e7b0f35588b92280f9e75' },
  { name: 'Binance Hot Wallet', address: '0x28c6c06298d514db089934071355e5743bf21d60' },
];

const SOL_WALLETS = [
  { name: 'FTX Estate',  address: '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM' },
  { name: 'Jump Solana', address: '3XwqQ5m2v8y7N6pR1kT9uJ4fL8dC2bW0eH6zA5nYgKsM' },
];

// ---------------------------------------------------------------------------
// Thresholds
// ---------------------------------------------------------------------------

const ETH_THRESHOLD = 50;   // ETH
const SOL_THRESHOLD = 500;  // SOL
const WINDOW_SECONDS = 86400; // 24 hours

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { timeout: 15000 }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          reject(new Error(`JSON parse error for ${url}: ${e.message}`));
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error(`Request timeout: ${url}`)); });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Etherscan
// ---------------------------------------------------------------------------

const ETHERSCAN_BASE = 'https://api.etherscan.io/api';

async function fetchEthTransactions(address, attempt = 1) {
  const url = `${ETHERSCAN_BASE}?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&sort=desc&offset=10&page=1&apikey=YourApiKeyToken`;
  try {
    const data = await httpsGet(url);
    if (data.status === '0' && data.message === 'NOTOK') {
      // Rate limit — retry once
      if (attempt === 1 && data.result && data.result.toLowerCase().includes('rate')) {
        await sleep(2000);
        return fetchEthTransactions(address, 2);
      }
      // No transactions is a valid empty result
      return [];
    }
    return Array.isArray(data.result) ? data.result : [];
  } catch (err) {
    console.error(`  [WARN] Etherscan fetch failed for ${address}: ${err.message}`);
    return [];
  }
}

function parseEthMoves(walletName, address, txList) {
  const cutoff = Math.floor(Date.now() / 1000) - WINDOW_SECONDS;
  const moves = [];

  for (const tx of txList) {
    const ts = parseInt(tx.timeStamp, 10);
    if (ts < cutoff) continue;
    if (tx.isError === '1') continue;

    const ethValue = parseInt(tx.value, 10) / 1e18;
    if (ethValue < ETH_THRESHOLD) continue;

    const addrLower = address.toLowerCase();
    const fromLower = (tx.from || '').toLowerCase();
    const toLower   = (tx.to   || '').toLowerCase();

    const direction = fromLower === addrLower ? 'out' : 'in';
    const counterparty = direction === 'out' ? tx.to : tx.from;

    moves.push({
      walletName,
      amount: ethValue,
      direction,
      counterparty,
      timestamp: ts,
      hash: tx.hash,
    });
  }

  return moves;
}

// ---------------------------------------------------------------------------
// Solana / Helius
// ---------------------------------------------------------------------------

const HELIUS_RPC = 'https://mainnet.helius-rpc.com/?api-key=demo';
const SOLANA_PUBLIC_RPC = 'https://api.mainnet-beta.solana.com';

function postJson(url, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
      timeout: 15000,
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`JSON parse error: ${e.message}`));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error(`Request timeout: ${url}`)); });
    req.write(payload);
    req.end();
  });
}

async function fetchSolSignatures(address, rpcUrl) {
  const body = {
    jsonrpc: '2.0',
    id: 1,
    method: 'getSignaturesForAddress',
    params: [address, { limit: 10 }],
  };
  const data = await postJson(rpcUrl, body);
  return (data.result || []);
}

async function fetchSolTransaction(signature, rpcUrl) {
  const body = {
    jsonrpc: '2.0',
    id: 1,
    method: 'getTransaction',
    params: [signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }],
  };
  const data = await postJson(rpcUrl, body);
  return data.result || null;
}

function parseSolMove(walletName, address, tx) {
  if (!tx || !tx.meta || tx.meta.err !== null) return null;

  const cutoff = Math.floor(Date.now() / 1000) - WINDOW_SECONDS;
  const ts = tx.blockTime;
  if (!ts || ts < cutoff) return null;

  // Find the account index for the tracked address
  const accounts = tx.transaction && tx.transaction.message && tx.transaction.message.accountKeys;
  if (!accounts) return null;

  const idx = accounts.findIndex((a) => {
    const key = typeof a === 'string' ? a : (a.pubkey || '');
    return key === address;
  });
  if (idx === -1) return null;

  const preBalance  = (tx.meta.preBalances  || [])[idx] || 0;
  const postBalance = (tx.meta.postBalances || [])[idx] || 0;

  const lamportsDiff = postBalance - preBalance;
  const solDiff = lamportsDiff / 1e9;
  const absSol = Math.abs(solDiff);

  if (absSol < SOL_THRESHOLD) return null;

  return {
    walletName,
    amount: absSol,
    direction: solDiff < 0 ? 'out' : 'in',
    timestamp: ts,
    signature: tx.transaction.signatures[0],
  };
}

async function fetchSolMoves(walletName, address) {
  const rpcs = [HELIUS_RPC, SOLANA_PUBLIC_RPC];

  for (const rpcUrl of rpcs) {
    try {
      const signatures = await fetchSolSignatures(address, rpcUrl);
      const moves = [];

      for (const sigInfo of signatures) {
        try {
          const tx = await fetchSolTransaction(sigInfo.signature, rpcUrl);
          const move = parseSolMove(walletName, address, tx);
          if (move) moves.push(move);
        } catch (e) {
          // Skip individual tx parse failures
        }
      }

      return moves;
    } catch (err) {
      console.error(`  [WARN] SOL RPC failed (${rpcUrl}) for ${walletName}: ${err.message}`);
    }
  }

  return [];
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function run() {
  const date = new Date().toISOString().slice(0, 10);
  console.log(`\nFetching whale wallet data for ${date}...\n`);

  // ETH
  const ethMoves = [];
  const quietEth = [];

  for (const wallet of ETH_WALLETS) {
    process.stdout.write(`  Checking ETH: ${wallet.name}...`);
    const txList = await fetchEthTransactions(wallet.address);
    const moves = parseEthMoves(wallet.name, wallet.address, txList);
    if (moves.length > 0) {
      ethMoves.push(...moves);
      process.stdout.write(` ${moves.length} move(s) found\n`);
    } else {
      quietEth.push(wallet.name);
      process.stdout.write(` quiet\n`);
    }
  }

  // SOL
  const solMoves = [];
  const quietSol = [];

  for (const wallet of SOL_WALLETS) {
    process.stdout.write(`  Checking SOL: ${wallet.name}...`);
    const moves = await fetchSolMoves(wallet.name, wallet.address);
    if (moves.length > 0) {
      solMoves.push(...moves);
      process.stdout.write(` ${moves.length} move(s) found\n`);
    } else {
      quietSol.push(wallet.name);
      process.stdout.write(` quiet\n`);
    }
  }

  console.log('\n' + '='.repeat(60));

  const digest = formatDigest({ date, ethMoves, solMoves, quietEth, quietSol });
  console.log(digest);

  console.log('='.repeat(60) + '\n');
}

run().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
