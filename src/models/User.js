import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  // Authentication fields
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true, // ✅ unique ensures index automatically
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long']
  },
  
  // Profile fields
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  bio: {
    type: String,
    trim: true,
    maxlength: [500, 'Bio cannot exceed 500 characters']
  },
  linkedinUrl: {
    type: String,
    trim: true,
    match: [/^https?:\/\/(www\.)?linkedin\.com\/in\/[\w\-_À-ÿ%]+\/?$/, 'Please enter a valid LinkedIn URL']
  },
  skills: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  location: {
    type: String,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  
  // Blockchain fields
  walletAddress: {
    type: String,
    trim: true,
    unique: true, // ✅ add uniqueness if needed
    match: [/^0x[a-fA-F0-9]{40}$/, 'Please enter a valid Ethereum address']
  },
  
  // Account status
  isVerified: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Subscription fields
  subscription: {
    type: {
      type: String,
      enum: ['free', 'premium', 'enterprise'],
      default: 'free'
    },
    expiresAt: {
      type: Date
    }
  },
  
  // Statistics
  stats: {
    jobsPosted: { type: Number, default: 0 },
    jobsApplied: { type: Number, default: 0 },
    connections: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Keep only non-conflicting indexes
userSchema.index({ skills: 1 });
userSchema.index({ location: 1 });

// Virtual for public profile (excludes sensitive data)
userSchema.virtual('publicProfile').get(function() {
  return {
    _id: this._id,
    name: this.name,
    bio: this.bio,
    linkedinUrl: this.linkedinUrl,
    skills: this.skills,
    location: this.location,
    avatar: this.avatar,
    walletAddress: this.walletAddress,
    isVerified: this.isVerified,
    stats: this.stats,
    createdAt: this.createdAt
  };
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to get user without sensitive data
userSchema.methods.toSafeObject = function() {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

// Static methods
userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

userSchema.statics.findByWallet = function(walletAddress) {
  return this.findOne({ walletAddress: walletAddress.toLowerCase() });
};

const User = mongoose.model('User', userSchema);
export default User;
