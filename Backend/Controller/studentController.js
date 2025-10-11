const Student = require('../Models/student');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const https = require('https');



// Dropbox config (optional)
const DROPBOX_TOKEN = process.env.DROPBOX_ACCESS_TOKEN || null;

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

// Handler for resume-only uploads (updates student.resumeFile if firebaseUid present)
exports.uploadResumeHandler = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    let resumePath;

    // Prefer Dropbox if configured, otherwise use local path
    const localPath = req.file.path;
    const filename = req.file.filename;
    if (DROPBOX_TOKEN) {
      const dropboxPath = `/resumes/${filename}`;
      try {
        const link = await uploadToDropbox(localPath, dropboxPath);
        resumePath = link;
        try { fs.unlinkSync(localPath); } catch (e) { }
      } catch (e) {
        console.warn('Dropbox upload failed, falling back to local path:', e.message);
      }
    }
    if (!resumePath) resumePath = localPath;

    // If firebaseUid provided in body, try to attach resume path to that student
    const { firebaseUid, githubId, linkedInId } = req.body;
    if (firebaseUid) {
      const student = await Student.findOne({ firebaseUid });
      if (student) {
        const resumeChanged = student.resumeFile !== resumePath;
        
        if (githubId) student.githubId = githubId;
        if (linkedInId) student.linkedInId = linkedInId;
        student.resumeFile = resumePath;
        
        // If resume changed and student was previously verified, 
        // set them as unverified and require re-verification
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
        return res.json({ 
          message: resumeChanged && student.verified === false ? 
            'Resume uploaded - verification required due to resume change' : 
            'Resume uploaded and student record updated', 
          path: resumePath, 
          student,
          requiresVerification: resumeChanged && !student.verified
        });
      }
    }

    // Otherwise just return the uploaded file info
    return res.status(201).json({ message: 'Resume uploaded', path: resumePath });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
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
