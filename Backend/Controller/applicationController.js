const Application = require('../Models/application');
const Job = require('../Models/job');
const Student = require('../Models/student');

// Student applies to a job
exports.createApplication = async (req, res) => {
  try {
    const { studentId, jobId } = req.body;

    // Validate student exists and is verified
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }

    if (!student.verified) {
      return res.status(400).json({ error: 'Student profile must be verified by TPO before applying to jobs' });
    }

    // Validate job exists and is approved
    const job = await Job.findById(jobId).populate('recruiter');
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    if (!job.verified || job.pendingApproval) {
      return res.status(400).json({ error: 'Job is not approved for applications' });
    }

    // Check if student already applied to this job
    const existingApplication = await Application.findOne({ student: studentId, job: jobId });
    if (existingApplication) {
      return res.status(400).json({ error: 'You have already applied to this job' });
    }

    // Create new application
    const application = new Application({
      student: studentId,
      job: jobId,
      status: 'applied',
      appliedAt: new Date()
    });

    await application.save();

    // Add application to student's applications array
    await Student.findByIdAndUpdate(studentId, {
      $push: { applications: application._id }
    });

    // Populate the application with job and student details before sending response
    const populatedApplication = await Application.findById(application._id)
      .populate('job')
      .populate('student');

    res.status(201).json({
      message: 'Application submitted successfully',
      application: populatedApplication
    });

  } catch (error) {
    console.error('Error creating application:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get applications by student ID
exports.getApplicationsByStudent = async (req, res) => {
  try {
    const { studentId } = req.params;

    const applications = await Application.find({ student: studentId })
      .populate({
        path: 'job',
        populate: {
          path: 'recruiter',
          select: 'company name email'
        }
      })
      .populate('student')
      .sort({ appliedAt: -1 });

    res.json(applications);

  } catch (error) {
    console.error('Error fetching student applications:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get applications by job ID (for recruiters)
exports.getApplicationsByJob = async (req, res) => {
  try {
    const { jobId } = req.params;

    // Verify job exists
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const applications = await Application.find({ job: jobId })
      .populate({
        path: 'student',
        select: 'name email phone university branch year cgpa resumeFile resumeSkills resumeInterests linkedInId githubId verified firebaseUid resumeAnalysis'
      })
      .populate({
        path: 'job',
        select: 'title description skillsRequired interestsRequired location salaryRange employmentType'
      })
      .sort({ appliedAt: -1 });

    res.json(applications);

  } catch (error) {
    console.error('Error fetching job applications:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update application status (by recruiter)
exports.updateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status, remarks, recruiterId } = req.body;

    // Validate application exists
    const application = await Application.findById(applicationId).populate('job');
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    // Verify recruiter owns this job (optional security check)
    if (recruiterId && application.job.recruiter.toString() !== recruiterId) {
      return res.status(403).json({ error: 'Unauthorized to update this application' });
    }

    // Validate status
    const validStatuses = ['applied', 'reviewed', 'shortlisted', 'interviewed', 'accepted', 'rejected', 'placed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    // Update application
    const updateData = { status };
    if (remarks) updateData.remarks = remarks;

    // Set timestamp based on status
    switch (status) {
      case 'reviewed':
        updateData.reviewedAt = new Date();
        break;
      case 'shortlisted':
        updateData.shortlistedAt = new Date();
        break;
      case 'interviewed':
        updateData.interviewedAt = new Date();
        break;
      case 'accepted':
      case 'rejected':
        updateData.resultAt = new Date();
        break;
    }

    const updatedApplication = await Application.findByIdAndUpdate(
      applicationId,
      updateData,
      { new: true }
    ).populate('student').populate('job');

    // If student is accepted, update their placement status
    if (status === 'accepted') {
      await Student.findByIdAndUpdate(application.student, {
        placementStatus: 'Placed',
        placedAt: new Date(),
        placedCompany: application.job.recruiter?.company || 'Company',
        placedPosition: application.job.title
      });
    }

    res.json({
      message: 'Application status updated successfully',
      application: updatedApplication
    });

  } catch (error) {
    console.error('Error updating application status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get application details by ID
exports.getApplicationById = async (req, res) => {
  try {
    const { applicationId } = req.params;

    const application = await Application.findById(applicationId)
      .populate({
        path: 'student',
        select: 'name email phone university branch year cgpa resumeFile resumeSkills resumeInterests linkedInId githubId'
      })
      .populate({
        path: 'job',
        populate: {
          path: 'recruiter',
          select: 'company name email'
        }
      });

    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    res.json(application);

  } catch (error) {
    console.error('Error fetching application:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get all applications for a recruiter's jobs
exports.getApplicationsByRecruiter = async (req, res) => {
  try {
    const { recruiterId } = req.params;

    // Find all jobs posted by this recruiter
    const jobs = await Job.find({ recruiter: recruiterId }).select('_id title');
    
    if (!jobs.length) {
      return res.json([]); // No jobs, no applications
    }

    const jobIds = jobs.map(job => job._id);

    // Find all applications for these jobs
    const applications = await Application.find({ job: { $in: jobIds } })
      .populate({
        path: 'student',
        select: 'name email phone university branch year cgpa resumeFile resumeSkills resumeInterests linkedInId githubId verified placementStatus'
      })
      .populate({
        path: 'job',
        select: 'title description skillsRequired interestsRequired location salaryRange employmentType'
      })
      .sort({ appliedAt: -1 });

    res.json(applications);

  } catch (error) {
    console.error('Error fetching recruiter applications:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
