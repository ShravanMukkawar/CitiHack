const Job = require('../Models/job');
const Recruiter = require('../Models/recruiter');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const { analyzeJob, updateJobSkillsInMongo, syncJobAnalysisToMongo } = require('../utils/jobAnalysis');

// multer setup for temp storage
const upload = multer({ 
  dest: path.join(__dirname, '..', 'uploads', 'jobfiles'),
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed for job descriptions'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Middleware for uploading job files
const uploadJobFile = (req, res, next) => {
  upload.single('jobDescriptionFile')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
      }
      return res.status(400).json({ error: err.message });
    } else if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
};

// Create a job (by recruiter)
// wrapper to allow multer middleware usage
exports.uploadJobFile = uploadJobFile;

exports.createJob = [
  uploadJobFile,
  async (req, res) => {
    try {
      const { recruiterId, title, description, skillsRequired, interestsRequired, location, salaryRange, employmentType, branch, eligibleBranches, targetUniversity } = req.body;
      const recruiter = await Recruiter.findById(recruiterId);
      if (!recruiter) return res.status(404).json({ error: 'Recruiter not found' });

      // Parse eligible branches if provided
      let parsedEligibleBranches = [];
      if (eligibleBranches) {
        try {
          parsedEligibleBranches = JSON.parse(eligibleBranches);
        } catch (e) {
          // If parsing fails, treat as single branch
          parsedEligibleBranches = [eligibleBranches];
        }
      }

      // Ensure eligibleBranches always has a value for strict filtering
      if (!parsedEligibleBranches || parsedEligibleBranches.length === 0) {
        if (branch && branch.trim() !== '') {
          // Use legacy branch field if available
          parsedEligibleBranches = [branch];
        } else {
          // Default to 'All Branches' if no specific branch is mentioned
          parsedEligibleBranches = ['All Branches'];
        }
      }

      const job = new Job({
        recruiter: recruiter._id,
        title,
        description,
        skillsRequired: skillsRequired ? JSON.parse(skillsRequired) : [],
        interestsRequired: interestsRequired ? JSON.parse(interestsRequired) : [],
        location,
        salaryRange,
        employmentType,
        branch, // Legacy field for backward compatibility
        eligibleBranches: parsedEligibleBranches,
        // which university this job targets (so the university TPO can approve/reject)
        targetUniversity: targetUniversity || '',
        pendingApproval: true,
        verified: false
      });

      // If a file was uploaded, try to upload to Dropbox (if token configured)
      if (req.file) {
        const dropboxToken = process.env.DROPBOX_ACCESS_TOKEN;
        const localPath = req.file.path;
        const filename = req.file.originalname || req.file.filename;
        if (dropboxToken) {
          // upload to Dropbox using content-upload endpoint
          const dropboxPath = `/job-descriptions/${Date.now()}-${filename}`;
          const uploadRes = await fetch('https://content.dropboxapi.com/2/files/upload', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${dropboxToken}`,
              'Content-Type': 'application/octet-stream',
              'Dropbox-API-Arg': JSON.stringify({ path: dropboxPath, mode: 'add', autorename: true, mute: false })
            },
            body: fs.createReadStream(localPath)
          });

          if (uploadRes.ok) {
            // create shared link
            const shareRes = await fetch('https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${dropboxToken}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ path: dropboxPath, settings: { requested_visibility: 'public' } })
            });
            if (shareRes.ok) {
              const shareJson = await shareRes.json();
              job.jobDescriptionFile = shareJson.url.replace('?dl=0', '?raw=1');
            } else {
              console.warn('create shared link failed', await shareRes.text());
            }
          } else {
            console.warn('dropbox upload failed', await uploadRes.text());
          }
          // remove temp file
          fs.unlink(localPath, () => {});
        } else {
          // no dropbox token — keep file locally and provide URL path
          const publicPath = `/uploads/jobfiles/${req.file.filename}`;
          job.jobDescriptionFile = `${process.env.SERVER_BASE_URL || 'http://localhost:8000'}${publicPath}`;
          // ensure file is moved into public uploads path
          const destDir = path.join(__dirname, '..', 'uploads', 'jobfiles');
          // multer already saved to that dir; leave as-is
        }
      }

      await job.save();

      // Analyze job description with server.py (file OR text)
      let analysisResults = null;
      try {
        console.log('Analyzing job description with server.py API...');
        
        if (req.file) {
          // File-based analysis
          const localPath = req.file.path;
          analysisResults = await analyzeJob(localPath, job.title, recruiter.company, null);
        } else if (job.title && job.description) {
          // Text-based analysis
          analysisResults = await analyzeJob(null, job.title, recruiter.company, job.description);
        }
        
        if (analysisResults) {
          // Update job with analysis results
          await Job.findByIdAndUpdate(job._id, {
            jobAnalysis: {
              fileHash: analysisResults.fileHash,
              skills: analysisResults.skills,
              interests: analysisResults.interests,
              analyzedAt: analysisResults.analyzedAt
            },
            skillsRequired: [...new Set([
              ...(job.skillsRequired || []),
              ...(analysisResults.skills.allSkills || [])
            ])],
            interestsRequired: [...new Set([
              ...(job.interestsRequired || []),
              ...(analysisResults.interests.technicalInterests.map(ti => ti.name) || [])
            ])]
          });

          // Sync analysis results to MongoDB
          try {
            await syncJobAnalysisToMongo(job._id.toString(), analysisResults.fileHash);
            console.log('Job analysis synced to MongoDB successfully');
          } catch (syncError) {
            console.warn('Failed to sync job analysis to MongoDB:', syncError.message);
          }

          console.log('Job description analysis completed successfully');
        } else {
          console.log('No content available for analysis (no file or description)');
        }
      } catch (analysisError) {
        console.warn('Job analysis failed, but job was created:', analysisError.message);
        // Job creation continues even if analysis fails
      }

      recruiter.jobPosts = recruiter.jobPosts || [];
      recruiter.jobPosts.push(job._id);
      await recruiter.save();

      res.status(201).json({ 
        message: 'Job created and pending approval', 
        job,
        analysisCompleted: analysisResults !== null,
        analysis: analysisResults
      });
    } catch (err) {
      console.error('createJob error', err);
      res.status(500).json({ error: 'Server error' });
    }
  }
];

// List pending jobs for a TPO (by university)
exports.listPendingJobsForTPO = async (req, res) => {
  try {
    const tpoId = req.params.id; // this may be firebaseUid or ObjectId depending on implementation
    // find TPO model dynamically
    const TPO = require('../Models/tpo');
    let tpo = await TPO.findOne({ firebaseUid: tpoId });
    if (!tpo) {
      // try by object id
      tpo = await TPO.findById(tpoId);
    }

    // Helper to escape a string for regex
    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // If TPO found, use its university. Otherwise treat the param as a university name.
    const uni = tpo && tpo.university ? tpo.university.toString().trim() : (tpoId || '').toString().trim();
    let jobsRaw;
    if (uni) {
      jobsRaw = await Job.find({
        pendingApproval: true,
        $or: [
          { targetUniversity: { $regex: `^${escapeRegex(uni)}$`, $options: 'i' } },
          { targetUniversity: '' },
          { targetUniversity: { $exists: false } }
        ]
      }).populate('recruiter', 'company name email');
    } else {
      // no university set on TPO — return all pending jobs
      jobsRaw = await Job.find({ pendingApproval: true }).populate('recruiter', 'company name email');
    }

    const jobs = jobsRaw.map(j => {
      const status = j.pendingApproval ? 'pending' : (j.verified ? 'approved' : (j.rejectionReason ? 'rejected' : 'unknown'));
      return {
        ...j.toObject(),
        id: j._id,
        status,
        company: j.recruiter ? (j.recruiter.company || j.recruiter.name) : undefined,
        postedOn: j.createdAt || j.postedOn
      };
    });

    res.json({ jobs });
  } catch (err) {
    console.error('listPendingJobsForTPO error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// List jobs visible to a university (approved jobs targeted to that university)
exports.listJobsForUniversity = async (req, res) => {
  try {
    const tpoId = req.params.id; // firebaseUid or ObjectId
    const TPO = require('../Models/tpo');
    let tpo = await TPO.findOne({ firebaseUid: tpoId });
    if (!tpo) {
      tpo = await TPO.findById(tpoId);
    }

    // Helper to escape a string for regex
    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // If TPO found, use its university. Otherwise treat the param as a university name.
    const uni = tpo && tpo.university ? tpo.university.toString().trim() : (tpoId || '').toString().trim();
    let jobsRaw;
    if (uni) {
      jobsRaw = await Job.find({
        verified: true,
        $or: [
          { targetUniversity: { $regex: `^${escapeRegex(uni)}$`, $options: 'i' } },
          { targetUniversity: '' },
          { targetUniversity: { $exists: false } }
        ]
      }).populate('recruiter', 'company name email');
    } else {
      jobsRaw = await Job.find({ verified: true }).populate('recruiter', 'company name email');
    }

    const jobs = jobsRaw.map(j => {
      const status = j.pendingApproval ? 'pending' : (j.verified ? 'approved' : (j.rejectionReason ? 'rejected' : 'unknown'));
      return {
        ...j.toObject(),
        id: j._id,
        status,
        company: j.recruiter ? (j.recruiter.company || j.recruiter.name) : undefined,
        postedOn: j.createdAt || j.postedOn
      };
    });

    res.json({ jobs });
  } catch (err) {
    console.error('listJobsForUniversity error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get approved jobs for students (optionally filtered by university)
exports.getApprovedJobs = async (req, res) => {
  try {
    const { university } = req.params;

    // Helper to escape a string for regex
    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    let query = {
      verified: true,
      pendingApproval: false
    };

    // If university is specified and not 'all', filter by university
    if (university && university !== 'all') {
      query.$or = [
        { targetUniversity: { $regex: `^${escapeRegex(university)}$`, $options: 'i' } },
        { targetUniversity: '' },
        { targetUniversity: { $exists: false } }
      ];
    }

    const jobs = await Job.find(query)
      .populate('recruiter', 'company name email')
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (err) {
    console.error('getApprovedJobs error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get approved jobs for student filtered by branch and university
exports.getApprovedJobsByBranch = async (req, res) => {
  try {
    const { university, branch } = req.params;

    // Helper to escape a string for regex
    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    let query = {
      verified: true,
      pendingApproval: false
    };

    // Filter by university
    if (university && university !== 'all') {
      query.$or = [
        { targetUniversity: { $regex: `^${escapeRegex(university)}$`, $options: 'i' } },
        { targetUniversity: '' },
        { targetUniversity: { $exists: false } }
      ];
    }

    // STRICT branch filtering - students ONLY see jobs that explicitly match their branch
    if (branch && branch !== 'all') {
      query.$or = [
        // New system: eligibleBranches must contain student's branch or 'All Branches'
        { eligibleBranches: { $in: [branch, 'All Branches'] } },
        // Legacy system: for old jobs without eligibleBranches, only match exact branch
        {
          eligibleBranches: { $exists: false },
          branch: { $regex: `^${escapeRegex(branch)}$`, $options: 'i' }
        }
      ];
    }

    const jobs = await Job.find(query)
      .populate('recruiter', 'company name email')
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (err) {
    console.error('getApprovedJobsByBranch error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get jobs by recruiter ID
exports.getJobsByRecruiter = async (req, res) => {
  try {
    const { recruiterId } = req.params;
    
    if (!recruiterId) {
      return res.status(400).json({ error: 'Recruiter ID is required' });
    }

    // First find the recruiter by Firebase UID
    const recruiter = await Recruiter.findOne({ firebaseUid: recruiterId });
    let jobs;

    if (!recruiter) {
      // If not found by firebaseUid, try looking up by MongoDB _id
      try {
        const recruiterById = await Recruiter.findById(recruiterId);
        if (!recruiterById) {
          return res.status(404).json({ error: 'Recruiter not found' });
        }
        // If found by _id, use that recruiter
        jobs = await Job.find({ recruiter: recruiterById._id })
          .populate('recruiter', 'company name email')
          .sort({ createdAt: -1 });
      } catch (err) {
        // If MongoDB _id lookup fails, return not found
        return res.status(404).json({ error: 'Recruiter not found' });
      }
    } else {
      // If found by firebaseUid, use that recruiter
      jobs = await Job.find({ recruiter: recruiter._id })
        .populate('recruiter', 'company name email')
        .sort({ createdAt: -1 });
    }

    // Count applications for each job if we have jobs
    if (jobs && jobs.length > 0) {
      const Application = require('../Models/application');
      const jobsWithCounts = await Promise.all(
        jobs.map(async (job) => {
          const applicationCount = await Application.countDocuments({ job: job._id });
          return {
            ...job.toObject(),
            applicationCount
          };
        })
      );
      return res.json(jobsWithCounts);
    }
    
    // If no jobs found, return empty array
    return res.json([]);
  } catch (err) {
    console.error('getJobsByRecruiter error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Approve a job
exports.approveJob = async (req, res) => {
  try {
    const jobId = req.params.id;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    job.verified = true;
    job.pendingApproval = false;
    await job.save();

    // return mapped job
    const j = await Job.findById(job._id).populate('recruiter', 'company name email');
    const mapped = {
      ...j.toObject(),
      id: j._id,
      status: j.pendingApproval ? 'pending' : (j.verified ? 'approved' : (j.rejectionReason ? 'rejected' : 'unknown')),
      company: j.recruiter ? (j.recruiter.company || j.recruiter.name) : undefined,
      postedOn: j.createdAt || j.postedOn
    };

    res.json({ message: 'Job approved', job: mapped });
  } catch (err) {
    console.error('approveJob error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Update a job (by recruiter)
exports.updateJob = [
  upload.single('jobDescriptionFile'),
  async (req, res) => {
    try {
      const jobId = req.params.id;
      const { recruiterId, title, description, skillsRequired, interestsRequired, location, salaryRange, employmentType, branch, eligibleBranches, targetUniversity } = req.body;

      // Find the job and verify ownership
      const job = await Job.findById(jobId).populate('recruiter');
      if (!job) {
        return res.status(404).json({ error: 'Job not found' });
      }

      // Verify that the recruiter owns this job
      if (job.recruiter._id.toString() !== recruiterId) {
        return res.status(403).json({ error: 'Unauthorized: You can only edit your own job posts' });
      }

      // Parse eligible branches if provided
      let parsedEligibleBranches = job.eligibleBranches || [];
      if (eligibleBranches) {
        try {
          parsedEligibleBranches = JSON.parse(eligibleBranches);
        } catch (e) {
          parsedEligibleBranches = [eligibleBranches];
        }
      }

      // Update job fields
      job.title = title || job.title;
      job.description = description || job.description;
      job.skillsRequired = skillsRequired ? JSON.parse(skillsRequired) : job.skillsRequired;
      job.interestsRequired = interestsRequired ? JSON.parse(interestsRequired) : job.interestsRequired;
      job.location = location || job.location;
      job.salaryRange = salaryRange || job.salaryRange;
      job.employmentType = employmentType || job.employmentType;
      job.branch = branch || job.branch; // Legacy field
      job.eligibleBranches = parsedEligibleBranches;
      job.targetUniversity = targetUniversity || job.targetUniversity;

      // If job was previously rejected or approved, reset to pending for re-approval
      if (job.verified || job.rejectionReason) {
        job.verified = false;
        job.pendingApproval = true;
        job.rejectionReason = '';
        job.rejectedAt = null;
        job.approvedAt = null;
      }

      // Handle file upload AND analysis
      let analysisResults = null;
      if (req.file) {
        const dropboxToken = process.env.DROPBOX_ACCESS_TOKEN;
        const localPath = req.file.path;
        const filename = req.file.originalname || req.file.filename;
        
        // First, analyze the uploaded job description
        try {
          console.log('Analyzing uploaded job description file for job update...');
          const { analyzeJob } = require('../utils/jobAnalysis');
          analysisResults = await analyzeJob(localPath, title, job.recruiter.company, null);
          
          // Update job skills and interests with analyzed data
          if (analysisResults) {
            job.skillsRequired = [...new Set([...job.skillsRequired, ...(analysisResults.skills.allSkills || [])])];
            job.interestsRequired = [...new Set([...job.interestsRequired, ...(analysisResults.interests.technicalInterests.map(ti => ti.name) || [])])];
            
            // Store analysis results
            job.jobAnalysis = {
              fileHash: analysisResults.fileHash,
              skills: analysisResults.skills,
              interests: analysisResults.interests,
              analyzedAt: analysisResults.analyzedAt
            };
          }
        } catch (analysisError) {
          console.error('Job analysis failed during update:', analysisError);
          // Continue with file upload even if analysis fails
        }
        
        if (dropboxToken) {
          const dropboxPath = `/job-descriptions/${Date.now()}-${filename}`;
          const uploadRes = await fetch('https://content.dropboxapi.com/2/files/upload', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${dropboxToken}`,
              'Content-Type': 'application/octet-stream',
              'Dropbox-API-Arg': JSON.stringify({ path: dropboxPath, mode: 'add', autorename: true, mute: false })
            },
            body: fs.createReadStream(localPath)
          });

          if (uploadRes.ok) {
            const shareRes = await fetch('https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${dropboxToken}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ path: dropboxPath, settings: { requested_visibility: 'public' } })
            });
            if (shareRes.ok) {
              const shareJson = await shareRes.json();
              job.jobDescriptionFile = shareJson.url.replace('?dl=0', '?raw=1');
            }
          }
          fs.unlink(localPath, () => {});
        } else {
          const publicPath = `/uploads/jobfiles/${req.file.filename}`;
          job.jobDescriptionFile = `${process.env.SERVER_BASE_URL || 'http://localhost:8000'}${publicPath}`;
        }
      }

      await job.save();

      // Populate recruiter data for response
      const updatedJob = await Job.findById(job._id).populate('recruiter', 'company name email');

      res.json({ 
        message: 'Job updated successfully', 
        job: updatedJob,
        analysisResults: analysisResults // Include analysis results if available
      });
    } catch (err) {
      console.error('updateJob error', err);
      res.status(500).json({ error: 'Server error' });
    }
  }
];

