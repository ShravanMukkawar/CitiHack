const Student = require('../Models/student');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const https = require('https');
const { analyzeResume } = require('../utils/resumeAnalysis');



// Dropbox config (optional) - COMMENTED OUT FOR TESTING
// const DROPBOX_TOKEN = process.env.DROPBOX_ACCESS_TOKEN || null;

/* COMMENTED OUT FOR TESTING - DROPBOX UPLOAD FUNCTION
async function uploadToDropbox(localPath, dropboxPath) {
  return new Promise((resolve, reject) => {
    try {
      const contents = fs.readFileSync(localPath);
      const options = {
        hostname: 'content.dropboxapi.com',
        path: '/2/files/upload',
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DROPBOX_TOKEN}`,
          'Content-Type': 'application/octet-stream',
          'Dropbox-API-Arg': JSON.stringify({ path: dropboxPath, mode: 'add', autorename: true, mute: false })
        }
      };

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', async () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            // Now request a temporary link
            const args = JSON.stringify({ path: dropboxPath });
            const opts2 = {
              hostname: 'api.dropboxapi.com',
              path: '/2/files/get_temporary_link',
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${DROPBOX_TOKEN}`,
                'Content-Type': 'application/json'
              }
            };
            const req2 = https.request(opts2, (res2) => {
              let d2 = '';
              res2.on('data', c => d2 += c);
              res2.on('end', () => {
                try {
                  const parsed = JSON.parse(d2);
                  if (parsed && parsed.link) return resolve(parsed.link);
                  return reject(new Error('Dropbox temporary link missing'));
                } catch (e) {
                  return reject(e);
                }
              });
            });
            req2.on('error', err => reject(err));
            req2.write(args);
            req2.end();
          } else {
            return reject(new Error(`Dropbox upload failed: ${res.statusCode} ${data}`));
          }
        });
      });
      req.on('error', err => reject(err));
      req.write(contents);
      req.end();
    } catch (err) {
      reject(err);
    }
  });
}
*/ // END COMMENTED OUT DROPBOX FUNCTION

