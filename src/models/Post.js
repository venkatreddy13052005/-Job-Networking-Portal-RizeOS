import mongoose from 'mongoose';

const postSchema = new mongoose.Schema({
  // Post content
  content: {
    type: String,
    required: [true, 'Post content is required'],
    trim: true,
    maxlength: [1000, 'Post content cannot exceed 1000 characters']
  },
  
  // Post type
  type: {
    type: String,
    enum: ['update', 'achievement', 'job-seeking', 'hiring', 'advice', 'general'],
    default: 'general'
  },
  
  // Author
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Post author is required']
  },
  
  // Media attachments
  media: [{
    type: {
      type: String,
      enum: ['image', 'video', 'document'],
      default: 'image'
    },
    url: {
      type: String,
      required: true
    },
    caption: {
      type: String,
      trim: true
    }
  }],
  
  // Tags and mentions
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  mentions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Job-related fields (for job-seeking and hiring posts)
  jobRelated: {
    title: {
      type: String,
      trim: true
    },
    company: {
      type: String,
      trim: true
    },
    location: {
      type: String,
      trim: true
    },
    skills: [{
      type: String,
      trim: true,
      lowercase: true
    }],
    budget: {
      min: Number,
      max: Number,
      currency: {
        type: String,
        enum: ['USD', 'EUR', 'INR', 'ETH'],
        default: 'USD'
      }
    }
  },
  
  // Engagement
  likes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  shares: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Visibility and status
  isPublic: {
    type: Boolean,
    default: true
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['active', 'hidden', 'deleted'],
    default: 'active'
  }
}, {
  timestamps: true
});

// Indexes for better query performance
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ type: 1, createdAt: -1 });
postSchema.index({ tags: 1 });
postSchema.index({ status: 1, isPublic: 1 });
postSchema.index({ content: 'text' });

// Virtual for engagement count
postSchema.virtual('likeCount').get(function() {
  return this.likes.length;
});

postSchema.virtual('commentCount').get(function() {
  return this.comments.length;
});

postSchema.virtual('shareCount').get(function() {
  return this.shares.length;
});

// Virtual for post summary
postSchema.virtual('summary').get(function() {
  return {
    _id: this._id,
    content: this.content,
    type: this.type,
    author: this.author,
    tags: this.tags,
    likeCount: this.likeCount,
    commentCount: this.commentCount,
    shareCount: this.shareCount,
    createdAt: this.createdAt
  };
});

// Method to check if user has liked
postSchema.methods.hasUserLiked = function(userId) {
  return this.likes.some(like => like.user.toString() === userId.toString());
};

// Method to toggle like
postSchema.methods.toggleLike = function(userId) {
  const existingLike = this.likes.find(like => like.user.toString() === userId.toString());
  
  if (existingLike) {
    this.likes = this.likes.filter(like => like.user.toString() !== userId.toString());
  } else {
    this.likes.push({ user: userId });
  }
  
  return this.save();
};

// Method to add comment
postSchema.methods.addComment = function(userId, content) {
  this.comments.push({
    user: userId,
    content: content
  });
  
  return this.save();
};

// Method to share post
postSchema.methods.share = function(userId) {
  const existingShare = this.shares.find(share => share.user.toString() === userId.toString());
  
  if (!existingShare) {
    this.shares.push({ user: userId });
  }
  
  return this.save();
};

// Static method to find posts by user
postSchema.statics.findByUser = function(userId) {
  return this.find({
    author: userId,
    status: 'active'
  }).populate('author', 'name avatar').sort({ createdAt: -1 });
};

// Static method to find posts by type
postSchema.statics.findByType = function(type) {
  return this.find({
    type: type,
    status: 'active',
    isPublic: true
  }).populate('author', 'name avatar').sort({ createdAt: -1 });
};

// Static method to find posts by tags
postSchema.statics.findByTags = function(tags) {
  return this.find({
    tags: { $in: tags },
    status: 'active',
    isPublic: true
  }).populate('author', 'name avatar').sort({ createdAt: -1 });
};

// Static method to get feed posts
postSchema.statics.getFeed = function(userId, following = []) {
  const userIds = [userId, ...following];
  
  return this.find({
    author: { $in: userIds },
    status: 'active',
    isPublic: true
  }).populate('author', 'name avatar').sort({ createdAt: -1 });
};

const Post = mongoose.model('Post', postSchema);

export default Post; 