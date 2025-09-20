import express from 'express';
import { body, query, validationResult } from 'express-validator';
import Job from '../models/Job.js';
import User from '../models/User.js';
import { protect, requireActive, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// ----------------------
// Get user's posted jobs
// ----------------------
router.get('/my-jobs', protect, requireActive, async (req, res) => {
  try {
    const jobs = await Job.find({ postedBy: req.user._id })
      .populate('postedBy', 'name avatar')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { jobs: jobs.map(job => job.toObject()) }
    });
  } catch (error) {
    console.error('Get my jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching your jobs'
    });
  }
});

// ----------------------------
// Get user's applied jobs
// Must be BEFORE /:id route
// ----------------------------
router.get('/my-applications', protect, requireActive, async (req, res) => {
  try {
    const jobs = await Job.find({
      'applications.applicant': req.user._id
    })
      .populate('postedBy', 'name avatar company')
      .sort({ createdAt: -1 });

    const applications = jobs
      .map(job => {
        if (!job.applications || job.applications.length === 0) return null;

        const application = job.applications.find(
          app => app.applicant && app.applicant.toString() === req.user._id.toString()
        );
        if (!application) return null;

        return {
          job: {
            _id: job._id,
            title: job.title,
            company: job.company,
            location: job.location,
            postedBy: job.postedBy
          },
          application: {
            _id: application._id,
            coverLetter: application.coverLetter,
            status: application.status,
            appliedAt: application.appliedAt
          }
        };
      })
      .filter(a => a !== null);

    res.json({ success: true, data: { applications } });
  } catch (error) {
    console.error('Get my applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching your applications'
    });
  }
});

// ----------------------
// Get job by ID
// ----------------------
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('postedBy', 'name avatar isVerified bio linkedinUrl')
      .populate('applications.applicant', 'name avatar email');

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Increment view count
    job.stats.views += 1;
    await job.save();

    // Check if user has applied
    const jobObj = job.toObject();
    jobObj.hasApplied = req.user ? job.hasUserApplied(req.user._id) : false;

    res.json({ success: true, data: { job: jobObj } });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching job'
    });
  }
});

// ----------------------
// Get all jobs with filters
// ----------------------
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      location,
      skills,
      jobType,
      experienceLevel,
      isRemote,
      minBudget,
      maxBudget,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = { status: 'active' };

    if (search) filter.$text = { $search: search };
    if (location) filter.location = { $regex: location, $options: 'i' };
    if (skills && skills.length) filter.skills = { $in: skills.map(s => s.toLowerCase()) };
    if (jobType) filter.jobType = jobType;
    if (experienceLevel) filter.experienceLevel = experienceLevel;
    if (isRemote !== undefined) filter.isRemote = isRemote === 'true';
    if (minBudget || maxBudget) {
      filter['budget.min'] = {};
      if (minBudget) filter['budget.min'].$gte = parseFloat(minBudget);
      if (maxBudget) filter['budget.max'] = { $lte: parseFloat(maxBudget) };
    }

    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const jobs = await Job.find(filter)
      .populate('postedBy', 'name avatar isVerified')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Job.countDocuments(filter);

    const jobsWithApplicationStatus = jobs.map(job => {
      const jobObj = job.toObject();
      jobObj.hasApplied = req.user ? job.hasUserApplied(req.user._id) : false;
      return jobObj;
    });

    res.json({
      success: true,
      data: {
        jobs: jobsWithApplicationStatus,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Get jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching jobs'
    });
  }
});

