import express from 'express';
import { body, validationResult } from 'express-validator';
import OpenAI from 'openai';
import { protect } from '../middleware/auth.js';
import User from '../models/User.js';
import Job from '../models/Job.js';

const router = express.Router();

// Initialize OpenAI client with OpenRouter base URL
let openai;
try {
  openai = new OpenAI({
    // Your .env OPENAI_API_KEY now points to OpenRouter
    apiKey: process.env.OPENAI_API_KEY || 'sk-mock-key-for-development',
    // Set the base URL to OpenRouter's API
    baseURL: "https://openrouter.ai/api/v1",
  });
  console.log('OpenAI client initialized with OpenRouter successfully');
} catch (error) {
  console.error('Error initializing OpenAI client:', error.message);
  // Create a mock OpenAI client for development
  openai = {
    chat: {
      completions: {
        create: async () => ({
          choices: [{ message: { content: JSON.stringify(['javascript', 'react', 'node.js']) } }]
        })
      }
    }
  };
  console.log('Using mock OpenAI client for development');
}

// @desc    Extract skills from text (bio, resume, etc.)
// @route   POST /api/ai/extract-skills
// @access  Private
router.post('/extract-skills', protect, [
  body('text')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Text must be between 10 and 2000 characters')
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

    const { text } = req.body;

    // Use OpenAI to extract skills
    const completion = await openai.chat.completions.create({
      // Using a free model from OpenRouter
      model: "deepseek/deepseek-chat-v3.1:free",
      messages: [
        {
          role: "system",
          content: `You are a skill extraction expert. Extract technical skills, programming languages, frameworks, tools, and technologies from the given text. Return only a JSON array of skills in lowercase, without duplicates. Focus on technical and professional skills relevant to job applications.`
        },
        {
          role: "user",
          content: `Extract skills from this text: "${text}"`
        }
      ],
      temperature: 0.3,
      max_tokens: 200
    });

    let skills = [];
    try {
      const responseText = completion.choices[0].message.content;
      skills = JSON.parse(responseText);
      
      if (!Array.isArray(skills)) {
        skills = [];
      }
    } catch (parseError) {
      console.error('Failed to parse skills from AI response:', parseError);
      // Fallback: extract common skills using regex
      const commonSkills = [
        'javascript', 'python', 'java', 'react', 'node.js', 'mongodb', 'sql',
        'aws', 'docker', 'kubernetes', 'git', 'html', 'css', 'typescript',
        'angular', 'vue.js', 'php', 'ruby', 'go', 'rust', 'c++', 'c#',
        'machine learning', 'ai', 'data science', 'blockchain', 'ethereum',
        'solidity', 'web3', 'devops', 'agile', 'scrum', 'ui/ux', 'figma'
      ];
      
      const textLower = text.toLowerCase();
      skills = commonSkills.filter(skill => textLower.includes(skill));
    }

    res.json({
      success: true,
      data: {
        skills: skills.slice(0, 10), // Limit to top 10 skills
        count: skills.length
      }
    });
  } catch (error) {
    console.error('Extract skills error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while extracting skills'
    });
  }
});

