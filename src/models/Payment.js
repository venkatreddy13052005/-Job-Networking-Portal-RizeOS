import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  // User who made the payment
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Payment details
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  amountWei: {
    type: String,
    required: true
  },
  currency: {
    type: String,
    enum: ['ETH', 'MATIC', 'SOL'],
    default: 'ETH'
  },
  
  // Transaction details
  transactionHash: {
    type: String,
    required: true,
    unique: true
  },
  blockNumber: {
    type: Number,
    required: true
  },
  gasUsed: {
    type: String,
    required: true
  },
  gasPrice: {
    type: String,
    required: true
  },
  
  // Wallet addresses
  from: {
    type: String,
    required: true,
    match: [/^0x[a-fA-F0-9]{40}$/, 'Please provide a valid Ethereum address']
  },
  to: {
    type: String,
    required: true,
    match: [/^0x[a-fA-F0-9]{40}$/, 'Please provide a valid Ethereum address']
  },
  
  // Payment status
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'failed', 'refunded'],
    default: 'pending'
  },
  
  // Payment purpose
  purpose: {
    type: String,
    enum: ['job_posting', 'premium_subscription', 'featured_listing', 'other'],
    default: 'job_posting'
  },
  
  // Related job (if payment is for job posting)
  relatedJob: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job'
  },
  
  // Network information
  network: {
    type: String,
    enum: ['mainnet', 'sepolia', 'polygon', 'solana'],
    default: 'sepolia'
  },
  
  // Additional metadata
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

// Indexes for better query performance
paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ transactionHash: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ purpose: 1 });
paymentSchema.index({ network: 1 });
paymentSchema.index({ createdAt: -1 });

// Virtual for payment summary
paymentSchema.virtual('summary').get(function() {
  return {
    _id: this._id,
    amount: this.amount,
    currency: this.currency,
    transactionHash: this.transactionHash,
    status: this.status,
    purpose: this.purpose,
    network: this.network,
    createdAt: this.createdAt
  };
});

// Method to mark payment as confirmed
paymentSchema.methods.confirm = function() {
  this.status = 'confirmed';
  return this.save();
};

// Method to mark payment as failed
paymentSchema.methods.fail = function() {
  this.status = 'failed';
  return this.save();
};

// Method to refund payment
paymentSchema.methods.refund = function() {
  this.status = 'refunded';
  return this.save();
};

// Static method to get user's payment history
paymentSchema.statics.findByUser = function(userId, limit = 20) {
  return this.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Static method to get confirmed payments
paymentSchema.statics.findConfirmed = function() {
  return this.find({ status: 'confirmed' })
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
};

// Static method to get payments by purpose
paymentSchema.statics.findByPurpose = function(purpose) {
  return this.find({ purpose })
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
};

// Static method to get total revenue
paymentSchema.statics.getTotalRevenue = function() {
  return this.aggregate([
    { $match: { status: 'confirmed' } },
    {
      $group: {
        _id: '$currency',
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);
};

// Static method to get revenue by date range
paymentSchema.statics.getRevenueByDateRange = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        status: 'confirmed',
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
        },
        revenue: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment; 