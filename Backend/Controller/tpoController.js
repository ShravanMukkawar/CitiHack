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

// Get TPO by id
exports.getTPOById = async (req, res) => {
  try {
    const tpo = await TPO.findById(req.params.id);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    res.json(tpo);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Update TPO by id
exports.updateTPO = async (req, res) => {
  try {
    const tpo = await TPO.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    res.json(tpo);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete TPO by id
exports.deleteTPO = async (req, res) => {
  try {
    const tpo = await TPO.findByIdAndDelete(req.params.id);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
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
    const students = await require('../Models/student').find({ university: tpo.university });
    console.log("hi")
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
    const paramId = req.params.id;
    const authUid = req.user && req.user.uid;
    const tpo = await findTPOByParamOrAuth(paramId, authUid);
    if (!tpo) return res.status(404).json({ error: 'TPO not found' });
    const student = await require('../Models/student').findOne({ firebaseUid: studentUid, university: tpo.university });
    if (!student) return res.status(404).json({ error: 'Student not found or not in your university' });
    student.verified = false;
    student.pendingVerification = false;
    student.rejected = true;
    student.rejectionReason = reason || 'Rejected by TPO';
    student.rejectedAt = new Date();
    await student.save();
    res.json({ message: 'Student rejected', student });
  } catch (err) {
    console.error('rejectVerification error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};
