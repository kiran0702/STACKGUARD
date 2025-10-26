import React, { useState, useEffect } from 'react';
import { Shield, Search, Users, Activity, Globe, Zap, Lock, BarChart3, AlertTriangle, CheckCircle, Menu, X, Flag } from 'lucide-react';
import { io } from 'socket.io-client';

const StackGuardLanding = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isWalletConnected, setIsWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [showWalletOptions, setShowWalletOptions] = useState(false);
  const [socket, setSocket] = useState(null);
  const [walletError, setWalletError] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [realTimeData, setRealTimeData] = useState({
    threats: 1247,
    addresses: 8932,
    monitors: 156
  });

  // Initialize socket connection
  useEffect(() => {
    const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:4000';

    try {
      const socketConnection = io(API_URL, {
        transports: ['websocket', 'polling'],
        timeout: 20000,
      });

      setSocket(socketConnection);

      socketConnection.on('connect', () => {
        console.log('Connected to StackGuard backend');
      });

      socketConnection.on('bitcoin-stats', (stats) => {
        setRealTimeData(prev => ({
          threats: prev.threats + Math.floor(Math.random() * 2),
          addresses: stats.totalTransactions || prev.addresses,
          monitors: prev.monitors
        }));
      });

      socketConnection.on('bitcoin-transaction', (transaction) => {
        if (transaction.riskScore >= 7) {
          setRealTimeData(prev => ({
            ...prev,
            threats: prev.threats + 1
          }));
        }
      });

      return () => socketConnection.close();
    } catch (error) {
      console.error('Socket connection error:', error);
    }
  }, []);

  // Check if wallet is already connected on load
  useEffect(() => {
    checkExistingConnection();
  }, []);

  const checkExistingConnection = async () => {
    try {
      if (typeof window !== 'undefined' && window.LeatherProvider) {
        console.log('Leather wallet detected');

        // Try to get user session
        try {
          const userSession = window.LeatherProvider.getUserSession?.();
          if (userSession?.isUserSignedIn?.()) {
            const userData = userSession.loadUserData();
            if (userData?.profile?.stxAddress) {
              const address = userData.profile.stxAddress.testnet || userData.profile.stxAddress.mainnet;
              setWalletAddress(address);
              setIsWalletConnected(true);
              console.log('Existing wallet connection found:', address);
              await fetchUserData(address);
            }
          }
        } catch (error) {
          console.log('No existing session found');
        }
      }
    } catch (error) {
      console.log('No existing wallet connection found');
    }
  };

  const connectLeatherWallet = async () => {
    try {
      setIsConnecting(true);
      setWalletError('');

      // Check if Leather is installed
      if (!window.LeatherProvider) {
        console.log('Leather wallet not detected');
        setWalletError('Leather wallet not detected. Please install the Leather wallet extension.');
        window.open('https://leather.io/install-extension', '_blank');
        return;
      }

      console.log('Leather wallet detected');

      // Step 1: Get addresses using the modern API
      let addressResult;
      try {
        console.log('Fetching addresses from Leather wallet...');
        addressResult = await window.LeatherProvider.request('getAddresses');
        console.log('Addresses retrieved:', addressResult);
      } catch (error) {
        console.error('Failed to get addresses:', error);
        throw new Error(`Failed to retrieve addresses: ${error.message || 'Unknown error'}`);
      }

      // Validate address result
      if (!addressResult || !addressResult.addresses || addressResult.addresses.length === 0) {
        throw new Error('No addresses found in wallet. Please ensure your wallet is unlocked and has at least one account.');
      }

      // Get the first Stacks address
      const stacksAddresses = addressResult.addresses.filter(addr => addr.type === 'stx');
      if (stacksAddresses.length === 0) {
        throw new Error('No Stacks addresses found in wallet.');
      }

      const selectedAccount = stacksAddresses[0];
      const address = selectedAccount.address;
      
      console.log('Selected address for authentication:', address);

      // Step 2: Create authentication message and get signature
      const authMessage = `StackGuard Authentication\nTimestamp: ${Date.now()}\nAddress: ${address}`;
      
      let signatureResult;
      try {
        console.log('Requesting message signature for authentication...');
        signatureResult = await window.LeatherProvider.request('stx_signMessage', {
          message: authMessage,
          account: selectedAccount
        });
        console.log('Signature created:', signatureResult);
      } catch (error) {
        console.error('Failed to sign authentication message:', error);
        throw new Error(`Authentication failed: ${error.message || 'User denied signature request'}`);
      }

      // Validate signature result
      if (!signatureResult || !signatureResult.signature) {
        throw new Error('Invalid signature response from wallet.');
      }

      // Step 3: Connection successful
      console.log('Wallet connected successfully');
      
      setWalletAddress(address);
      setIsWalletConnected(true);
      setShowWalletOptions(false);
      setWalletError('');

      // Fetch user data and notify backend
      await fetchUserData(address);
      await notifyBackendConnection(address, 'leather');

      console.log('Authentication complete:', {
        address,
        signature: signatureResult.signature,
        message: authMessage
      });

      return {
        address,
        signature: signatureResult.signature,
        message: authMessage,
        account: selectedAccount
      };

    } catch (error) {
      console.error('Wallet connection error:', error);
      const errorMessage = error.message || 'Failed to connect to Leather wallet. Please ensure it is unlocked and try again.';
      setWalletError(errorMessage);
      
      // Reset connection state on error
      setIsWalletConnected(false);
      setWalletAddress('');
    } finally {
      setIsConnecting(false);
    }
  };

  const connectMockWallet = async () => {
    try {
      setIsConnecting(true);
      console.log('Connecting with mock wallet for demo...');

      const mockAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
      setWalletAddress(mockAddress);
      setIsWalletConnected(true);
      setShowWalletOptions(false);
      setWalletError('');

      await fetchUserData(mockAddress);
      await notifyBackendConnection(mockAddress, 'demo');

    } catch (error) {
      console.error('Mock wallet connection failed:', error);
      setWalletError('Demo wallet connection failed');
    } finally {
      setIsConnecting(false);
    }
  };

  const notifyBackendConnection = async (address, walletType) => {
    try {
      const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:4000';

      const response = await fetch(`${API_URL}/api/wallet/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address, walletType })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Backend notified of wallet connection:', result);
      }
    } catch (error) {
      console.error('Failed to notify backend of wallet connection:', error);
    }
  };

  const fetchUserData = async (address) => {
    try {
      const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:4000';

      console.log(`Fetching data for address: ${address}`);

      // Fetch threat reports for this address
      const response = await fetch(`${API_URL}/api/threats?address=${address}`);
      if (response.ok) {
        const threats = await response.json();
        console.log('User threats:', threats);
      }

      // Check address reputation
      const reputationResponse = await fetch(`${API_URL}/api/address-reputation/${address}`);
      if (reputationResponse.ok) {
        const reputation = await reputationResponse.json();
        console.log('Address reputation:', reputation);
      }

    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const disconnectWallet = async () => {
    try {
      if (isWalletConnected && walletAddress) {
        // Notify backend of disconnection
        const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:4000';

        await fetch(`${API_URL}/api/wallet/disconnect`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ address: walletAddress })
        });
      }

      setIsWalletConnected(false);
      setWalletAddress('');
      setWalletError('');
      console.log('Wallet disconnected');

    } catch (error) {
      console.error('Error disconnecting wallet:', error);
    }
  };

  const handleConnectWallet = () => {
    if (isWalletConnected) {
      disconnectWallet();
    } else {
      setShowWalletOptions(true);
      setWalletError('');
    }
  };

  // Define missing state variables
  const [stats, setStats] = useState(realTimeData);
  const threats = [
    { id: 'SP2...A3F7', type: 'Phishing', status: 'Blocked', severity: 'CRITICAL', color: 'bg-red-500' },
    { id: 'SP1...B2C8', type: 'Rug Pull', status: 'Flagged', severity: 'HIGH', color: 'bg-orange-500' },
    { id: 'SP3...D4E9', type: 'Suspicious', status: 'Monitoring', severity: 'MEDIUM', color: 'bg-yellow-500' }
  ];

  const features = [
    {
      icon: Shield,
      title: 'Threat Intelligence Hub',
      description: 'Advanced real-time threat detection with AI-powered analysis. Monitor suspicious activities across the blockchain network.'
    },
    {
      icon: Users,
      title: 'Community Verification',
      description: 'Decentralized reporting system with staking-based verification. Community-driven security with economic incentives.'
    },
    {
      icon: Search,
      title: 'Address Security Scanner',
      description: 'Instant security analysis for any blockchain address. Check reputation, transaction history, and risk factors.'
    },
    {
      icon: BarChart3,
      title: 'DeFi Protocol Analysis',
      description: 'Comprehensive security assessment for DeFi protocols. Smart contract auditing and vulnerability detection.'
    },
    {
      icon: Globe,
      title: 'Cross-Chain Monitoring',
      description: 'Unified security monitoring across multiple blockchain networks. Correlate threats and track malicious activities.'
    },
    {
      icon: Zap,
      title: 'Real-Time Alerts',
      description: 'Instant notifications for security threats and suspicious activities. Stay protected with automated monitoring.'
    }
  ];

  useEffect(() => {
    setStats(realTimeData);
  }, [realTimeData]);

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">
      {/* Add styles using a separate style tag */}
      <style>
        {`
          @keyframes fadeInDown {
            from {
              opacity: 0;
              transform: translate3d(0, -100%, 0);
            }
            to {
              opacity: 1;
              transform: translate3d(0, 0, 0);
            }
          }
          
          @keyframes slideInLeft {
            from {
              opacity: 0;
              transform: translate3d(-100%, 0, 0);
            }
            to {
              opacity: 1;
              transform: translate3d(0, 0, 0);
            }
          }
          
          @keyframes slideInRight {
            from {
              opacity: 0;
              transform: translate3d(100%, 0, 0);
            }
            to {
              opacity: 1;
              transform: translate3d(0, 0, 0);
            }
          }
          
          @keyframes slideInUp {
            from {
              opacity: 0;
              transform: translate3d(0, 100%, 0);
            }
            to {
              opacity: 1;
              transform: translate3d(0, 0, 0);
            }
          }
          
          @keyframes slideInDown {
            from {
              opacity: 0;
              transform: translate3d(0, -100%, 0);
            }
            to {
              opacity: 1;
              transform: translate3d(0, 0, 0);
            }
          }
          
          @keyframes fadeInUp {
            from {
              opacity: 0;
              transform: translate3d(0, 50px, 0);
            }
            to {
              opacity: 1;
              transform: translate3d(0, 0, 0);
            }
          }
          
          @keyframes bounceIn {
            0%, 20%, 40%, 60%, 80%, 100% {
              transition-timing-function: cubic-bezier(0.215, 0.61, 0.355, 1);
            }
            0% {
              opacity: 0;
              transform: scale3d(0.3, 0.3, 0.3);
            }
            20% {
              transform: scale3d(1.1, 1.1, 1.1);
            }
            40% {
              transform: scale3d(0.9, 0.9, 0.9);
            }
            60% {
              opacity: 1;
              transform: scale3d(1.03, 1.03, 1.03);
            }
            80% {
              transform: scale3d(0.97, 0.97, 0.97);
            }
            100% {
              opacity: 1;
              transform: scale3d(1, 1, 1);
            }
          }
          
          @keyframes countUp {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          
          .animate-fadeInDown {
            animation: fadeInDown 0.8s ease-out;
          }
          
          .animate-slideInLeft {
            animation: slideInLeft 0.8s ease-out;
          }
          
          .animate-slideInRight {
            animation: slideInRight 0.8s ease-out;
          }
          
          .animate-slideInUp {
            animation: slideInUp 0.8s ease-out;
          }
          
          .animate-slideInDown {
            animation: slideInDown 0.3s ease-out;
          }
          
          .animate-fadeInUp {
            animation: fadeInUp 0.8s ease-out;
          }
          
          .animate-bounceIn {
            animation: bounceIn 0.8s ease-out;
          }
          
          .animate-countUp {
            animation: countUp 1s ease-out;
          }
          
          .delay-300 {
            animation-delay: 300ms;
          }
          
          .delay-500 {
            animation-delay: 500ms;
          }
          
          .delay-700 {
            animation-delay: 700ms;
          }
          
          .delay-900 {
            animation-delay: 900ms;
          }
          
          .delay-1000 {
            animation-delay: 1000ms;
          }
          
          .delay-200 {
            animation-delay: 200ms;
          }
          
          .delay-400 {
            animation-delay: 400ms;
          }
          
          .delay-600 {
            animation-delay: 600ms;
          }
        `}
      </style>

      {/* Animated Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-20 w-96 h-96 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full filter blur-3xl animate-pulse"></div>
          <div className="absolute top-40 right-32 w-80 h-80 bg-gradient-to-r from-blue-500 to-teal-500 rounded-full filter blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute bottom-20 left-1/3 w-72 h-72 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full filter blur-3xl animate-pulse delay-2000"></div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-black/50 to-black"></div>
      </div>

      {/* Header */}
      <header className="relative z-50 px-6 py-4 animate-fadeInDown">
        <nav className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-4 animate-slideInLeft">
            <div className="relative group cursor-pointer">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl blur opacity-10 group-hover:opacity-20 transition duration-300"></div>
              <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-gray-900 via-slate-800 to-gray-900 border border-gray-700/60 flex items-center justify-center shadow-lg">
                <Shield className="w-6 h-6 text-blue-400 transition-colors group-hover:text-blue-300" />
                <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/3 to-transparent"></div>
              </div>
            </div>
            <div className="flex flex-col">
              <div className="text-xl font-bold text-white tracking-tight">
                Stack<span className="text-blue-400 font-light">Guard</span>
              </div>
              <div className="text-xs text-gray-400 font-medium tracking-wide uppercase opacity-80">
                Blockchain Security
              </div>
            </div>
          </div>

          <div className="hidden lg:flex items-center space-x-8 animate-slideInRight">
            <a href="#features" className="hover:text-blue-400 transition-colors duration-300 hover:scale-105 transform">Features</a>
            <button
              onClick={handleConnectWallet}
              disabled={isConnecting}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 px-6 py-2 rounded-full font-semibold transition-all duration-300 transform hover:scale-105 shadow-md hover:shadow-blue-500/15 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isConnecting ? 'Connecting...' : isWalletConnected ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : 'Connect Wallet'}
            </button>
          </div>

          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2 animate-slideInRight transition-transform duration-300 hover:scale-110"
          >
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </nav>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="lg:hidden absolute top-full left-0 right-0 bg-black/95 backdrop-blur-xl border-t border-gray-800 animate-slideInDown">
            <div className="px-6 py-4 space-y-4">
              <a href="#features" className="block hover:text-blue-400 transition-colors duration-300 hover:translate-x-2 transform">Features</a>
              <button
                onClick={handleConnectWallet}
                disabled={isConnecting}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 px-6 py-2 rounded-full font-semibold transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isConnecting ? 'Connecting...' : isWalletConnected ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : 'Connect Wallet'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Enhanced Wallet Connection Modal */}
      {showWalletOptions && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 max-w-md w-full border border-gray-700 animate-bounceIn">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold">Connect Wallet</h3>
              <button
                onClick={() => {
                  setShowWalletOptions(false);
                  setWalletError('');
                }}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {walletError && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 text-sm whitespace-pre-line">
                {walletError}
              </div>
            )}

            {isConnecting && (
              <div className="mb-4 p-3 bg-blue-500/20 border border-blue-500/30 rounded-lg text-blue-400 text-sm flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                <span>Connecting to wallet...</span>
              </div>
            )}

            <div className="space-y-4">
              <button
                onClick={connectLeatherWallet}
                disabled={isConnecting}
                className="w-full flex items-center space-x-4 p-4 bg-gradient-to-r from-orange-600/20 to-yellow-600/20 border border-orange-500/30 rounded-xl hover:border-orange-500/50 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-yellow-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">L</span>
                </div>
                <div className="text-left">
                  <div className="font-semibold">Leather Wallet</div>
                  <div className="text-sm text-gray-400">
                    {isConnecting ? 'Connecting...' : 'Connect using Leather'}
                  </div>
                </div>
              </button>

              <button
                onClick={connectMockWallet}
                disabled={isConnecting}
                className="w-full flex items-center space-x-4 p-4 bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30 rounded-xl hover:border-blue-500/50 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">🔧</span>
                </div>
                <div className="text-left">
                  <div className="font-semibold">Demo Wallet</div>
                  <div className="text-sm text-gray-400">Connect with mock wallet for testing</div>
                </div>
              </button>

              <button
                disabled
                className="w-full flex items-center space-x-4 p-4 bg-gray-700/20 border border-gray-600/30 rounded-xl opacity-50 cursor-not-allowed"
              >
                <div className="w-10 h-10 bg-gray-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">X</span>
                </div>
                <div className="text-left">
                  <div className="font-semibold">Xverse Wallet</div>
                  <div className="text-sm text-gray-400">Coming soon</div>
                </div>
              </button>
            </div>

            <div className="mt-6 text-center text-xs text-gray-400">
              <p>By connecting a wallet, you agree to our Terms of Service</p>
              <p className="mt-2">Make sure Leather wallet is unlocked before connecting</p>
            </div>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative z-10 px-6 py-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center space-y-8">
            <div className="space-y-2 animate-fadeInUp">
              <p className="text-blue-400 font-medium tracking-wide animate-pulse">🛡️ STACKGUARD</p>
              <h1 className="text-5xl lg:text-7xl font-bold leading-tight animate-slideInUp">
                <span className="bg-gradient-to-r from-white via-blue-200 to-purple-200 bg-clip-text text-transparent">
                  Advanced Blockchain Security
                </span>
              </h1>
            </div>

            <p className="text-xl text-gray-300 leading-relaxed max-w-4xl mx-auto animate-fadeInUp delay-300">
              The most comprehensive blockchain security platform powered by Stacks. Protect your transactions, analyze threats, and secure your DeFi interactions with advanced on-chain intelligence.
            </p>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm max-w-2xl mx-auto">
              <div className="flex items-center justify-center space-x-2 animate-bounceIn delay-500 hover:scale-110 transition-transform duration-300">
                <Search className="w-4 h-4 text-blue-400" />
                <span>Real-time Threat Detection</span>
              </div>
              <div className="flex items-center justify-center space-x-2 animate-bounceIn delay-700 hover:scale-110 transition-transform duration-300">
                <Users className="w-4 h-4 text-green-400" />
                <span>Community-Verified Reports</span>
              </div>
              <div className="flex items-center justify-center space-x-2 animate-bounceIn delay-900 hover:scale-110 transition-transform duration-300">
                <Zap className="w-4 h-4 text-yellow-400" />
                <span>Instant Address Analysis</span>
              </div>
              <div className="flex items-center justify-center space-x-2 animate-bounceIn delay-1000 hover:scale-110 transition-transform duration-300">
                <Globe className="w-4 h-4 text-purple-400" />
                <span>Cross-Chain Protection</span>
              </div>
            </div>

            <button
              onClick={() => document.getElementById('connect-wallet').scrollIntoView({ behavior: 'smooth' })}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 px-8 py-4 rounded-full font-semibold transition-all duration-300 transform hover:scale-110 flex items-center space-x-2 mx-auto animate-pulse hover:animate-none shadow-lg hover:shadow-blue-500/25"
            >
              <span>GET IN TOUCH</span>
              <Zap className="w-4 h-4 animate-bounce" />
            </button>
          </div>
        </div>
      </section>

      {/* Security Status Section - Updated with real-time data */}
      <section className="relative z-10 px-6 py-16">
        <div className="max-w-6xl mx-auto">
          <div className="bg-gradient-to-br from-gray-900/50 to-gray-800/30 backdrop-blur-xl rounded-3xl p-12 border border-gray-700/50 animate-slideInUp hover:shadow-2xl hover:shadow-blue-500/5 transition-all duration-500">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-bold animate-slideInLeft">🛡️ Security Status</h2>
              <div className="flex items-center space-x-4 animate-slideInRight">
                <button className="bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 px-4 py-2 rounded-full font-semibold transition-all duration-300 transform hover:scale-105 flex items-center space-x-2 shadow-lg hover:shadow-red-500/15">
                  <Flag className="w-4 h-4 animate-bounce" />
                  <span>Report Threat</span>
                </button>
                <div className="flex items-center space-x-3">
                  <div className={`w-4 h-4 rounded-full animate-pulse ${socket?.connected ? 'bg-green-400' : 'bg-yellow-400'}`}></div>
                  <span className={`text-lg font-medium ${socket?.connected ? 'text-green-400' : 'text-yellow-400'}`}>
                    {socket?.connected ? 'Connected to Network' : 'Connecting...'}
                  </span>
                </div>
                {isWalletConnected && (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 bg-blue-400 rounded-full animate-pulse"></div>
                    <span className="text-sm text-blue-400">Wallet Connected</span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
              <div className="text-center p-6 bg-black/30 rounded-2xl animate-fadeInUp delay-200 hover:scale-105 transition-transform duration-300 hover:bg-black/40">
                <div className="text-5xl font-bold text-red-400 mb-3 animate-countUp">{stats.threats.toLocaleString()}</div>
                <div className="text-lg text-gray-300">Threats Detected</div>
              </div>
              <div className="text-center p-6 bg-black/30 rounded-2xl animate-fadeInUp delay-400 hover:scale-105 transition-transform duration-300 hover:bg-black/40">
                <div className="text-5xl font-bold text-blue-400 mb-3 animate-countUp">{stats.addresses.toLocaleString()}</div>
                <div className="text-lg text-gray-300">Addresses Verified</div>
              </div>
              <div className="text-center p-6 bg-black/30 rounded-2xl animate-fadeInUp delay-600 hover:scale-105 transition-transform duration-300 hover:bg-black/40">
                <div className="text-5xl font-bold text-green-400 mb-3 animate-countUp">{stats.monitors}</div>
                <div className="text-lg text-gray-300">Active Monitors</div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-xl font-semibold mb-4 animate-slideInLeft">Recent Threat Activity</h3>
              {threats.map((threat, index) => (
                <div key={index} className="flex items-center justify-between p-6 bg-black/30 rounded-xl animate-slideInUp hover:bg-black/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg" style={{ animationDelay: `${800 + index * 200}ms` }}>
                  <div className="flex items-center space-x-4">
                    <div className={`w-4 h-4 rounded-full ${threat.color} animate-pulse`}></div>
                    <div>
                      <div className="text-lg font-medium">{threat.id} ({threat.type})</div>
                      <div className="text-sm text-gray-400">{threat.status}</div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className={`text-sm px-4 py-2 rounded-full font-medium transition-all duration-300 hover:scale-105 ${threat.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' :
                      threat.severity === 'HIGH' ? 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30' :
                        'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30'
                      }`}>
                      {threat.severity}
                    </span>
                    <button className="bg-gradient-to-r from-red-600/20 to-orange-600/20 hover:from-red-600/40 hover:to-orange-600/40 border border-red-500/30 px-3 py-1 rounded-full font-medium transition-all duration-300 transform hover:scale-105 flex items-center space-x-1">
                      <Flag className="w-3 h-3" />
                      <span className="text-xs">Flag</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Features */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
            {[
              { icon: Lock, text: 'Smart Contract Auditing' },
              { icon: BarChart3, text: 'DeFi Protocol Assessment' },
              { icon: AlertTriangle, text: 'Real-time Alerts' },
              { icon: Shield, text: 'Staking-based Governance' }
            ].map((item, index) => (
              <div key={index} className="bg-gradient-to-br from-gray-900/30 to-gray-800/20 backdrop-blur-xl rounded-xl p-6 border border-gray-700/30 hover:border-blue-500/30 transition-all duration-300 text-center animate-bounceIn hover:scale-105 hover:shadow-lg" style={{ animationDelay: `${1400 + index * 150}ms` }}>
                <item.icon className="w-8 h-8 text-blue-400 mb-3 mx-auto transition-transform duration-300 hover:scale-110" />
                <span className="text-sm font-medium">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo Warning */}
      <section className="relative z-10 px-6 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-orange-500/10 to-red-500/10 border border-orange-500/30 rounded-xl p-6 flex items-center space-x-4">
            <AlertTriangle className="w-6 h-6 text-orange-400 flex-shrink-0" />
            <p className="text-orange-200">
              ⚠️ Demo mode disabled - Contract required for live data
            </p>
          </div>
        </div>
      </section>

      {/* Enhanced Connect Wallet Section */}
      <section id="connect-wallet" className="relative z-10 px-6 py-12">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 backdrop-blur-xl rounded-2xl p-8 border border-blue-500/30 animate-slideInUp hover:shadow-2xl hover:shadow-blue-500/15 transition-all duration-500">
            <h2 className="text-3xl font-bold mb-4 animate-fadeInUp">🔗 Connect Wallet</h2>
            <p className="text-gray-300 mb-6 animate-fadeInUp delay-200">
              {isWalletConnected
                ? `Connected as ${walletAddress.slice(0, 8)}...${walletAddress.slice(-6)} - Access advanced security features and threat analysis.`
                : 'Connect your Stacks wallet to access advanced security features, submit threat reports, and help protect the blockchain ecosystem.'
              }
            </p>

            {isWalletConnected && (
              <div className="mb-6 p-4 bg-green-500/20 border border-green-500/30 rounded-lg">
                <div className="flex items-center justify-center space-x-2 text-green-400">
                  <CheckCircle className="w-5 h-5" />
                  <span>Wallet Successfully Connected</span>
                </div>
                <p className="text-sm text-gray-300 mt-2">
                  Full Address: {walletAddress}
                </p>
              </div>
            )}

            <button
              onClick={handleConnectWallet}
              disabled={isConnecting}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 px-8 py-3 rounded-full font-semibold transition-all duration-300 transform hover:scale-110 animate-bounceIn delay-400 shadow-lg hover:shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {isConnecting ? 'Connecting...' : isWalletConnected ? 'Disconnect Wallet' : 'Connect Wallet'}
            </button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative z-10 px-6 py-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 animate-fadeInUp">
            <h2 className="text-4xl font-bold mb-4">🚀 Advanced Security Features</h2>
            <p className="text-xl text-gray-300">Comprehensive protection for the blockchain ecosystem</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="bg-gradient-to-br from-gray-900/50 to-gray-800/30 backdrop-blur-xl rounded-2xl p-8 border border-gray-700/50 hover:border-blue-500/30 transition-all duration-500 transform hover:scale-105 animate-bounceIn hover:shadow-2xl hover:shadow-blue-500/5" style={{ animationDelay: `${index * 200}ms` }}>
                <feature.icon className="w-12 h-12 text-blue-400 mb-6 transition-transform duration-300 hover:scale-110 hover:rotate-6" />
                <h3 className="text-xl font-semibold mb-4">{feature.title}</h3>
                <p className="text-gray-300 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>        {/* Stats Section */}
      <section className="relative z-10 px-6 py-16">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { value: '10,000+', label: 'Protected Transactions' },
              { value: '500+', label: 'Verified Reporters' },
              { value: '99.9%', label: 'Uptime Guarantee' },
              { value: '24/7', label: 'Security Monitoring' }
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-300">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 px-6 py-16 border-t border-gray-800">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-6">
                <Shield className="w-6 h-6 text-blue-400" />
                <span className="text-lg font-bold">StackGuard</span>
              </div>
              <p className="text-gray-400 text-sm">
                Advanced blockchain security platform powered by Stacks
              </p>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Features</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>• Threat Intelligence</li>
                <li>• Address Analysis</li>
                <li>• DeFi Security</li>
                <li>• Cross-chain Monitoring</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Security</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>• Community Verification</li>
                <li>• Staking Governance</li>
                <li>• Real-time Alerts</li>
                <li>• Smart Contract Audits</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>• Documentation</li>
                <li>• API Reference</li>
                <li>• Security Reports</li>
                <li>• Community</li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-sm text-gray-400">
            © 2025 StackGuard. Securing the blockchain ecosystem
          </div>
        </div>
      </footer>
    </div>
  );
};
export default StackGuardLanding;