// @desc    Get job matches for user
// @route   POST /api/ai/match-jobs
// @access  Private
router.post('/match-jobs', protect, [
  body('limit')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Limit must be between 1 and 20')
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

    const { limit = 10 } = req.body;
    const user = await User.findById(req.user._id);

    if (!user.skills || user.skills.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No skills found in user profile'
      });
    }

    // Get active jobs
    const jobs = await Job.find({ status: 'active' })
      .populate('postedBy', 'name avatar isVerified')
      .limit(50); // Get more jobs for better matching

    if (jobs.length === 0) {
      return res.json({
        success: true,
        data: {
          matches: [],
          message: 'No jobs available for matching'
        }
      });
    }

    // Calculate match scores using OpenAI
    const matchPromises = jobs.map(async (job) => {
      try {
        const userSkillsText = user.skills.join(', ');
        const jobSkillsText = job.skills.join(', ');
        const userBio = user.bio || '';

        const completion = await openai.chat.completions.create({
          // Using a free model from OpenRouter
          model: "deepseek/deepseek-chat-v3.1:free",
          messages: [
            {
              role: "system",
              content: `You are a job matching expert. Rate the match between a candidate and a job on a scale of 0-100. Consider skills overlap, experience level, and job requirements. Return only a JSON object with 'score' (number 0-100) and 'reason' (string explaining the score).`
            },
            {
              role: "user",
              content: `Candidate skills: ${userSkillsText}
Candidate bio: ${userBio}
Job title: ${job.title}
Job description: ${job.description}
Job skills: ${jobSkillsText}
Job experience level: ${job.experienceLevel}

Rate the match and explain why.`
            }
          ],
          temperature: 0.3,
          max_tokens: 150
        });

        let matchScore = 0;
        let reason = 'Unable to calculate match score';

        try {
          const responseText = completion.choices[0].message.content;
          const matchData = JSON.parse(responseText);
          matchScore = matchData.score || 0;
          reason = matchData.reason || 'Match calculated';
        } catch (parseError) {
          // Fallback: simple skill overlap calculation
          const userSkillsSet = new Set(user.skills.map(s => s.toLowerCase()));
          const jobSkillsSet = new Set(job.skills.map(s => s.toLowerCase()));
          const intersection = new Set([...userSkillsSet].filter(x => jobSkillsSet.has(x)));
          const union = new Set([...userSkillsSet, ...jobSkillsSet]);
          matchScore = Math.round((intersection.size / union.size) * 100);
          reason = `Skill overlap: ${intersection.size}/${union.size} skills match`;
        }

        return {
          job: job.toObject(),
          matchScore,
          reason,
          hasApplied: job.hasUserApplied(req.user._id)
        };
      } catch (error) {
        console.error('Error calculating match for job:', job._id, error);
        return {
          job: job.toObject(),
          matchScore: 0,
          reason: 'Error calculating match',
          hasApplied: job.hasUserApplied(req.user._id)
        };
      }
    });

    const matches = await Promise.all(matchPromises);

    // Sort by match score and limit results
    const sortedMatches = matches
      .filter(match => match.matchScore > 0)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, limit);

    res.json({
      success: true,
      data: {
        matches: sortedMatches,
        totalJobs: jobs.length,
        matchedJobs: sortedMatches.length
      }
    });
  } catch (error) {
    console.error('Match jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while matching jobs'
    });
  }
});