// Multer config for resume upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/resumes/');
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}_${file.originalname}`);
  }
});
const upload = multer({ storage });

// Create or update student profile
exports.createOrUpdateStudent = async (req, res) => {
  try {
    const { 
      firebaseUid, 
      email, 
      name, 
      phone,
      university, 
      branch, 
      year, 
      cgpa,
      resumeSkills, 
      resumeInterests, 
      githubData, 
      githubId, 
      linkedInId 
    } = req.body;
    // NOTE: resume uploads are handled by a separate endpoint (uploadResume/uploadResumeHandler).
    // This controller only creates/updates profile fields (githubId/linkedInId etc.).

    let student = await Student.findOne({ firebaseUid });
    if (student) {
      // Check if key profile information has changed that requires re-verification
      const profileChanged = 
        student.name !== name || 
        student.university !== university || 
        student.branch !== branch || 
        student.year !== year || 
        student.cgpa !== cgpa ||
        student.phone !== phone ||
        JSON.stringify(student.resumeSkills) !== JSON.stringify(resumeSkills) ||
        JSON.stringify(student.resumeInterests) !== JSON.stringify(resumeInterests);

      // Update existing student
      student.email = email;
      student.name = name;
      student.phone = phone;
      student.university = university;
      student.branch = branch;
      student.year = year;
      student.cgpa = cgpa;
      student.resumeSkills = resumeSkills;
      student.resumeInterests = resumeInterests;
      student.githubData = githubData;
      if (githubId) student.githubId = githubId;
      if (linkedInId) student.linkedInId = linkedInId;

      // If profile information changed and student was previously verified, 
      // set them as unverified and require re-verification
      if (profileChanged && student.verified) {
        student.verified = false;
        student.pendingVerification = false;
        student.rejected = false;
        student.rejectionReason = undefined;
        student.rejectedAt = undefined;
        student.verificationRequestedAt = undefined;
        console.log(`Student ${student.name} (${firebaseUid}) profile updated - verification reset`);
      }

      await student.save();
      return res.json({ 
        message: profileChanged && student.verified === false ? 
          'Student updated - verification required due to profile changes' : 
          'Student updated', 
        student,
        requiresVerification: profileChanged && !student.verified
      });
    } else {
      // Create new student
      student = new Student({
        firebaseUid,
        email,
        name,
        phone,
        university,
        branch,
        year,
        cgpa,
        resumeSkills,
        resumeInterests,
        githubData,
        githubId,
        linkedInId
      });
      await student.save();
      return res.status(201).json({ message: 'Student created', student });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Multer middleware for resume upload

exports.uploadResume = upload.single('resume');

// Handler for resume upload with FastAPI analysis
exports.uploadAndAnalyzeResume = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    let resumePath;
    const localPath = req.file.path;
    const filename = req.file.filename;

    // Step 1: Upload to Dropbox (COMMENTED OUT FOR TESTING - USE LOCAL UPLOAD)
    // if (DROPBOX_TOKEN) {
    //   const dropboxPath = `/resumes/${filename}`;
    //   try {
    //     const link = await uploadToDropbox(localPath, dropboxPath);
    //     resumePath = link;
    //   } catch (e) {
    //     console.warn('Dropbox upload failed, falling back to local path:', e.message);
    //     resumePath = localPath;
    //   }
    // } else {
    //   resumePath = localPath;
    // }
    
    // FOR TESTING: Use local path only
    resumePath = localPath;

    const { firebaseUid, githubId, linkedInId } = req.body;
    if (!firebaseUid) {
      return res.status(400).json({ error: 'Firebase UID is required' });
    }

    // Step 2: Analyze resume with FastAPI
    try {
      console.log('Analyzing resume with FastAPI...');
      const analysisResults = await analyzeResume(localPath, githubId);

      // Step 3: Update MongoDB with analysis results
      const student = await Student.findOne({ firebaseUid });
      if (!student) {
        return res.status(404).json({ error: 'Student not found' });
      }

      const resumeChanged = student.resumeFile !== resumePath;

      // Update student document with analysis results
      student.resumeAnalysis = {
        fileHash: analysisResults.fileHash,
        skills: analysisResults.skills,
        interests: analysisResults.interests,
        githubProfile: analysisResults.githubProfile,
        analyzedAt: analysisResults.analyzedAt
      };

      // Update basic profile information
      if (githubId) student.githubId = githubId;
      if (linkedInId) student.linkedInId = linkedInId;
      student.resumeFile = resumePath;
      
      // Update extracted skills and interests
      student.resumeSkills = analysisResults.skills.allSkills || [];
      student.resumeInterests = analysisResults.interests.technicalInterests.map(ti => ti.name) || [];

      // Handle verification reset if needed
      if (resumeChanged && student.verified) {
        student.verified = false;
        student.pendingVerification = false;
        student.rejected = false;
        student.rejectionReason = undefined;
        student.rejectedAt = undefined;
        student.verificationRequestedAt = undefined;
        console.log(`Student ${student.name} (${firebaseUid}) resume updated - verification reset`);
      }

      await student.save();
      console.log('Resume analysis and profile update completed successfully');

      // Clean up local file if using Dropbox (COMMENTED OUT FOR TESTING)
      // if (resumePath !== localPath) {
      //   try { fs.unlinkSync(localPath); } catch (e) { }
      // }
      
      // FOR TESTING: Keep local file, no cleanup needed

      return res.json({
        message: 'Resume uploaded, analyzed, and profile updated successfully',
        student,
        requiresVerification: resumeChanged && !student.verified
      });

    } catch (analysisError) {
      console.error('Resume analysis failed:', analysisError);
      return res.status(500).json({
        error: 'Resume upload successful but analysis failed',
        details: analysisError.message
      });
    }

  } catch (err) {
    console.error('Resume upload and analysis failed:', err);
    return res.status(500).json({
      error: 'Server error',
      details: err.message
    });
  }
};

// Original upload handler (kept for backward compatibility)
exports.uploadResumeHandler = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    let resumePath;
    const localPath = req.file.path;
    const filename = req.file.filename;

    // Step 1: Upload to Dropbox if configured (COMMENTED OUT FOR TESTING)
    // if (DROPBOX_TOKEN) {
    //   const dropboxPath = `/resumes/${filename}`;
    //   try {
    //     const link = await uploadToDropbox(localPath, dropboxPath);
    //     resumePath = link;
    //   } catch (e) {
    //     console.warn('Dropbox upload failed, falling back to local path:', e.message);
    //     resumePath = localPath;
    //   }
    // } else {
    //   resumePath = localPath;
    // }
    
    // FOR TESTING: Use local path only
    resumePath = localPath;

    // Step 2: Process with FastAPI and update student profile
    const { firebaseUid, githubId, linkedInId } = req.body;
    if (firebaseUid) {
      const student = await Student.findOne({ firebaseUid });
      if (student) {
        const resumeChanged = student.resumeFile !== resumePath;
        
        // Step 3: Analyze resume with FastAPI
        try {
          console.log('Analyzing resume with FastAPI...');
          const analysisResults = await analyzeResume(localPath, githubId);
          
          // Update student profile with analysis results
          student.resumeAnalysis = {
            fileHash: analysisResults.fileHash,
            skills: analysisResults.skills,
            interests: analysisResults.interests,
            githubProfile: analysisResults.githubProfile,
            analyzedAt: analysisResults.analyzedAt
          };

          // Update basic profile information
          if (githubId) student.githubId = githubId;
          if (linkedInId) student.linkedInId = linkedInId;
          student.resumeFile = resumePath;
          
          // Update extracted skills and interests
          student.resumeSkills = analysisResults.skills.allSkills || [];
          student.resumeInterests = analysisResults.interests.technicalInterests.map(ti => ti.name) || [];
          
          // Reset verification if resume changed
          if (resumeChanged && student.verified) {
            student.verified = false;
            student.pendingVerification = false;
            student.rejected = false;
            student.rejectionReason = undefined;
            student.rejectedAt = undefined;
            student.verificationRequestedAt = undefined;
            console.log(`Student ${student.name} (${firebaseUid}) resume updated - verification reset`);
          }
          
          await student.save();
          console.log('Resume analysis and profile update completed successfully');

          // Clean up local file if using Dropbox (COMMENTED OUT FOR TESTING)
          // if (resumePath !== localPath) {
          //   try { fs.unlinkSync(localPath); } catch (e) { }
          // }
          
          // FOR TESTING: Keep local file, no cleanup needed
          
          return res.json({ 
            message: 'Resume uploaded, analyzed, and profile updated successfully',
            student,
            requiresVerification: resumeChanged && !student.verified
          });
        } catch (analysisError) {
          console.error('Resume analysis failed:', analysisError);
          return res.status(500).json({ 
            error: 'Resume upload successful but analysis failed',
            details: analysisError.message
          });
        }
      }
    }

    // If no student found, just return the upload info
    return res.status(201).json({ 
      message: 'Resume uploaded successfully', 
      path: resumePath 
    });
  } catch (err) {
    console.error('Resume upload failed:', err);
    res.status(500).json({ 
      error: 'Server error',
      details: err.message
    });
  }
};

// Serve or redirect to the student's resume stored in the DB
exports.getResume = async (req, res) => {
  try {
    const firebaseUid = req.params.id;
    const student = await Student.findOne({ firebaseUid });
    if (!student) return res.status(404).json({ error: 'Student not found' });
    const resume = student.resumeFile;
    if (!resume) return res.status(404).json({ error: 'No resume on file' });
    // If resume is a URL (Dropbox etc.), redirect
    if (typeof resume === 'string' && (resume.startsWith('http://') || resume.startsWith('https://'))) {
      return res.redirect(resume);
    }
    // Otherwise serve local file path (assume path is relative to project root)
    const absPath = path.resolve(__dirname, '..', resume);
    // Security: ensure the file resides within the uploads folder
    const uploadsRoot = path.resolve(__dirname, '..', 'uploads');
    if (!absPath.startsWith(uploadsRoot)) {
      return res.status(400).json({ error: 'Invalid resume path' });
    }
    return res.sendFile(absPath);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
};

// Student requests verification
exports.requestVerification = async (req, res) => {
  try {
    const firebaseUid = req.params.id;
    const student = await Student.findOne({ firebaseUid });
    if (!student) return res.status(404).json({ error: 'Student not found' });
    
    // Log the request for tracking
    if (student.rejected && student.rejectionReason) {
      console.log(`Student ${student.name} (${firebaseUid}) re-requesting verification after rejection: ${student.rejectionReason}`);
    }
    
    // Clear any previous rejection when re-requesting
    student.pendingVerification = true;
    student.verified = false;
    student.rejected = false;
    student.rejectionReason = undefined;
    student.rejectedAt = undefined;
    student.verificationRequestedAt = new Date();
    await student.save();
    
    return res.json({ 
      message: 'Verification requested successfully', 
      student: {
        firebaseUid: student.firebaseUid,
        name: student.name,
        email: student.email,
        verified: student.verified,
        pendingVerification: student.pendingVerification,
        rejected: student.rejected,
        verificationRequestedAt: student.verificationRequestedAt
      }
    });
  } catch (err) {
    console.error('requestVerification error:', err);
    return res.status(500).json({ error: 'Server error during verification request' });
  }
};

// Get student verification status and rejection details
exports.getVerificationStatus = async (req, res) => {
  try {
    const firebaseUid = req.params.id;
    const student = await Student.findOne({ firebaseUid });
    if (!student) return res.status(404).json({ error: 'Student not found' });
    
    const verificationStatus = {
      firebaseUid: student.firebaseUid,
      name: student.name,
      email: student.email,
      verified: student.verified,
      pendingVerification: student.pendingVerification,
      rejected: student.rejected,
      rejectionReason: student.rejectionReason,
      rejectedAt: student.rejectedAt,
      verificationRequestedAt: student.verificationRequestedAt,
      canReapply: student.rejected // Students can reapply if they were rejected
    };
    
    return res.json(verificationStatus);
  } catch (err) {
    console.error('getVerificationStatus error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
};
