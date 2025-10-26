import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { createServer } from 'http';
import { Server } from 'socket.io';
import WebSocket from 'ws';
import fetch from 'node-fetch';

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3001", "http://localhost:3000", "http://localhost:5173"],
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false
}));
app.use(cors({
  origin: ["http://localhost:3001", "http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
  credentials: true
}));
app.use(morgan("dev"));
app.use(express.json());

// Bitcoin monitoring state
let bitcoinStats = {
  totalTransactions: 0,
  totalValue: 0,
  averageFee: 25,
  networkHashRate: 500000000
};

let performanceMetrics = {
  avgLatency: 0,
  processedTxs: 0,
  uptime: 0
};

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    message: "StackGuard Bitcoin Analytics API",
    version: "2.0.0",
    status: "Real-time Bitcoin monitoring active",
    endpoints: {
      websocket: "ws://localhost:3000",
      stats: "GET /api/bitcoin/stats"
    }
  });
});

// Bitcoin stats endpoint
app.get("/api/bitcoin/stats", (req, res) => {
  res.json(bitcoinStats);
});

// Process Bitcoin transaction data
function processBitcoinTransaction(txData) {
  const startTime = Date.now();
  
  try {
    const transaction = {
      hash: txData.x?.hash || generateMockHash(),
      value: txData.x?.out?.reduce((sum, output) => sum + (output.value || 0), 0) || Math.random() * 1000000000,
      fee: Math.floor(Math.random() * 50 + 10),
      size: txData.x?.size || Math.floor(Math.random() * 500 + 250),
      timestamp: Date.now(),
      priority: Math.random() > 0.7 ? 'high' : Math.random() > 0.4 ? 'medium' : 'low',
      riskScore: Math.floor(Math.random() * 10),
      inputs: txData.x?.inputs?.length || Math.floor(Math.random() * 3 + 1),
      outputs: txData.x?.out?.length || Math.floor(Math.random() * 3 + 1)
    };

    // Update stats
    bitcoinStats.totalTransactions++;
    bitcoinStats.totalValue += transaction.value;

    // Update performance
    const processingTime = Date.now() - startTime;
    performanceMetrics.avgLatency = (performanceMetrics.avgLatency + processingTime) / 2;
    performanceMetrics.processedTxs++;

    return transaction;
  } catch (error) {
    console.error('Error processing transaction:', error);
    return null;
  }
}

function generateMockHash() {
  return Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

// Bitcoin monitoring setup
function startBitcoinMonitoring() {
  console.log('🚀 Starting Bitcoin real-time monitoring...');
  
  try {
    // WebSocket connection to Blockchain.info
    const ws = new WebSocket('wss://ws.blockchain.info/inv');
    
    ws.on('open', () => {
      console.log('📡 Connected to Blockchain.info WebSocket');
      ws.send('{"op":"unconfirmed_sub"}');
    });

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        const transaction = processBitcoinTransaction(message);
        
        if (transaction) {
          // Emit to all connected clients
          io.emit('bitcoin-transaction', transaction);
          io.emit('bitcoin-stats', bitcoinStats);
          io.emit('performance-update', performanceMetrics);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      // Fallback to mock data
      startMockDataFeed();
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed, attempting to reconnect...');
      setTimeout(startBitcoinMonitoring, 5000);
    });

  } catch (error) {
    console.error('Error starting Bitcoin monitoring:', error);
    startMockDataFeed();
  }
}

