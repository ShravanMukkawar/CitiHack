const TPO = require('../Models/tpo');

// Create university TPO
exports.createTPO = async (req, res) => {
  try {
    // Prefer verified Firebase UID from middleware if available. Fall back to body.firebaseUid.
    const body = req.body || {};
    const firebaseUidFromBody = body.firebaseUid;
    const uid = (req.user && req.user.uid) ? req.user.uid : firebaseUidFromBody;

    if (!uid) {
      return res.status(400).json({ error: 'firebaseUid required (or provide a valid Firebase ID token in Authorization header)' });
    }

    // Prevent duplicate TPOs for same firebaseUid or email
    const existing = await TPO.findOne({ $or: [ { firebaseUid: uid }, { email: body.email } ] });
    if (existing) {
      return res.status(409).json({ error: 'TPO already exists', tpo: existing });
    }

    const tpo = new TPO({ firebaseUid: uid, email: body.email, name: body.name, university: body.university });
    await tpo.save();
    res.status(201).json({ message: 'TPO created', tpo });
  } catch (err) {
    console.error('createTPO error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all TPOs
exports.getAllTPOs = async (req, res) => {
  try {
    const tpos = await TPO.find();
    res.json(tpos);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get TPO by id (handles both Firebase UID and MongoDB ObjectId)
exports.getTPOById = async (req, res) => {
  try {
    const paramId = req.params.id;
    const tpo = await findTPOByParamOrAuth(paramId, null);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    res.json(tpo);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Update TPO by id (handles both Firebase UID and MongoDB ObjectId)
exports.updateTPO = async (req, res) => {
  try {
    const paramId = req.params.id;
    let tpo = await findTPOByParamOrAuth(paramId, null);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    
    // Update the TPO with new data
    Object.assign(tpo, req.body);
    await tpo.save();
    
    res.json(tpo);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete TPO by id (handles both Firebase UID and MongoDB ObjectId)
exports.deleteTPO = async (req, res) => {
  try {
    const paramId = req.params.id;
    const tpo = await findTPOByParamOrAuth(paramId, null);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    
    await TPO.findByIdAndDelete(tpo._id);
    res.json({ message: 'TPO deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Helper: find TPO by param (firebaseUid or ObjectId) or by authenticated uid
async function findTPOByParamOrAuth(paramId, authUid) {
  let tpo = null;
  if (paramId) {
    // try firebaseUid first
    tpo = await TPO.findOne({ firebaseUid: paramId });
    if (!tpo) {
      try {
        tpo = await TPO.findById(paramId);
      } catch (e) {
        tpo = null;
      }
    }
  }
  if (!tpo && authUid) {
    tpo = await TPO.findOne({ firebaseUid: authUid });
  }
  return tpo;
}

// List students pending verification for this TPO's university
exports.listVerificationRequests = async (req, res) => {
  try {
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    
    // Get unverified students from this university for verification
    const Student = require('../Models/student');
    const students = await Student.find({ 
      university: tpo.university,
      verified: false // Only show unverified students
    }).populate('applications') // Populate applications if available
      .sort({ verificationRequestedAt: -1, createdAt: -1 });
    
    console.log(`Found ${students.length} unverified students for university: ${tpo.university}`);
    res.json(students);
  } catch (err) {
    console.error('listVerificationRequests error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Approve a student's verification (TPO action)
exports.approveVerification = async (req, res) => {
  try {
    const { studentUid } = req.body;
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    const student = await require('../Models/student').findOne({ firebaseUid: studentUid, university: tpo.university });
    if (!student) return res.status(404).json({ error: 'Student not found or not in your university' });
    student.verified = true;
    student.pendingVerification = false;
    await student.save();
    res.json({ message: 'Student verified', student });
  } catch (err) {
    console.error('approveVerification error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Reject a student's verification (TPO action)
exports.rejectVerification = async (req, res) => {
  try {
    const { studentUid, reason } = req.body;
    
    // Validate required fields
    if (!studentUid) {
      return res.status(400).json({ error: 'Student UID is required' });
    }
    if (!reason || reason.trim().length === 0) {
      return res.status(400).json({ error: 'Rejection reason is required' });
    }
    if (reason.trim().length < 10) {
      return res.status(400).json({ error: 'Rejection reason must be at least 10 characters long' });
    }
    
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    
    const Student = require('../Models/student');
    const student = await Student.findOne({ firebaseUid: studentUid, university: tpo.university });
    if (!student) return res.status(404).json({ error: 'Student not found or not in your university' });
    
    // Update student status
    student.verified = false;
    student.pendingVerification = false;
    student.rejected = true;
    student.rejectionReason = reason.trim();
    student.rejectedAt = new Date();
    await student.save();
    
    console.log(`Student ${student.name} (${studentUid}) rejected by TPO ${tpo.name} with reason: ${reason.trim()}`);
    res.json({ 
      message: 'Student verification rejected successfully', 
      student: {
        firebaseUid: student.firebaseUid,
        name: student.name,
        email: student.email,
        verified: student.verified,
        rejected: student.rejected,
        rejectionReason: student.rejectionReason,
        rejectedAt: student.rejectedAt
      }
    });
  } catch (err) {
    console.error('rejectVerification error:', err);
    res.status(500).json({ error: 'Server error during rejection' });
  }
};

// Get placement statistics and trends for university
exports.getPlacementStats = async (req, res) => {
  try {
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });

    const Student = require('../Models/student');
    const Application = require('../Models/application');
    
    // Get all students from this university
    const allStudents = await Student.find({ university: tpo.university }).populate('applications');
    
    // Calculate placement statistics
    const stats = {
      totalStudents: allStudents.length,
      placedStudents: allStudents.filter(s => s.placementStatus === 'Placed').length,
      inProcessStudents: allStudents.filter(s => s.placementStatus === 'In Process').length,
      notPlacedStudents: allStudents.filter(s => s.placementStatus === 'Not Placed').length
    };

    // Branch-wise distribution
    const branchStats = {};
    allStudents.forEach(student => {
      const branch = student.branch || 'Unknown';
      if (!branchStats[branch]) {
        branchStats[branch] = { total: 0, placed: 0 };
      }
      branchStats[branch].total++;
      if (student.placementStatus === 'Placed') {
        branchStats[branch].placed++;
      }
    });

    // Monthly placement trends (last 12 months)
    const monthlyTrends = [];
    const currentDate = new Date();
    
    for (let i = 11; i >= 0; i--) {
      const month = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const nextMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - i + 1, 1);
      
      const placedInMonth = allStudents.filter(student => 
        student.placedAt && 
        student.placedAt >= month && 
        student.placedAt < nextMonth
      ).length;

      monthlyTrends.push({
        month: month.toLocaleDateString('en-US', { month: 'short' }),
        placements: placedInMonth
      });
    }

    res.json({
      stats,
      branchStats,
      monthlyTrends,
      students: allStudents
    });
  } catch (err) {
    console.error('getPlacementStats error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get detailed student placement data with applications
exports.getStudentPlacementData = async (req, res) => {
  try {
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });

    const Student = require('../Models/student');
    const Application = require('../Models/application');
    
    // Get all students with their applications and job details
    const students = await Student.find({ university: tpo.university })
      .populate({
        path: 'applications',
        populate: {
          path: 'job',
          populate: {
            path: 'recruiter',
            select: 'name company'
          }
        }
      });

    // Calculate derived fields for each student
    const studentsWithStats = students.map(student => {
      const applications = student.applications || [];
      const applied = applications.length;
      const shortlisted = applications.filter(app => 
        ['shortlisted', 'interviewed', 'accepted', 'placed'].includes(app.status)
      ).length;

      return {
        ...student.toObject(),
        applied,
        shortlisted,
        company: student.placedCompany || '-'
      };
    });

    res.json(studentsWithStats);
  } catch (err) {
    console.error('getStudentPlacementData error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get only students pending verification for this TPO's university
exports.getPendingVerificationStudents = async (req, res) => {
  try {
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    
    // Get only students who have requested verification but are not yet verified/rejected
    const students = await require('../Models/student').find({ 
      university: tpo.university,
      pendingVerification: true,
      verified: false,
      rejected: false
    }).sort({ verificationRequestedAt: -1 });
    
    console.log(`Found ${students.length} students pending verification for university: ${tpo.university}`);
    res.json(students);
  } catch (err) {
    console.error('getPendingVerificationStudents error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all students from this TPO's university (for placement tracking)
exports.getAllUniversityStudents = async (req, res) => {
  try {
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    
    // Get all students from this university (verified and unverified)
    const Student = require('../Models/student');
    const students = await Student.find({ 
      university: tpo.university 
    }).populate('applications')
      .sort({ verified: -1, verificationRequestedAt: -1, createdAt: -1 });
    
    console.log(`Found ${students.length} total students for university: ${tpo.university}`);
    res.json(students);
  } catch (err) {
    console.error('getAllUniversityStudents error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get rejection statistics for TPO dashboard
exports.getRejectionStats = async (req, res) => {
  try {
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });

    const Student = require('../Models/student');
    
    // Get all students from this university
    const allStudents = await Student.find({ university: tpo.university });
    
    // Calculate rejection statistics
    const rejectedStudents = allStudents.filter(s => s.rejected);
    const totalStudents = allStudents.length;
    const verifiedStudents = allStudents.filter(s => s.verified).length;
    const pendingStudents = allStudents.filter(s => s.pendingVerification).length;
    
    // Group rejections by reason patterns
    const rejectionReasons = {};
    rejectedStudents.forEach(student => {
      if (student.rejectionReason) {
        // Simple categorization - you could make this more sophisticated
        const reason = student.rejectionReason.toLowerCase();
        if (reason.includes('incomplete') || reason.includes('missing')) {
          rejectionReasons['Incomplete Information'] = (rejectionReasons['Incomplete Information'] || 0) + 1;
        } else if (reason.includes('cgpa') || reason.includes('grade')) {
          rejectionReasons['CGPA Issues'] = (rejectionReasons['CGPA Issues'] || 0) + 1;
        } else if (reason.includes('document') || reason.includes('resume')) {
          rejectionReasons['Document Issues'] = (rejectionReasons['Document Issues'] || 0) + 1;
        } else {
          rejectionReasons['Other'] = (rejectionReasons['Other'] || 0) + 1;
        }
      }
    });

    const stats = {
      totalStudents,
      verifiedStudents,
      pendingStudents,
      rejectedStudents: rejectedStudents.length,
      rejectionRate: totalStudents > 0 ? ((rejectedStudents.length / totalStudents) * 100).toFixed(2) : 0,
      rejectionReasons,
      recentRejections: rejectedStudents
        .sort((a, b) => new Date(b.rejectedAt) - new Date(a.rejectedAt))
        .slice(0, 5)
        .map(s => ({
          name: s.name,
          email: s.email,
          reason: s.rejectionReason,
          rejectedAt: s.rejectedAt
        }))
    };

    res.json(stats);
  } catch (err) {
    console.error('getRejectionStats error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Update student placement status
exports.updateStudentPlacement = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { placementStatus, placedCompany, placedPackage, placedPosition } = req.body;
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });

    const Student = require('../Models/student');
    const student = await Student.findOne({ 
      $or: [{ _id: studentId }, { firebaseUid: studentId }],
      university: tpo.university 
    });
    
    if (!student) return res.status(404).json({ error: 'Student not found in your university' });

    student.placementStatus = placementStatus;
    if (placementStatus === 'Placed') {
      student.placedAt = new Date();
      student.placedCompany = placedCompany;
      student.placedPackage = placedPackage;
      student.placedPosition = placedPosition;
    } else {
      student.placedAt = null;
      student.placedCompany = null;
      student.placedPackage = null;
      student.placedPosition = null;
    }

    await student.save();
    res.json({ message: 'Student placement status updated', student });
  } catch (err) {
    console.error('updateStudentPlacement error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get pending jobs for verification
exports.getPendingJobs = async (req, res) => {
  try {
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });

    const Job = require('../Models/job');
    
    // Get jobs that are pending approval for this university
    const pendingJobs = await Job.find({
      $and: [
        { pendingApproval: true },
        { 
          $or: [
            { targetUniversity: tpo.university },
            { targetUniversity: { $exists: false } },
            { targetUniversity: null }
          ]
        }
      ]
    }).populate('recruiter', 'companyName email contactPerson')
      .sort({ createdAt: -1 });

    res.json({
      jobs: pendingJobs,
      count: pendingJobs.length
    });
  } catch (err) {
    console.error('getPendingJobs error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all jobs (approved and rejected) for TPO dashboard
exports.getAllJobsForTPO = async (req, res) => {
  try {
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });

    const Job = require('../Models/job');
    
    const allJobs = await Job.find({
      $or: [
        { targetUniversity: tpo.university },
        { targetUniversity: { $exists: false } },
        { targetUniversity: null }
      ]
    }).populate('recruiter', 'companyName email contactPerson')
      .sort({ createdAt: -1 });

    const stats = {
      total: allJobs.length,
      pending: allJobs.filter(job => job.pendingApproval).length,
      approved: allJobs.filter(job => job.verified && !job.pendingApproval).length,
      rejected: allJobs.filter(job => job.rejectionReason).length
    };

    res.json({
      jobs: allJobs,
      stats
    });
  } catch (err) {
    console.error('getAllJobsForTPO error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Approve a job
exports.approveJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });

    const Job = require('../Models/job');
    const job = await Job.findById(jobId).populate('recruiter');
    
    if (!job) return res.status(404).json({ error: 'Job not found' });

    // Check if job is for this university or is general
    const isForThisUniversity = !job.targetUniversity || 
                               job.targetUniversity === tpo.university;
    
    if (!isForThisUniversity) {
      return res.status(403).json({ error: 'Job is not for your university' });
    }

    if (!job.pendingApproval) {
      return res.status(400).json({ error: 'Job is not pending approval' });
    }

    // Approve the job
    job.verified = true;
    job.pendingApproval = false;
    job.rejectionReason = undefined;
    job.rejectedAt = undefined;
    job.approvedAt = new Date();
    job.approvedBy = tpo._id;

    await job.save();

    res.json({ 
      message: 'Job approved successfully',
      job: {
        id: job._id,
        title: job.title,
        recruiter: job.recruiter.companyName,
        verified: job.verified,
        approvedAt: job.approvedAt
      }
    });
  } catch (err) {
    console.error('approveJob error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Reject a job with remark
exports.rejectJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { reason } = req.body;
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });

    // Validate rejection reason
    if (!reason || reason.trim().length < 10) {
      return res.status(400).json({ 
        error: 'Rejection reason must be at least 10 characters long',
        field: 'reason'
      });
    }

    if (reason.trim().length > 500) {
      return res.status(400).json({ 
        error: 'Rejection reason must be less than 500 characters',
        field: 'reason'
      });
    }

    const Job = require('../Models/job');
    const job = await Job.findById(jobId).populate('recruiter');
    
    if (!job) return res.status(404).json({ error: 'Job not found' });

    // Check if job is for this university or is general
    const isForThisUniversity = !job.targetUniversity || 
                               job.targetUniversity === tpo.university;
    
    if (!isForThisUniversity) {
      return res.status(403).json({ error: 'Job is not for your university' });
    }

    if (!job.pendingApproval) {
      return res.status(400).json({ error: 'Job is not pending approval' });
    }

    // Reject the job
    job.verified = false;
    job.pendingApproval = false;
    job.rejectionReason = reason.trim();
    job.rejectedAt = new Date();
    job.rejectedBy = tpo._id;

    await job.save();

    res.json({ 
      message: 'Job rejected successfully',
      job: {
        id: job._id,
        title: job.title,
        recruiter: job.recruiter.companyName,
        rejectionReason: job.rejectionReason,
        rejectedAt: job.rejectedAt
      }
    });
  } catch (err) {
    console.error('rejectJob error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};