// Reject a job
exports.rejectJob = async (req, res) => {
  try {
    const jobId = req.params.id;
    const { reason } = req.body;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ error: 'Job not found' });

    job.verified = false;
    job.pendingApproval = false;
    job.rejectionReason = reason || '';
    job.rejectedAt = new Date();
    await job.save();

    const j = await Job.findById(job._id).populate('recruiter', 'company name email');
    const mapped = {
      ...j.toObject(),
      id: j._id,
      status: j.pendingApproval ? 'pending' : (j.verified ? 'approved' : (j.rejectionReason ? 'rejected' : 'unknown')),
      company: j.recruiter ? (j.recruiter.company || j.recruiter.name) : undefined,
      postedOn: j.createdAt || j.postedOn
    };

    res.json({ message: 'Job rejected', job: mapped });
  } catch (err) {
    console.error('rejectJob error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete a job (by recruiter)
exports.deleteJob = async (req, res) => {
  try {
    const jobId = req.params.id;
    const { recruiterId } = req.body;

    // Find the job and verify ownership
    const job = await Job.findById(jobId).populate('recruiter');
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Verify that the recruiter owns this job
    if (job.recruiter._id.toString() !== recruiterId) {
      return res.status(403).json({ error: 'Unauthorized: You can only delete your own job posts' });
    }

    // Delete all applications for this job first
    const Application = require('../Models/application');
    await Application.deleteMany({ job: jobId });

    // Remove job from recruiter's jobPosts array
    const Recruiter = require('../Models/recruiter');
    await Recruiter.findByIdAndUpdate(
      job.recruiter._id,
      { $pull: { jobPosts: jobId } }
    );

    // Delete the job
    await Job.findByIdAndDelete(jobId);

    res.json({ message: 'Job deleted successfully' });
  } catch (err) {
    console.error('deleteJob error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Multer setup for job description files
const jobFileUpload = multer({
  dest: path.join(__dirname, '..', 'uploads', 'jobfiles'),
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed!'), false);
    }
  }
});

// Upload and analyze job description (file upload)
exports.uploadJobFile = jobFileUpload.single('jobDescription');

exports.uploadAndAnalyzeJobDescription = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No job description file uploaded' });
    }

    const { recruiterId, jobTitle, companyName } = req.body;
    if (!recruiterId) {
      return res.status(400).json({ error: 'Recruiter ID is required' });
    }

    // Check if recruiter exists
    const recruiter = await Recruiter.findById(recruiterId);
    if (!recruiter) {
      return res.status(404).json({ error: 'Recruiter not found' });
    }

    const localPath = req.file.path;
    const filename = req.file.filename;

    // FOR TESTING: Use local path only (similar to student implementation)
    const jobDescriptionFile = localPath;

    try {
      console.log('Analyzing job description with server.py API...');
      const analysisResults = await analyzeJob(localPath, jobTitle, companyName, null);

      // Update the job description file path and analysis
      const updateData = {
        jobDescriptionFile: jobDescriptionFile,
        jobAnalysis: {
          fileHash: analysisResults.fileHash,
          skills: analysisResults.skills,
          interests: analysisResults.interests,
          analyzedAt: analysisResults.analyzedAt
        },
        // Update skills and interests arrays for easy access
        skillsRequired: analysisResults.skills.allSkills || [],
        interestsRequired: analysisResults.interests.technicalInterests.map(ti => ti.name) || []
      };

      // If this is updating an existing job
      if (req.body.jobId) {
        const job = await Job.findByIdAndUpdate(
          req.body.jobId, 
          { $set: updateData },
          { new: true }
        );
        
        if (!job) {
          return res.status(404).json({ error: 'Job not found' });
        }

        // FOR TESTING: Keep local file, no cleanup needed
        console.log('Job description analysis and update completed successfully');

        return res.json({
          message: 'Job description uploaded, analyzed, and updated successfully',
          job,
          analysis: analysisResults
        });
      } else {
        // This is for creating a new job - return analysis data to be used in job creation
        // FOR TESTING: Keep local file, no cleanup needed
        
        return res.json({
          message: 'Job description analyzed successfully',
          analysis: analysisResults,
          jobDescriptionFile: jobDescriptionFile,
          skillsRequired: analysisResults.skills.allSkills || [],
          interestsRequired: analysisResults.interests.technicalInterests.map(ti => ti.name) || []
        });
      }

    } catch (analysisError) {
      console.error('Job analysis failed:', analysisError);
      
      // Clean up uploaded file on error
      try {
        fs.unlinkSync(localPath);
      } catch (cleanupError) {
        console.warn('Could not clean up uploaded file:', cleanupError.message);
      }

      return res.status(500).json({
        error: 'Job description upload successful but analysis failed',
        details: analysisError.message
      });
    }

  } catch (err) {
    console.error('Job description upload and analysis failed:', err);
    
    // Clean up uploaded file on error
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.warn('Could not clean up uploaded file:', cleanupError.message);
      }
    }

    return res.status(500).json({
      error: 'Server error',
      details: err.message
    });
  }
};

