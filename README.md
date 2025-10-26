# STACKGUARD

**Securing Blockchain. Empowering Trust. Detecting Threats Instantly**

![MIT License](https://img.shields.io/badge/License-MIT-green.svg)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow.svg)
![React](https://img.shields.io/badge/React-18+-blue.svg)

*Built with the tools and technologies:*

![Express](https://img.shields.io/badge/Express-4.x-black.svg)
![Java](https://img.shields.io/badge/Java-11+-orange.svg)
![Blockchain](https://img.shields.io/badge/Blockchain-Stacks-purple.svg)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4.x-blue.svg)
![Vite](https://img.shields.io/badge/Vite-5.x-purple.svg)
![Maven](https://img.shields.io/badge/Maven-3.x-red.svg)
![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![Java](https://img.shields.io/badge/Java-ED8B00?logo=java&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-010101?logo=socket.io&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Stacks](https://img.shields.io/badge/Stacks-5546FF?logo=stacks&logoColor=white)

## Table of Contents

- [Overview](#overview)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Usage](#usage)
  - [Testing](#testing)
- [Architecture](#architecture)
- [Features](#features)
- [API Documentation](#api-documentation)
- [Smart Contract Integration](#smart-contract-integration)
- [Contributing](#contributing)
- [License](#license)

## Overview

StackGuard is an advanced blockchain security platform that leverages AI analysis, decentralized threat reporting, and real-time monitoring to protect your blockchain ecosystem. It provides developers with powerful tools to analyze transactions, detect anomalies, and respond proactively to security threats.

### Why StackGuard?

This project aims to enhance blockchain security through intelligent threat detection and decentralized threat management. The core features include:

🔴 **AI Analysis API**: Real-time risk scoring and threat categorization for blockchain transactions  
🟠 **Smart Contract Threat Reports**: Securely store and retrieve threat intelligence data on-chain  
🔵 **Blockchain Monitoring Service**: Continuous real-time analysis of network activity with WebSocket and REST APIs  
🟡 **Secure Key Management**: Utilities for cryptographic key generation and retrieval  
🟢 **Developer Friendly Architecture**: Modular setup supporting deployment, testing, and integration across backend and frontend components

## Getting Started

### Prerequisites

Ensure you have the following dependencies installed:

- **Node.js** (v18 or higher)
- **Java** (v11 or higher)
- **Maven** (v3.6 or higher)
- **Git**
- **Leather Wallet** (for Stacks blockchain interaction)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/stackguard.git
   cd stackguard
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Install frontend dependencies**
   ```bash
   cd frontend
   npm install
   ```

4. **Install AI Analysis API dependencies**
   ```bash
   cd ../ai-analysis-api
   npm install
   ```

5. **Install backend dependencies**
   ```bash
   cd ../backend
   mvn clean install
   ```

6. **Install smart contract dependencies**
   ```bash
   cd ../smart-contract
   npm install
   ```

### Usage

#### Development Mode

1. **Start the backend services**
   ```bash
   # Terminal 1 - Java Backend
   cd backend
   mvn spring-boot:run

   # Terminal 2 - AI Analysis API
   cd ai-analysis-api
   npm run dev

   # Terminal 3 - Frontend
   cd frontend
   npm run dev
   ```

2. **Deploy smart contracts (optional)**
   ```bash
   cd smart-contract
   npm run deploy:testnet
   ```

3. **Access the application**
   - Frontend: http://localhost:5173
   - AI API: http://localhost:4000
   - Backend API: http://localhost:8080

#### Production Mode

```bash
# Build frontend
cd frontend && npm run build

# Start backend services
cd ../backend && mvn spring-boot:run -Dspring.profiles.active=prod

# Start AI analysis service
cd ../ai-analysis-api && npm start
```

### Testing

```bash
# Frontend tests
cd frontend && npm test

# Backend tests
cd backend && mvn test

# Smart contract tests
cd smart-contract && npm test
```

## Architecture

```
stackguard/
├── frontend/              # React + Vite frontend application
│   ├── src/
│   │   ├── StackGuardLanding.jsx  # Main landing page component
│   │   └── ...
│   └── package.json
├── backend/               # Java Spring Boot backend
│   ├── src/main/java/
│   └── pom.xml
├── ai-analysis-api/       # Node.js AI analysis microservice
│   ├── controllers/
│   │   └── analyzeController.js
│   └── package.json
├── smart-contract/        # Stacks blockchain smart contracts
│   ├── contracts/
│   ├── monitor-service/
│   └── Clarinet.toml
├── database/              # Database configuration and migrations
└── src/                   # Shared utilities and types
```

## Features

### 🛡️ Core Security Features

- **Real-time Threat Detection**: Advanced AI-powered analysis of blockchain transactions
- **Address Reputation System**: Community-verified address scoring and reputation tracking
- **DeFi Protocol Analysis**: Comprehensive security assessment for DeFi protocols
- **Smart Contract Auditing**: Automated vulnerability detection and security analysis

### 🌐 Blockchain Integration

- **Stacks Blockchain**: Native integration with Stacks for secure data storage
- **Wallet Connection**: Support for Leather wallet and other Stacks-compatible wallets
- **Cross-chain Monitoring**: Monitor security across multiple blockchain networks
- **Real-time WebSocket**: Live updates and notifications

### 📊 Analytics & Monitoring

- **Threat Intelligence Dashboard**: Real-time security metrics and threat visualization
- **Community Reporting**: Decentralized threat reporting with staking-based verification
- **Security Alerts**: Instant notifications for suspicious activities
- **Historical Analysis**: Comprehensive transaction history and pattern analysis

## API Documentation

### AI Analysis API Endpoints

```javascript
// Analyze transaction risk
POST /api/analyze
{
  "address": "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
  "transactionHash": "0x...",
  "amount": 1000
}

// Get address reputation
GET /api/address-reputation/:address

// Submit threat report
POST /api/threats
{
  "address": "ST1...",
  "threatType": "phishing",
  "description": "Suspicious activity detected",
  "evidence": "..."
}
```

### WebSocket Events

```javascript
// Real-time threat alerts
socket.on('threat-detected', (data) => {
  console.log('New threat:', data);
});

// Bitcoin network statistics
socket.on('bitcoin-stats', (stats) => {
  console.log('Network stats:', stats);
});

// Transaction monitoring
socket.on('bitcoin-transaction', (transaction) => {
  console.log('New transaction:', transaction);
});
```

## Smart Contract Integration

### Contract Address
- **Testnet**: `ST1JAHE8GEHB0MCBGR8J6W0AA7TJEE1XKFSD2Q80H`
- **Mainnet**: *To be deployed*

### Key Management

```bash
# Generate new keys
npm run generate-keys

# Get existing keys
npm run get-keys

# Deploy contracts
npm run deploy:testnet
npm run deploy:mainnet
```

## Environment Configuration

Create a `.env` file in the project root:

```env
# API Configuration
VITE_API_URL=http://localhost:4000
VITE_CONTRACT_ADDRESS=ST1JAHE8GEHB0MCBGR8J6W0AA7TJEE1XKFSD2Q80H

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=stackguard
DB_USER=your_user
DB_PASSWORD=your_password

# Stacks Configuration
STACKS_NETWORK=testnet
STACKS_PRIVATE_KEY=your_private_key

# Security
JWT_SECRET=your_jwt_secret
ENCRYPTION_KEY=your_encryption_key
```

## Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Development Workflow

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Code Style

- Use ESLint and Prettier for JavaScript/React code
- Follow Java Spring Boot conventions for backend code
- Use Clarity best practices for smart contracts

## Security

StackGuard takes security seriously. If you discover a security vulnerability, please send an email to security@stackguard.io instead of using the issue tracker.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Roadmap

- [ ] Multi-chain support (Ethereum, Polygon, BSC)
- [ ] Advanced ML threat detection models
- [ ] Mobile application
- [ ] Enterprise dashboard
- [ ] API rate limiting and authentication
- [ ] Advanced analytics and reporting

## Support

- 📧 Email: support@stackguard.io
- 💬 Discord: [StackGuard Community](https://discord.gg/stackguard)
- 📖 Documentation: [docs.stackguard.io](https://docs.stackguard.io)
- 🐛 Issues: [GitHub Issues](https://github.com/your-username/stackguard/issues)

---

**Built with ❤️ for blockchain security**

*Securing the decentralized future, one transaction at a time.*
