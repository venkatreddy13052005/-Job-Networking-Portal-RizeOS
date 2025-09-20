import express from 'express';
import { body, validationResult } from 'express-validator';
import { ethers } from 'ethers';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Initialize provider based on network
const getProvider = () => {
  const network = process.env.ETHEREUM_NETWORK || 'sepolia';
  
  if (network === 'mainnet') {
    return new ethers.JsonRpcProvider(`https://mainnet.infura.io/v3/${process.env.INFURA_PROJECT_ID}`);
  } else if (network === 'sepolia') {
    return new ethers.JsonRpcProvider(`https://sepolia.infura.io/v3/${process.env.INFURA_PROJECT_ID}`);
  } else {
    // For local development or other networks
    return new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL || 'http://localhost:8545');
  }
};

// @desc    Get wallet connection status
// @route   GET /api/blockchain/status
// @access  Private
router.get('/status', protect, async (req, res) => {
  try {
    const user = req.user;
    
    res.json({
      success: true,
      data: {
        isConnected: !!user.walletAddress,
        walletAddress: user.walletAddress,
        network: process.env.ETHEREUM_NETWORK || 'sepolia',
        adminWallet: process.env.ADMIN_WALLET_ADDRESS
      }
    });
  } catch (error) {
    console.error('Get wallet status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while getting wallet status'
    });
  }
});

// @desc    Connect wallet
// @route   POST /api/blockchain/connect
// @access  Private
router.post('/connect', protect, [
  body('walletAddress')
    .matches(/^0x[a-fA-F0-9]{40}$/)
    .withMessage('Please provide a valid Ethereum address'),
  body('signature')
    .notEmpty()
    .withMessage('Signature is required'),
  body('message')
    .notEmpty()
    .withMessage('Message is required')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { walletAddress, signature, message } = req.body;

    // Verify signature
    const expectedMessage = `Connect wallet to RIZE Job Portal\nUser ID: ${req.user._id}\nTimestamp: ${Date.now()}`;
    
    if (message !== expectedMessage) {
      return res.status(400).json({
        success: false,
        message: 'Invalid message format'
      });
    }

    // Recover address from signature
    const recoveredAddress = ethers.verifyMessage(message, signature);
    
    if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid signature'
      });
    }

    // Check if wallet is already connected to another account
    const User = (await import('../models/User.js')).default;
    const existingUser = await User.findByWallet(walletAddress);
    
    if (existingUser && existingUser._id.toString() !== req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Wallet address already connected to another account'
      });
    }

    // Update user's wallet address
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { walletAddress: walletAddress.toLowerCase() },
      { new: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Wallet connected successfully',
      data: {
        user: updatedUser.toSafeObject()
      }
    });
  } catch (error) {
    console.error('Connect wallet error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while connecting wallet'
    });
  }
});

// @desc    Get wallet balance
// @route   GET /api/blockchain/balance
// @access  Private
router.get('/balance', protect, async (req, res) => {
  try {
    if (!req.user.walletAddress) {
      return res.status(400).json({
        success: false,
        message: 'No wallet connected'
      });
    }

    const provider = getProvider();
    const balance = await provider.getBalance(req.user.walletAddress);
    const balanceInEth = ethers.formatEther(balance);

    res.json({
      success: true,
      data: {
        balance: balanceInEth,
        balanceWei: balance.toString(),
        walletAddress: req.user.walletAddress
      }
    });
  } catch (error) {
    console.error('Get balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while getting wallet balance'
    });
  }
});

