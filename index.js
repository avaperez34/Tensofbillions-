const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());

// ============================================================
// TENSOFBILLIONS.COM — Bitcoin Inscription Service
// Deploy on Railway. Connect to GitHub for auto-deploy.
// ============================================================

const CONFIG = {
  HIRO_API_URL: 'https://api.hiro.so/ordinals/v1/inscriptions',
  HIRO_API_KEY: process.env.HIRO_API_KEY,
  WEBHOOK_SECRET: process.env.WEBHOOK_SECRET,   // shared secret with Manus
  NETWORK: process.env.NETWORK || 'testnet',    // change to 'mainnet' when ready
  BTC_WALLET_ADDRESS: process.env.BTC_WALLET_ADDRESS,
  LOW_BALANCE_THRESHOLD_USD: 50,
  PORT: process.env.PORT || 3000
};

// ============================================================
// HEALTH CHECK
// ============================================================
app.get('/', (req, res) => {
  res.json({ status: 'TensOfBillions Inscription Service Running', network: CONFIG.NETWORK });
});

// ============================================================
// MAIN WEBHOOK — Called by Manus when payment is confirmed
// ============================================================
app.post('/inscribe', async (req, res) => {
  try {
    // 1. Verify the request comes from Manus
    const secret = req.headers['x-webhook-secret'];
    if (secret !== CONFIG.WEBHOOK_SECRET) {
      console.error('Unauthorized webhook attempt');
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    // 2. Extract prediction data from Manus payload
    const {
      predictionId,
      predictionDate,      // ISO string e.g. "2140-06-15T14:32:00Z"
      userEmail,
      paymentMethod,       // "stripe" or "solana"
      transactionId,
      amountUSD,
      nickname,            // optional user nickname
      messageToGrandkids   // optional personal message
    } = req.body;

    if (!predictionId || !predictionDate || !userEmail) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    console.log(`Processing inscription for prediction #${predictionId} — ${userEmail}`);

    // 3. Build the inscription content
    const inscriptionContent = buildInscriptionContent({
      predictionId,
      predictionDate,
      userEmail,
      paymentMethod,
      transactionId,
      amountUSD,
      nickname,
      messageToGrandkids
    });

    // 4. Call Hiro API to inscribe on Bitcoin
    const inscription = await inscribeOnBitcoin(inscriptionContent, predictionId);

    // 5. Return success to Manus
    return res.json({
      success: true,
      inscriptionId: inscription.inscriptionId,
      transactionId: inscription.transactionId,
      status: 'pending',
      confirmations: 0,
      message: 'Inscription queued on Bitcoin',
      network: CONFIG.NETWORK,
      predictionId
    });

  } catch (error) {
    console.error('Inscription failed:', error.message);
    return res.status(500).json({
      success: false,
      error: error.message,
      message: 'Inscription failed'
    });
  }
});

// ============================================================
// CHECK INSCRIPTION STATUS — Manus can poll this
// ============================================================
app.get('/status/:inscriptionId', async (req, res) => {
  try {
    const { inscriptionId } = req.params;
    const response = await axios.get(
      `${CONFIG.HIRO_API_URL}/${inscriptionId}`,
      { headers: { Authorization: `Bearer ${CONFIG.HIRO_API_KEY}` } }
    );
    res.json({ success: true, data: response.data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// WALLET BALANCE CHECK — Call this manually or set up a cron
// ============================================================
app.get('/balance', async (req, res) => {
  try {
    // Check BTC wallet balance via Hiro
    const response = await axios.get(
      `https://api.hiro.so/v1/addresses/stacks/${CONFIG.BTC_WALLET_ADDRESS}/balances`,
      { headers: { Authorization: `Bearer ${CONFIG.HIRO_API_KEY}` } }
    );
    const balanceBTC = response.data?.btc?.balance || 0;
    const isLow = balanceBTC < 0.001; // roughly $50-100 depending on BTC price

    if (isLow) {
      console.warn('⚠️  LOW BITCOIN BALANCE — Top up wallet immediately!');
    }

    res.json({
      success: true,
      balance_btc: balanceBTC,
      wallet: CONFIG.BTC_WALLET_ADDRESS,
      warning: isLow ? 'LOW BALANCE — Top up required' : null
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================
// HELPERS
// ============================================================

function buildInscriptionContent({ predictionId, predictionDate, userEmail, paymentMethod, transactionId, amountUSD, nickname, messageToGrandkids }) {
  // Hash the email for privacy — never inscribe raw email on Bitcoin
  const crypto = require('crypto');
  const emailHash = crypto.createHash('sha256').update(userEmail).digest('hex').substring(0, 16);

  const content = {
    platform: 'tensofbillions.com',
    project: 'Omega Genesis',
    predictionNumber: predictionId,
    predictedLastBlock: predictionDate,
    userHandle: nickname || `predictor_${emailHash}`,
    emailHash: emailHash,
    paymentMethod: paymentMethod,
    paymentRef: transactionId,
    network: CONFIG.NETWORK,
    inscribedAt: new Date().toISOString(),
    message: messageToGrandkids || null
  };

  return JSON.stringify(content, null, 2);
}

async function inscribeOnBitcoin(content, predictionId) {
  const contentBase64 = Buffer.from(content).toString('base64');

  const payload = {
    content: contentBase64,
    content_type: 'application/json',
    network: CONFIG.NETWORK,
    fee_rate: 10, // sats/vbyte — increase during high congestion
    metadata: {
      name: `TensOfBillions Prediction #${predictionId}`,
      description: 'Omega Genesis — Last Bitcoin Block Prediction'
    }
  };

  const response = await axios.post(CONFIG.HIRO_API_URL, payload, {
    headers: {
      Authorization: `Bearer ${CONFIG.HIRO_API_KEY}`,
      'Content-Type': 'application/json'
    }
  });

  return {
    inscriptionId: response.data.id || response.data.inscriptionId,
    transactionId: response.data.tx_id || response.data.transactionId
  };
}

// ============================================================
// START SERVER
// ============================================================
app.listen(CONFIG.PORT, () => {
  console.log(`TensOfBillions Inscription Service running on port ${CONFIG.PORT}`);
  console.log(`Network: ${CONFIG.NETWORK}`);
  console.log(`Hiro API: ${CONFIG.HIRO_API_URL}`);
});
