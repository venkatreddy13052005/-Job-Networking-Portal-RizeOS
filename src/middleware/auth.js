import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Helper function to get data source (MongoDB or mock)
const getDataSource = () => {
  if (global.mockDB) {
    return {
      isMock: true,
      users: global.mockDB.users
    };
  }
  return {
    isMock: false,
    model: User
  };
};

// Middleware to protect routes
export const protect = async (req, res, next) => {
  let token;

  // Check for token in headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get data source (MongoDB or mock)
      const dataSource = getDataSource();
      
      if (dataSource.isMock) {
        // Get user from mock database
        const user = dataSource.users.find(user => user._id === decoded.id);
        
        if (!user) {
          return res.status(401).json({ 
            success: false, 
            message: 'User not found' 
          });
        }
        
        // Remove password from user object
        const { password, ...userWithoutPassword } = user;
        req.user = userWithoutPassword;
      } else {
        // Get user from MongoDB
        req.user = await User.findById(decoded.id).select('-password');
        
        if (!req.user) {
          return res.status(401).json({ 
            success: false, 
            message: 'User not found' 
          });
        }
      }

      next();
    } catch (error) {
      console.error('Token verification error:', error);
      return res.status(401).json({ 
        success: false, 
        message: 'Not authorized, token failed' 
      });
    }
  }

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Not authorized, no token' 
    });
  }
};

// Middleware to check if user is active
export const requireActive = async (req, res, next) => {
  if (!req.user.isActive) {
    return res.status(403).json({ 
      success: false, 
      message: 'Account is deactivated' 
    });
  }
  next();
};

// Middleware to check if user is verified
export const requireVerified = async (req, res, next) => {
  if (!req.user.isVerified) {
    return res.status(403).json({ 
      success: false, 
      message: 'Account not verified' 
    });
  }
  next();
};

// Middleware to check subscription
export const requireSubscription = (subscriptionType = 'premium') => {
  return async (req, res, next) => {
    const user = req.user;
    
    if (user.subscription.type === 'free') {
      return res.status(403).json({ 
        success: false, 
        message: `${subscriptionType} subscription required` 
      });
    }

    if (user.subscription.expiresAt && new Date() > user.subscription.expiresAt) {
      return res.status(403).json({ 
        success: false, 
        message: 'Subscription expired' 
      });
    }

    next();
  };
};

// Optional auth middleware (doesn't fail if no token)
export const optionalAuth = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get data source (MongoDB or mock)
      const dataSource = getDataSource();
      
      if (dataSource.isMock) {
        // Get user from mock database
        const user = dataSource.users.find(user => user._id === decoded.id);
        
        if (user) {
          // Remove password from user object
          const { password, ...userWithoutPassword } = user;
          req.user = userWithoutPassword;
        }
      } else {
        // Get user from MongoDB
        req.user = await User.findById(decoded.id).select('-password');
      }
    } catch (error) {
      // Token is invalid but we don't fail the request
      console.error('Invalid token in optional auth:', error);
    }
  }

  next();
};