import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema({
  // Basic job information
  title: {
    type: String,
    required: [true, 'Job title is required'],
    trim: true,
    maxlength: [100, 'Job title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Job description is required'],
    trim: true,
    maxlength: [2000, 'Job description cannot exceed 2000 characters']
  },
  company: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true,
    maxlength: [100, 'Company name cannot exceed 100 characters']
  },
  
  // Job details
  skills: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  location: {
    type: String,
    trim: true
  },
  jobType: {
    type: String,
    enum: ['full-time', 'part-time', 'contract', 'freelance', 'internship'],
    default: 'full-time'
  },
  experienceLevel: {
    type: String,
    enum: ['entry', 'junior', 'mid', 'senior', 'lead', 'executive'],
    default: 'mid'
  },
  
  // Compensation
  budget: {
    min: {
      type: Number,
      required: [true, 'Minimum budget is required']
    },
    max: {
      type: Number,
      required: [true, 'Maximum budget is required']
    },
    currency: {
      type: String,
      enum: ['USD', 'EUR', 'INR', 'ETH'],
      default: 'USD'
    }
  },
  
  // Job status and visibility
  status: {
    type: String,
    enum: ['active', 'paused', 'closed', 'draft'],
    default: 'active'
  },
  isRemote: {
    type: Boolean,
    default: false
  },
  isUrgent: {
    type: Boolean,
    default: false
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  
  // Blockchain payment verification
  paymentVerified: {
    type: Boolean,
    default: false
  },
  paymentTransaction: {
    hash: {
      type: String,
      trim: true
    },
    amount: {
      type: String,
      trim: true
    },
    timestamp: {
      type: Date
    }
  },
  
  // Relationships
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Job poster is required']
  },
  
  // Applications
  applications: [{
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    coverLetter: {
      type: String,
      trim: true,
      maxlength: [1000, 'Cover letter cannot exceed 1000 characters']
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'shortlisted', 'rejected', 'hired'],
      default: 'pending'
    }
  }],
  
  // Statistics
  stats: {
    views: {
      type: Number,
      default: 0
    },
    applications: {
      type: Number,
      default: 0
    },
    shares: {
      type: Number,
      default: 0
    }
  },
  
  // Tags and categories
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  category: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Indexes for better query performance
jobSchema.index({ title: 'text', description: 'text', company: 'text' });
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ skills: 1 });
jobSchema.index({ location: 1 });
jobSchema.index({ postedBy: 1 });
jobSchema.index({ 'budget.min': 1, 'budget.max': 1 });
jobSchema.index({ isRemote: 1 });
jobSchema.index({ isUrgent: 1 });
jobSchema.index({ isFeatured: 1 });

// Virtual for job summary
jobSchema.virtual('summary').get(function() {
  return {
    _id: this._id,
    title: this.title,
    company: this.company,
    location: this.location,
    jobType: this.jobType,
    budget: this.budget,
    skills: this.skills,
    status: this.status,
    isRemote: this.isRemote,
    isUrgent: this.isUrgent,
    isFeatured: this.isFeatured,
    stats: this.stats,
    createdAt: this.createdAt
  };
});

// Method to check if user has applied
jobSchema.methods.hasUserApplied = function(userId) {
  return this.applications.some(app => app.applicant.toString() === userId.toString());
};

// Method to add application
jobSchema.methods.addApplication = function(userId, coverLetter) {
  if (this.hasUserApplied(userId)) {
    throw new Error('User has already applied to this job');
  }
  
  this.applications.push({
    applicant: userId,
    coverLetter: coverLetter || ''
  });
  
  this.stats.applications += 1;
  return this.save();
};

// Method to update application status
jobSchema.methods.updateApplicationStatus = function(applicationId, status) {
  const application = this.applications.id(applicationId);
  if (!application) {
    throw new Error('Application not found');
  }
  
  application.status = status;
  return this.save();
};

// Static method to find active jobs
jobSchema.statics.findActive = function() {
  return this.find({ status: 'active' }).populate('postedBy', 'name avatar');
};

// Static method to find jobs by skills
jobSchema.statics.findBySkills = function(skills) {
  return this.find({
    status: 'active',
    skills: { $in: skills }
  }).populate('postedBy', 'name avatar');
};

// Static method to find jobs by location
jobSchema.statics.findByLocation = function(location) {
  return this.find({
    status: 'active',
    location: { $regex: location, $options: 'i' }
  }).populate('postedBy', 'name avatar');
};

// Static method to find remote jobs
jobSchema.statics.findRemote = function() {
  return this.find({
    status: 'active',
    isRemote: true
  }).populate('postedBy', 'name avatar');
};

const Job = mongoose.model('Job', jobSchema);

export default Job; 