// Analyze job description from text (no file upload)
exports.analyzeJobDescriptionText = async (req, res) => {
  try {
    const { recruiterId, jobTitle, companyName, jobDescription } = req.body;
    
    if (!recruiterId) {
      return res.status(400).json({ error: 'Recruiter ID is required' });
    }
    
    if (!jobTitle || !jobDescription) {
      return res.status(400).json({ error: 'Job title and description are required' });
    }

    // Check if recruiter exists
    const recruiter = await Recruiter.findById(recruiterId);
    if (!recruiter) {
      return res.status(404).json({ error: 'Recruiter not found' });
    }

    try {
      console.log('Analyzing job description text with server.py API...');
      const analysisResults = await analyzeJob(null, jobTitle, companyName, jobDescription);

      return res.json({
        message: 'Job description analyzed successfully',
        analysis: analysisResults,
        skillsRequired: analysisResults.skills.allSkills || [],
        interestsRequired: analysisResults.interests.technicalInterests.map(ti => ti.name) || []
      });

    } catch (analysisError) {
      console.error('Job analysis failed:', analysisError);
      return res.status(500).json({
        error: 'Job description analysis failed',
        details: analysisError.message
      });
    }

  } catch (err) {
    console.error('Job description text analysis failed:', err);
    return res.status(500).json({
      error: 'Server error',
      details: err.message
    });
  }
};