// Mock data feed for development/fallback
function startMockDataFeed() {
  console.log('🔄 Starting mock Bitcoin transaction feed...');
  
  setInterval(() => {
    const mockTransaction = {
      hash: generateMockHash(),
      value: Math.random() * 1000000000,
      fee: Math.floor(Math.random() * 50 + 10),
      size: Math.floor(Math.random() * 500 + 250),
      timestamp: Date.now(),
      priority: Math.random() > 0.7 ? 'high' : Math.random() > 0.4 ? 'medium' : 'low',
      riskScore: Math.floor(Math.random() * 10),
      inputs: Math.floor(Math.random() * 3 + 1),
      outputs: Math.floor(Math.random() * 3 + 1)
    };

    bitcoinStats.totalTransactions++;
    bitcoinStats.totalValue += mockTransaction.value;
    performanceMetrics.processedTxs++;
    performanceMetrics.avgLatency = Math.floor(Math.random() * 30 + 10);

    io.emit('bitcoin-transaction', mockTransaction);
    io.emit('bitcoin-stats', bitcoinStats);
    io.emit('performance-update', performanceMetrics);
  }, 2000); // Every 2 seconds
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);
  
  // Send current stats to new client
  socket.emit('bitcoin-stats', bitcoinStats);
  socket.emit('performance-update', performanceMetrics);
  
  socket.on('disconnect', () => {
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// Update uptime counter
setInterval(() => {
  performanceMetrics.uptime++;
}, 1000);

// Add API endpoint for threat analysis
app.post("/api/analyze", (req, res) => {
  const { transaction } = req.body;
  
  // Simple threat analysis logic
  let riskScore = 0;
  let severity = 'LOW';
  let category = 'NORMAL';
  
  if (transaction.value > 1000) {
    riskScore += 3;
    category = 'HIGH-VALUE';
  }
  
  if (transaction.frequency > 10) {
    riskScore += 2;
    category = 'FREQUENCY';
  }
  
  if (transaction.recipients > 5) {
    riskScore += 3;
    category = 'SPRAY';
  }
  
  if (riskScore >= 7) severity = 'CRITICAL';
  else if (riskScore >= 5) severity = 'HIGH';
  else if (riskScore >= 3) severity = 'MEDIUM';
  
  const analysis = {
    riskScore,
    severity,
    category,
    confidence: Math.min(95, 60 + riskScore * 5),
    isThreat: riskScore >= 7
  };
  
  res.json(analysis);
});

// Add endpoint for address-specific threats
app.get("/api/threats", (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const address = req.query.address;
  
  console.log('Threats endpoint called with limit:', limit, 'address:', address);
  
  // Mock threat data - in real implementation, this would come from smart contract
  let mockThreats = [
    {
      id: 1,
      targetAddress: 'ST1ABC123...XYZ789',
      riskScore: 8,
      severity: 'CRITICAL',
      category: 'HIGH-VALUE',
      timestamp: new Date().toISOString(),
      details: 'High-value transaction detected with anomalous patterns',
      confidence: 92,
      reporterAddress: 'ST2XYZ789...ABC123'
    },
    {
      id: 2,
      targetAddress: 'ST2DEF456...ABC123',
      riskScore: 6,
      severity: 'HIGH',
      category: 'FREQUENCY',
      timestamp: new Date(Date.now() - 300000).toISOString(),
      details: 'Rapid transaction frequency detected',
      confidence: 78,
      reporterAddress: 'ST3ABC456...DEF789'
    }
  ];

  // Filter by address if provided
  if (address) {
    mockThreats = mockThreats.filter(threat => 
      threat.targetAddress.includes(address.slice(0, 8)) || 
      threat.reporterAddress.includes(address.slice(0, 8))
    );
  }
  
  res.json(mockThreats.slice(0, limit));
});

// Add endpoint for smart contract integration
app.post("/api/smart-contract/store-threat", async (req, res) => {
  try {
    const { targetAddress, riskScore, severity, category, details, reporterAddress } = req.body;
    
    console.log('Storing threat report to smart contract:', {
      targetAddress,
      riskScore,
      severity,
      category,
      reporterAddress
    });

    // In real implementation, this would interact with the Stacks smart contract
    // For now, simulate the contract interaction
    const contractResponse = {
      success: true,
      transactionId: generateMockHash(),
      blockHeight: Math.floor(Math.random() * 1000000) + 100000,
      reportId: Math.floor(Math.random() * 10000) + 1
    };

    // Emit the new threat to all connected clients
    io.emit('new-threat-report', {
      targetAddress,
      riskScore,
      severity,
      category,
      details,
      reporterAddress,
      timestamp: new Date().toISOString(),
      transactionId: contractResponse.transactionId,
      reportId: contractResponse.reportId
    });

    res.json(contractResponse);
  } catch (error) {
    console.error('Error storing threat report:', error);
    res.status(500).json({ error: 'Failed to store threat report' });
  }
});

// Add endpoint for smart contract read operations
app.get("/api/smart-contract/get-threat/:reportId", async (req, res) => {
  try {
    const { reportId } = req.params;
    
    console.log('Fetching threat report from smart contract:', reportId);

    // Mock smart contract read operation
    const mockReport = {
      id: reportId,
      targetAddress: 'ST1ABC123...XYZ789',
      riskScore: 8,
      severity: 'CRITICAL',
      category: 'HIGH-VALUE',
      details: 'High-value suspicious transaction pattern detected',
      reporterAddress: 'ST2XYZ789...ABC123',
      timestamp: new Date().toISOString(),
      isActive: true,
      verificationCount: 5
    };

    res.json(mockReport);
  } catch (error) {
    console.error('Error fetching threat report:', error);
    res.status(500).json({ error: 'Failed to fetch threat report' });
  }
});

// Add endpoint for address reputation check
app.get("/api/address-reputation/:address", async (req, res) => {
  try {
    const { address } = req.params;
    
    console.log('Checking address reputation:', address);

    // Mock reputation check
    const reputation = {
      address,
      riskLevel: Math.random() > 0.7 ? 'HIGH' : Math.random() > 0.4 ? 'MEDIUM' : 'LOW',
      trustScore: Math.floor(Math.random() * 100),
      reportCount: Math.floor(Math.random() * 10),
      verifiedReports: Math.floor(Math.random() * 5),
      lastActivity: new Date(Date.now() - Math.random() * 86400000 * 30).toISOString(),
      isBlacklisted: Math.random() > 0.9,
      communityRating: (Math.random() * 5).toFixed(1)
    };

    res.json(reputation);
  } catch (error) {
    console.error('Error checking address reputation:', error);
    res.status(500).json({ error: 'Failed to check address reputation' });
  }
});

// Enhanced analyze endpoint with smart contract integration
app.post("/api/analyze", (req, res) => {
  const { transaction } = req.body;
  
  // Enhanced threat analysis logic
  let riskScore = 0;
  let severity = 'LOW';
  let category = 'NORMAL';
  let details = [];

  if (transaction.value > 1000000000) { // 10 BTC in satoshis
    riskScore += 4;
    category = 'HIGH-VALUE';
    details.push('Very high transaction value detected');
  } else if (transaction.value > 100000000) { // 1 BTC in satoshis
    riskScore += 2;
    category = 'HIGH-VALUE';
    details.push('High transaction value detected');
  }
  
  if (transaction.frequency > 20) {
    riskScore += 3;
    category = 'FREQUENCY';
    details.push('Extremely high transaction frequency');
  } else if (transaction.frequency > 10) {
    riskScore += 2;
    category = 'FREQUENCY';
    details.push('High transaction frequency detected');
  }
  
  if (transaction.recipients > 10) {
    riskScore += 4;
    category = 'SPRAY';
    details.push('Mass distribution pattern - possible spray attack');
  } else if (transaction.recipients > 5) {
    riskScore += 2;
    category = 'SPRAY';
    details.push('Multiple recipients detected');
  }

  // Check for suspicious patterns
  if (transaction.senderAddress && transaction.senderAddress.startsWith('SP1')) {
    riskScore += 1;
    details.push('Address pattern analysis - moderate risk');
  }
  
  if (riskScore >= 8) severity = 'CRITICAL';
  else if (riskScore >= 6) severity = 'HIGH';
  else if (riskScore >= 3) severity = 'MEDIUM';
  
  const analysis = {
    riskScore: Math.min(10, riskScore),
    severity,
    category,
    confidence: Math.min(95, 60 + riskScore * 4),
    isThreat: riskScore >= 6,
    details: details.join('; '),
    recommendations: riskScore >= 6 ? [
      'Consider additional verification',
      'Monitor for follow-up transactions',
      'Review counterparty reputation'
    ] : ['Transaction appears normal']
  };
  
  res.json(analysis);
});

// Add endpoint for wallet connection validation
app.post("/api/wallet/connect", async (req, res) => {
  try {
    const { address, walletType } = req.body;
    
    console.log('Wallet connection request:', { address, walletType });

    // Validate address format
    if (!address || !address.startsWith('ST')) {
      return res.status(400).json({ error: 'Invalid Stacks address format' });
    }

    // Check address reputation and history
    const reputation = await checkAddressReputation(address);
    
    // Store connection in session (in production, use proper session management)
    const connectionData = {
      address,
      walletType,
      connectedAt: new Date().toISOString(),
      reputation,
      isActive: true
    };

    // Emit wallet connection to all clients
    io.emit('wallet-connected', {
      address: address.slice(0, 8) + '...' + address.slice(-6),
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Wallet connected successfully',
      data: connectionData
    });

  } catch (error) {
    console.error('Error handling wallet connection:', error);
    res.status(500).json({ error: 'Failed to process wallet connection' });
  }
});

// Helper function for address reputation check
async function checkAddressReputation(address) {
  try {
    // Mock reputation check - in production, this would query the smart contract
    return {
      address,
      riskLevel: Math.random() > 0.8 ? 'HIGH' : Math.random() > 0.5 ? 'MEDIUM' : 'LOW',
      trustScore: Math.floor(Math.random() * 100),
      reportCount: Math.floor(Math.random() * 5),
      verifiedReports: Math.floor(Math.random() * 3),
      lastActivity: new Date(Date.now() - Math.random() * 86400000 * 7).toISOString(),
      isBlacklisted: Math.random() > 0.95,
      communityRating: (Math.random() * 5).toFixed(1)
    };
  } catch (error) {
    console.error('Error checking address reputation:', error);
    return null;
  }
}

// Add endpoint for wallet disconnection
app.post("/api/wallet/disconnect", async (req, res) => {
  try {
    const { address } = req.body;
    
    console.log('Wallet disconnection request:', address);

    // Emit wallet disconnection to all clients
    io.emit('wallet-disconnected', {
      address: address.slice(0, 8) + '...' + address.slice(-6),
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Wallet disconnected successfully'
    });

  } catch (error) {
    console.error('Error handling wallet disconnection:', error);
    res.status(500).json({ error: 'Failed to process wallet disconnection' });
  }
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`🤖 StackGuard Bitcoin Analytics API running on http://localhost:${PORT}`);
  console.log(`📊 Real-time Bitcoin monitoring with Socket.IO`);
  console.log(`🔗 WebSocket endpoint: ws://localhost:${PORT}`);
  
  // Start Bitcoin monitoring
  startBitcoinMonitoring();
});

// Start mock data immediately for testing
startMockDataFeed();