// @desc    Process payment for job posting
// @route   POST /api/blockchain/pay
// @access  Private
router.post('/pay', protect, [
  body('amount')
    .isFloat({ min: 0.001 })
    .withMessage('Amount must be at least 0.001 ETH'),
  body('transactionHash')
    .notEmpty()
    .withMessage('Transaction hash is required'),
  body('gasUsed')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Gas used must be a positive integer'),
  body('gasPrice')
    .optional()
    .isString()
    .withMessage('Gas price must be a string')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { amount, transactionHash, gasUsed, gasPrice } = req.body;

    if (!req.user.walletAddress) {
      return res.status(400).json({
        success: false,
        message: 'No wallet connected'
      });
    }

    const provider = getProvider();
    const adminWallet = process.env.ADMIN_WALLET_ADDRESS;

    if (!adminWallet) {
      return res.status(500).json({
        success: false,
        message: 'Admin wallet not configured'
      });
    }

    // Verify transaction
    try {
      const tx = await provider.getTransaction(transactionHash);
      
      if (!tx) {
        return res.status(400).json({
          success: false,
          message: 'Transaction not found'
        });
      }

      // Check if transaction is confirmed
      const receipt = await provider.getTransactionReceipt(transactionHash);
      
      if (!receipt || receipt.status === 0) {
        return res.status(400).json({
          success: false,
          message: 'Transaction failed or not confirmed'
        });
      }

      // Verify transaction details
      if (tx.from.toLowerCase() !== req.user.walletAddress.toLowerCase()) {
        return res.status(400).json({
          success: false,
          message: 'Transaction not from connected wallet'
        });
      }

      if (tx.to.toLowerCase() !== adminWallet.toLowerCase()) {
        return res.status(400).json({
          success: false,
          message: 'Transaction not sent to admin wallet'
        });
      }

      // Verify amount (with some tolerance for gas fees)
      const expectedAmount = ethers.parseEther(amount.toString());
      const actualAmount = tx.value;
      
      if (actualAmount < expectedAmount) {
        return res.status(400).json({
          success: false,
          message: 'Insufficient payment amount'
        });
      }

      // Log payment in database (optional)
      const Payment = (await import('../models/Payment.js')).default;
      await Payment.create({
        user: req.user._id,
        amount: amount,
        amountWei: actualAmount.toString(),
        transactionHash: transactionHash,
        gasUsed: gasUsed || receipt.gasUsed.toString(),
        gasPrice: gasPrice || tx.gasPrice.toString(),
        to: adminWallet,
        from: req.user.walletAddress,
        status: 'confirmed',
        blockNumber: receipt.blockNumber,
        timestamp: new Date()
      });

      res.json({
        success: true,
        message: 'Payment verified successfully',
        data: {
          transactionHash,
          amount,
          amountWei: actualAmount.toString(),
          gasUsed: gasUsed || receipt.gasUsed.toString(),
          blockNumber: receipt.blockNumber
        }
      });

    } catch (error) {
      console.error('Transaction verification error:', error);
      return res.status(400).json({
        success: false,
        message: 'Failed to verify transaction'
      });
    }

  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while processing payment'
    });
  }
});

// @desc    Get payment history
// @route   GET /api/blockchain/payments
// @access  Private
router.get('/payments', protect, async (req, res) => {
  try {
    const Payment = (await import('../models/Payment.js')).default;
    const payments = await Payment.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      data: {
        payments: payments.map(payment => payment.toObject())
      }
    });
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching payments'
    });
  }
});

// @desc    Get gas estimate for payment
// @route   POST /api/blockchain/estimate-gas
// @access  Private
router.post('/estimate-gas', protect, [
  body('amount')
    .isFloat({ min: 0.001 })
    .withMessage('Amount must be at least 0.001 ETH')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { amount } = req.body;
    const adminWallet = process.env.ADMIN_WALLET_ADDRESS;

    if (!adminWallet) {
      return res.status(500).json({
        success: false,
        message: 'Admin wallet not configured'
      });
    }

    const provider = getProvider();
    const amountWei = ethers.parseEther(amount.toString());

    // Create transaction object
    const tx = {
      to: adminWallet,
      value: amountWei,
      data: '0x' // Empty data for simple ETH transfer
    };

    // Estimate gas
    const gasEstimate = await provider.estimateGas(tx);
    const gasPrice = await provider.getFeeData();

    res.json({
      success: true,
      data: {
        gasEstimate: gasEstimate.toString(),
        gasPrice: gasPrice.gasPrice.toString(),
        maxFeePerGas: gasPrice.maxFeePerGas?.toString(),
        maxPriorityFeePerGas: gasPrice.maxPriorityFeePerGas?.toString(),
        estimatedTotal: (parseFloat(amount) + parseFloat(ethers.formatEther(gasEstimate * gasPrice.gasPrice))).toFixed(6)
      }
    });
  } catch (error) {
    console.error('Estimate gas error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while estimating gas'
    });
  }
});

export default router; 