// @desc    Get smart suggestions (jobs, connections, skills)
// @route   POST /api/ai/suggestions
// @access  Private
router.post('/suggestions', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Get user's skills and recent activity
    const userSkills = user.skills || [];
    const userBio = user.bio || '';

    // Get recent jobs and users for suggestions
    const recentJobs = await Job.find({ status: 'active' })
      .populate('postedBy', 'name avatar skills')
      .sort({ createdAt: -1 })
      .limit(20);

    // Generate AI-powered suggestions
    const suggestions = {
      recommendedSkills: [],
      careerAdvice: '',
      trendingSkills: [],
      connections: []
    };

    try {
      // Get skill recommendations
      const skillCompletion = await openai.chat.completions.create({
        // Using a free model from OpenRouter
        model: "deepseek/deepseek-chat-v3.1:free",
        messages: [
          {
            role: "system",
            content: `You are a career advisor. Suggest 3-5 skills that would complement the user's current skills and help them advance in their career. Return only a JSON array of skill names.`
          },
          {
            role: "user",
            content: `User skills: ${userSkills.join(', ')}
User bio: ${userBio}
Suggest complementary skills.`
          }
        ],
        temperature: 0.5,
        max_tokens: 100
      });

      try {
        const skillResponse = skillCompletion.choices[0].message.content;
        suggestions.recommendedSkills = JSON.parse(skillResponse);
      } catch (parseError) {
        // Fallback suggestions
        suggestions.recommendedSkills = ['machine learning', 'cloud computing', 'devops'];
      }

      // Get career advice
      const adviceCompletion = await openai.chat.completions.create({
        // Using a free model from OpenRouter
        model: "deepseek/deepseek-chat-v3.1:free",
        messages: [
          {
            role: "system",
            content: `You are a career advisor. Provide one specific, actionable piece of career advice based on the user's profile. Keep it under 100 words.`
          },
          {
            role: "user",
            content: `User skills: ${userSkills.join(', ')}
User bio: ${userBio}
Provide career advice.`
          }
        ],
        temperature: 0.7,
        max_tokens: 150
      });

      suggestions.careerAdvice = adviceCompletion.choices[0].message.content;

    } catch (aiError) {
      console.error('AI suggestions error:', aiError);
      // Fallback suggestions
      suggestions.recommendedSkills = ['machine learning', 'cloud computing', 'devops'];
      suggestions.careerAdvice = 'Consider expanding your skill set with emerging technologies to stay competitive in the job market.';
    }

    // Get trending skills from recent jobs
    const allJobSkills = recentJobs.flatMap(job => job.skills);
    const skillFrequency = {};
    allJobSkills.forEach(skill => {
      skillFrequency[skill] = (skillFrequency[skill] || 0) + 1;
    });
    
    suggestions.trendingSkills = Object.entries(skillFrequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([skill]) => skill);

    // Suggest connections based on skill overlap
    const similarUsers = await User.find({
      _id: { $ne: user._id },
      skills: { $in: userSkills },
      isActive: true
    })
      .select('name avatar skills bio location')
      .limit(10);
    
    suggestions.connections = similarUsers
      .map(user => ({
        _id: user._id,
        name: user.name,
        avatar: user.avatar,
        skills: user.skills,
        location: user.location,
        skillOverlap: user.skills.filter(skill => userSkills.includes(skill)).length
      }))
      .sort((a, b) => b.skillOverlap - a.skillOverlap)
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        suggestions
      }
    });
  } catch (error) {
    console.error('Get suggestions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while getting suggestions'
    });
  }
});

// @desc    Analyze job description and extract key information
// @route   POST /api/ai/analyze-job
// @access  Private
router.post('/analyze-job', protect, [
  body('description')
    .trim()
    .isLength({ min: 20, max: 5000 })
    .withMessage('Job description must be between 20 and 5000 characters')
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

    const { description } = req.body;

    // Use OpenAI to analyze job description
    const completion = await openai.chat.completions.create({
      // Using a free model from OpenRouter
      model: "deepseek/deepseek-chat-v3.1:free",
      messages: [
        {
          role: "system",
          content: `You are a job analysis expert. Analyze the job description and extract key information. Return a JSON object with: skills (array), experienceLevel (string), jobType (string), isRemote (boolean), and keyResponsibilities (array of strings).`
        },
        {
          role: "user",
          content: `Analyze this job description: "${description}"`
        }
      ],
      temperature: 0.3,
      max_tokens: 300
    });

    let analysis = {
      skills: [],
      experienceLevel: 'mid',
      jobType: 'full-time',
      isRemote: false,
      keyResponsibilities: []
    };

    try {
      const responseText = completion.choices[0].message.content;
      analysis = JSON.parse(responseText);
    } catch (parseError) {
      console.error('Failed to parse job analysis:', parseError);
      // Fallback analysis
      const textLower = description.toLowerCase();
      analysis.isRemote = textLower.includes('remote') || textLower.includes('work from home');
      analysis.jobType = textLower.includes('part-time') ? 'part-time' : 'full-time';
    }

    res.json({
      success: true,
      data: {
        analysis
      }
    });
  } catch (error) {
    console.error('Analyze job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while analyzing job'
    });
  }
});

export default router;
