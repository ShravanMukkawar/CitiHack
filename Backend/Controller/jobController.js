const Job = require('../Models/job');
const Recruiter = require('../Models/recruiter');

// Create a job (by recruiter)
exports.createJob = async (req, res) => {
  try {
    const { recruiterId, title, description, skillsRequired, interestsRequired, location, salaryRange, employmentType, branch, targetUniversity } = req.body;
    const recruiter = await Recruiter.findById(recruiterId);
    if (!recruiter) return res.status(404).json({ error: 'Recruiter not found' });

    const job = new Job({
      recruiter: recruiter._id,
      title,
      description,
      skillsRequired: skillsRequired || [],
      interestsRequired: interestsRequired || [],
      location,
      salaryRange,
      employmentType,
      branch,
      // which university this job targets (so the university TPO can approve/reject)
      targetUniversity: targetUniversity || '',
      pendingApproval: true,
      verified: false
    });

    await job.save();
    recruiter.jobPosts = recruiter.jobPosts || [];
    recruiter.jobPosts.push(job._id);
    await recruiter.save();

    res.status(201).json({ message: 'Job created and pending approval', job });
  } catch (err) {
    console.error('createJob error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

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
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });

    // Only return jobs targeting this university (or all if targetUniversity empty)
    const jobs = await Job.find({ pendingApproval: true, $or: [ { targetUniversity: tpo.university }, { targetUniversity: '' }, { targetUniversity: { $exists: false } } ] }).populate('recruiter', 'company name email');
    res.json({ jobs });
  } catch (err) {
    console.error('listPendingJobsForTPO error', err);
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

    res.json({ message: 'Job approved', job });
  } catch (err) {
    console.error('approveJob error', err);
    res.status(500).json({ error: 'Server error' });
  }
};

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

    res.json({ message: 'Job rejected', job });
  } catch (err) {
    console.error('rejectJob error', err);
    res.status(500).json({ error: 'Server error' });
  }
};