// @desc    Create new job (requires payment verification)
// @route   POST /api/jobs
// @access  Private
router.post('/', protect, requireActive, [
  body('title')
    .trim()
    .isLength({ min: 5, max: 100 })
    .withMessage('Job title must be between 5 and 100 characters'),
  body('description')
    .trim()
    .isLength({ min: 20, max: 2000 })
    .withMessage('Job description must be between 20 and 2000 characters'),
  body('company')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Company name must be between 2 and 100 characters'),
  body('skills')
    .isArray({ min: 1 })
    .withMessage('At least one skill is required'),
  body('location')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Location must be between 2 and 100 characters'),
  body('jobType')
    .isIn(['full-time', 'part-time', 'contract', 'freelance', 'internship'])
    .withMessage('Invalid job type'),
  body('experienceLevel')
    .isIn(['entry', 'junior', 'mid', 'senior', 'lead', 'executive'])
    .withMessage('Invalid experience level'),
  body('budget.min')
    .isFloat({ min: 0 })
    .withMessage('Minimum budget must be a positive number'),
  body('budget.max')
    .isFloat({ min: 0 })
    .withMessage('Maximum budget must be a positive number'),
  body('budget.currency')
    .isIn(['USD', 'EUR', 'INR', 'ETH'])
    .withMessage('Invalid currency'),
  body('paymentTransactionHash')
    .notEmpty()
    .withMessage('Payment transaction hash is required'),
  body('paymentAmount')
    .notEmpty()
    .withMessage('Payment amount is required')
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

    const {
      title,
      description,
      company,
      skills,
      location,
      jobType,
      experienceLevel,
      budget,
      isRemote = false,
      isUrgent = false,
      tags = [],
      category,
      paymentTransactionHash,
      paymentAmount
    } = req.body;

    // Verify budget range
    if (budget.min > budget.max) {
      return res.status(400).json({
        success: false,
        message: 'Minimum budget cannot be greater than maximum budget'
      });
    }

    // Create job with payment verification
    const job = await Job.create({
      title,
      description,
      company,
      skills: skills.map(skill => skill.toLowerCase()),
      location,
      jobType,
      experienceLevel,
      budget,
      isRemote,
      isUrgent,
      tags: tags.map(tag => tag.toLowerCase()),
      category,
      postedBy: req.user._id,
      paymentVerified: true, // Will be verified by blockchain middleware
      paymentTransaction: {
        hash: paymentTransactionHash,
        amount: paymentAmount,
        timestamp: new Date()
      }
    });

    // Update user stats
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'stats.jobsPosted': 1 }
    });

    // Populate postedBy field
    await job.populate('postedBy', 'name avatar isVerified');

    res.status(201).json({
      success: true,
      message: 'Job posted successfully',
      data: {
        job: job.toObject()
      }
    });
  } catch (error) {
    console.error('Create job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating job'
    });
  }
});

// @desc    Update job
// @route   PUT /api/jobs/:id
// @access  Private
router.put('/:id', protect, requireActive, [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 100 })
    .withMessage('Job title must be between 5 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 20, max: 2000 })
    .withMessage('Job description must be between 20 and 2000 characters'),
  body('company')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Company name must be between 2 and 100 characters'),
  body('location')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Location must be between 2 and 100 characters')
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

    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Check if user owns the job
    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this job'
      });
    }

    // Update job
    const updatedJob = await Job.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('postedBy', 'name avatar isVerified');

    res.json({
      success: true,
      message: 'Job updated successfully',
      data: {
        job: updatedJob.toObject()
      }
    });
  } catch (error) {
    console.error('Update job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating job'
    });
  }
});

// @desc    Apply to job
// @route   POST /api/jobs/:id/apply
// @access  Private
router.post('/:id/apply', protect, requireActive, [
  body('coverLetter')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Cover letter cannot exceed 1000 characters')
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

    const { coverLetter } = req.body;

    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    if (job.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Job is not accepting applications'
      });
    }

    // Check if user has already applied
    if (job.hasUserApplied(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied to this job'
      });
    }

    // Add application
    await job.addApplication(req.user._id, coverLetter);

    // Update user stats
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'stats.jobsApplied': 1 }
    });

    res.json({
      success: true,
      message: 'Application submitted successfully'
    });
  } catch (error) {
    console.error('Apply to job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while applying to job'
    });
  }
});

// @desc    Get user's posted jobs
// @route   GET /api/jobs/my-jobs
// @access  Private
router.get('/my-jobs', protect, requireActive, async (req, res) => {
  try {
    const jobs = await Job.find({ postedBy: req.user._id })
      .populate('postedBy', 'name avatar')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        jobs: jobs.map(job => job.toObject())
      }
    });
  } catch (error) {
    console.error('Get my jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching your jobs'
    });
  }
});

router.get('/my-applications', protect, requireActive, async (req, res) => {
  try {
    const jobs = await Job.find({
      'applications.applicant': req.user._id
    }).populate('postedBy', 'name avatar company').sort({ createdAt: -1 });

    const applications = jobs.map(job => {
      if (!job.applications || job.applications.length === 0) return null;

      const application = job.applications.find(
        app => app.applicant && app.applicant.toString() === req.user._id.toString()
      );

      if (!application) return null;

      return {
        job: {
          _id: job._id,
          title: job.title,
          company: job.company,
          location: job.location,
          postedBy: job.postedBy
        },
        application: {
          _id: application._id,
          coverLetter: application.coverLetter,
          status: application.status,
          appliedAt: application.appliedAt
        }
      };
    }).filter(a => a !== null);

    res.json({ success: true, data: { applications } });
  } catch (error) {
    console.error('Get my applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching your applications'
    });
  }
});


// @desc    Delete a job
// @route   DELETE /api/jobs/:id
// @access  Private
router.delete('/:id', protect, requireActive, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found' 
      });
    }

    // Only the user who posted the job can delete it
    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this job'
      });
    }

    await job.deleteOne();

    // Optionally update user stats
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'stats.jobsPosted': -1 }
    });

    res.json({
      success: true,
      message: 'Job deleted successfully'
    });
  } catch (error) {
    console.error('Delete job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting job'
    });
  }
});


export default router;