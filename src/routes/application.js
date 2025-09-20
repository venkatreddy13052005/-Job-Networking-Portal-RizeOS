import express from 'express';
import { protect } from '../middleware/auth.js';
import Job from '../models/Job.js';
import mongoose from 'mongoose';

const router = express.Router();

// Get jobs that the user has applied to
router.get('/my-applications', protect, async (req, res) => {
  try {
    const userId = mongoose.Types.ObjectId(req.user._id);

    // Find jobs where user is in applications array
    const jobs = await Job.find({ 'applications.applicant': userId })
      .populate('postedBy', 'name avatar company')
      .sort({ createdAt: -1 });

    // Format response
    const appliedJobs = jobs.map(job => {
      const application = job.applications.find(app => app.applicant.equals(userId));
      return {
        job: {
          _id: job._id,
          title: job.title,
          company: job.company,
          location: job.location,
          postedBy: job.postedBy,
        },
        application: {
          _id: application._id,
          coverLetter: application.coverLetter,
          status: application.status,
          appliedAt: application.appliedAt,
        }
      };
    });

    res.json({ success: true, data: { applications: appliedJobs } });
  } catch (error) {
    console.error('Get my applications error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching applied jobs' });
  }
});

export default router;