// Create job with integrated analysis (enhanced version)
exports.createJobWithAnalysis = [
  uploadJobFile,
  async (req, res) => {
    try {
      const { 
        recruiterId, 
        title, 
        description, 
        skillsRequired, 
        interestsRequired, 
        location, 
        salaryRange, 
        employmentType, 
        branch, 
        eligibleBranches, 
        targetUniversity 
      } = req.body;

      const recruiter = await Recruiter.findById(recruiterId);
      if (!recruiter) return res.status(404).json({ error: 'Recruiter not found' });

      // Parse eligible branches
      let parsedEligibleBranches = [];
      if (eligibleBranches) {
        try {
          parsedEligibleBranches = JSON.parse(eligibleBranches);
        } catch (e) {
          parsedEligibleBranches = [eligibleBranches];
        }
      }

      if (!parsedEligibleBranches || parsedEligibleBranches.length === 0) {
        if (branch && branch.trim() !== '') {
          parsedEligibleBranches = [branch];
        } else {
          parsedEligibleBranches = ['All Branches'];
        }
      }

      // Analyze job description first (if file or text provided)
      let analysisResults = null;
      let extractedSkills = [];
      let extractedInterests = [];

      if (req.file) {
        // File-based analysis
        console.log('Analyzing uploaded job description file...');
        const localPath = req.file.path;
        analysisResults = await analyzeJob(localPath, title, recruiter.company, null);
        extractedSkills = analysisResults.skills.allSkills || [];
        extractedInterests = analysisResults.interests.technicalInterests.map(ti => ti.name) || [];
      } else if (title && description) {
        // Text-based analysis
        console.log('Analyzing job description text...');
        analysisResults = await analyzeJob(null, title, recruiter.company, description);
        extractedSkills = analysisResults.skills.allSkills || [];
        extractedInterests = analysisResults.interests.technicalInterests.map(ti => ti.name) || [];
      }

      // Combine manual and extracted skills/interests
      const finalSkills = [...new Set([
        ...(skillsRequired ? JSON.parse(skillsRequired) : []),
        ...extractedSkills
      ])];

      const finalInterests = [...new Set([
        ...(interestsRequired ? JSON.parse(interestsRequired) : []),
        ...extractedInterests
      ])];

      // Create job with enhanced data
      const job = new Job({
        recruiter: recruiter._id,
        title,
        description,
        skillsRequired: finalSkills,
        interestsRequired: finalInterests,
        location,
        salaryRange,
        employmentType,
        branch,
        eligibleBranches: parsedEligibleBranches,
        targetUniversity: targetUniversity || '',
        pendingApproval: true,
        verified: false,
        jobAnalysis: analysisResults ? {
          fileHash: analysisResults.fileHash,
          skills: analysisResults.skills,
          interests: analysisResults.interests,
          analyzedAt: analysisResults.analyzedAt
        } : undefined
      });

      // Handle file upload (same as original logic)
      if (req.file) {
        const dropboxToken = process.env.DROPBOX_ACCESS_TOKEN;
        const localPath = req.file.path;
        const filename = req.file.originalname || req.file.filename;
        
        if (dropboxToken) {
          // Dropbox upload logic (same as original)
          const dropboxPath = `/job-descriptions/${Date.now()}-${filename}`;
          const uploadRes = await fetch('https://content.dropboxapi.com/2/files/upload', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${dropboxToken}`,
              'Content-Type': 'application/octet-stream',
              'Dropbox-API-Arg': JSON.stringify({ path: dropboxPath, mode: 'add', autorename: true, mute: false })
            },
            body: fs.createReadStream(localPath)
          });

          if (uploadRes.ok) {
            const shareRes = await fetch('https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${dropboxToken}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ path: dropboxPath, settings: { requested_visibility: 'public' } })
            });
            if (shareRes.ok) {
              const shareJson = await shareRes.json();
              job.jobDescriptionFile = shareJson.url.replace('?dl=0', '?raw=1');
            }
          }
          fs.unlink(localPath, () => {});
        } else {
          const publicPath = `/uploads/jobfiles/${req.file.filename}`;
          job.jobDescriptionFile = `${process.env.SERVER_BASE_URL || 'http://localhost:8000'}${publicPath}`;
        }
      }

      await job.save();

      // Sync analysis results to MongoDB if available
      if (analysisResults) {
        try {
          await syncJobAnalysisToMongo(job._id.toString(), analysisResults.fileHash);
          console.log('Job analysis synced to MongoDB successfully');
        } catch (syncError) {
          console.warn('Failed to sync job analysis to MongoDB:', syncError.message);
        }
      }

      recruiter.jobPosts = recruiter.jobPosts || [];
      recruiter.jobPosts.push(job._id);
      await recruiter.save();

      res.status(201).json({
        message: 'Job created with skill analysis and pending approval',
        job,
        analysisCompleted: analysisResults !== null,
        analysis: analysisResults,
        extractedSkills: extractedSkills.length,
        extractedInterests: extractedInterests.length,
        mongoSynced: analysisResults !== null
      });

    } catch (error) {
      console.error('Enhanced job creation error:', error);
      res.status(500).json({ 
        error: 'Job creation failed', 
        details: error.message 
      });
    }
  }
];

// Sync job analysis to MongoDB
exports.syncJobAnalysis = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { fileHash } = req.body;

    if (!jobId) {
      return res.status(400).json({ error: 'Job ID is required' });
    }

    // Sync analysis to MongoDB
    const syncResult = await syncJobAnalysisToMongo(jobId, fileHash);

    res.status(200).json({
      message: 'Job analysis synchronized successfully',
      result: syncResult
    });

  } catch (error) {
    console.error('Error syncing job analysis:', error);
    res.status(500).json({
      error: 'Failed to sync job analysis',
      details: error.message
    });
  }
};

// Update existing job skills using server.py API
exports.updateJobSkills = async (req, res) => {
  try {
    const { jobId } = req.body;
    
    if (!jobId) {
      return res.status(400).json({ error: 'Job ID is required' });
    }

    // Check if job exists
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    let analysisResults;

    if (req.file) {
      // File upload case
      const localPath = req.file.path;
      console.log(`Updating skills for job ${jobId} with uploaded file...`);
      analysisResults = await analyzeJob(localPath, job.title, job.companyName, null);
      
      // Update job description file path
      job.jobDescriptionFile = localPath;
    } else {
      // Use existing job description text
      if (!job.description) {
        return res.status(400).json({ error: 'No job description available to analyze' });
      }
      
      console.log(`Updating skills for job ${jobId} with existing description text...`);
      analysisResults = await analyzeJob(null, job.title, null, job.description);
    }

    // Update job with new analysis results
    job.jobAnalysis = {
      fileHash: analysisResults.fileHash,
      skills: analysisResults.skills,
      interests: analysisResults.interests,
      analyzedAt: analysisResults.analyzedAt
    };
    
    // Update skills and interests arrays
    job.skillsRequired = analysisResults.skills.allSkills || [];
    job.interestsRequired = analysisResults.interests.technicalInterests.map(ti => ti.name) || [];

    await job.save();

    console.log(`Job ${jobId} skills updated successfully`);

    return res.json({
      message: 'Job skills updated successfully',
      job,
      analysis: analysisResults
    });

  } catch (err) {
    console.error('updateJobSkills error:', err);
    
    // Clean up uploaded file on error
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.warn('Could not clean up uploaded file:', cleanupError.message);
      }
    }

    return res.status(500).json({
      error: 'Server error',
      details: err.message
    });
  }
};
