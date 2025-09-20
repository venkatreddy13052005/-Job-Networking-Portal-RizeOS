import express from 'express';
import mongoose from 'mongoose';
import Application from '../models/Application.js';
import Job from '../models/Job.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Apply to a job
router.post('/:jobId/apply', protect, async (req, res) => {
  try {
    const { jobId } = req.params;
    const userId = mongoose.Types.ObjectId(req.user._id);

    // Check if job exists
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    // Check if user already applied
    const existing = await Application.findOne({ jobId, userId });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Already applied to this job' });
    }

    // Create application
    const application = await Application.create({
      jobId,
      userId,
      coverLetter: req.body.coverLetter || ''
    });

    // Update Job's applications array (if needed)
    job.applications.push({ applicant: userId, coverLetter: req.body.coverLetter || '' });
    job.stats.applications = job.applications.length;
    await job.save();

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: {
        applicationId: application._id,
        jobId,
        hasApplied: true
      }
    });
  } catch (error) {
    console.error('Apply to job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while applying to job'
    });
  }
});

export default router;
