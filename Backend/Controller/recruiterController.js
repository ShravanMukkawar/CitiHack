const Recruiter = require('../Models/recruiter');

// Helper: find recruiter by param (firebaseUid or ObjectId)
async function findRecruiterByParam(paramId) {
  let recruiter = null;
  if (paramId) {
    // try firebaseUid first
    recruiter = await Recruiter.findOne({ firebaseUid: paramId });
    if (!recruiter) {
      try {
        recruiter = await Recruiter.findById(paramId);
      } catch (e) {
        recruiter = null;
      }
    }
  }
  return recruiter;
}

// Create recruiter
exports.createRecruiter = async (req, res) => {
  try {
    const { firebaseUid, email, name, company } = req.body;
    const recruiter = new Recruiter({ firebaseUid, email, name, company });
    await recruiter.save();
    res.status(201).json({ message: 'Recruiter created', recruiter });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all recruiters
exports.getAllRecruiters = async (req, res) => {
  try {
    console.log("hi")
    const recruiters = await Recruiter.find();
    res.json(recruiters);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get recruiter by firebaseUid (for logged-in recruiter)
exports.getRecruiterByUid = async (req, res) => {
  try {
    const uid = req.params.uid;
    const recruiter = await Recruiter.findOne({ firebaseUid: uid }).populate({ path: 'jobPosts', options: { sort: { createdAt: -1 } } });
    if (!recruiter) return res.status(404).json({ error: 'Recruiter not found' });
    res.json(recruiter);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get recruiter by id (handles both Firebase UID and MongoDB ObjectId)
exports.getRecruiterById = async (req, res) => {
  try {
    const recruiter = await findRecruiterByParam(req.params.id);
    if (!recruiter) return res.status(404).json({ error: 'Recruiter not found' });
    
    await recruiter.populate({ path: 'jobPosts', options: { sort: { createdAt: -1 } } });
    res.json(recruiter);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Update recruiter by id (handles both Firebase UID and MongoDB ObjectId)
exports.updateRecruiter = async (req, res) => {
  try {
    let recruiter = await findRecruiterByParam(req.params.id);
    if (!recruiter) return res.status(404).json({ error: 'Recruiter not found' });
    
    // Update the recruiter with new data
    Object.assign(recruiter, req.body);
    await recruiter.save();
    
    res.json(recruiter);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete recruiter by id (handles both Firebase UID and MongoDB ObjectId)
exports.deleteRecruiter = async (req, res) => {
  try {
    const recruiter = await findRecruiterByParam(req.params.id);
    if (!recruiter) return res.status(404).json({ error: 'Recruiter not found' });
    
    await Recruiter.findByIdAndDelete(recruiter._id);
    res.json({ message: 'Recruiter deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get recruiters that have posted jobs for a given university
// :id can be a TPO firebaseUid / ObjectId or a university name string
exports.getRecruitersByUniversity = async (req, res) => {
  try {
    const id = req.params.id;
    const Job = require('../Models/job');
    const TPO = require('../Models/tpo');

    // Resolve university name: try to find TPO by firebaseUid or _id
    let tpo = await TPO.findOne({ firebaseUid: id });
    if (!tpo) {
      tpo = await TPO.findById(id).exec();
    }

    let universityName = id; // fallback: treat id as university name
    if (tpo && tpo.university) universityName = tpo.university;

    // Find jobs that target this university
    const jobs = await Job.find({ targetUniversity: universityName }).populate('recruiter', 'company name email firebaseUid');

    // Collect unique recruiters and attach the university they target and job summaries
    const recruitersMap = new Map();
    jobs.forEach(job => {
      if (!job.recruiter) return;
      const rid = job.recruiter._id.toString();
      if (!recruitersMap.has(rid)) {
        recruitersMap.set(rid, {
          _id: job.recruiter._id,
          firebaseUid: job.recruiter.firebaseUid,
          name: job.recruiter.name,
          company: job.recruiter.company,
          email: job.recruiter.email,
          targetUniversities: new Set([universityName]),
          jobs: []
        });
      } else {
        recruitersMap.get(rid).targetUniversities.add(universityName);
      }
      recruitersMap.get(rid).jobs.push({ _id: job._id, title: job.title, verified: job.verified, pendingApproval: job.pendingApproval, jobDescriptionFile: job.jobDescriptionFile });
    });

    // Convert sets to arrays
    const recruiters = Array.from(recruitersMap.values()).map(r => ({
      _id: r._id,
      firebaseUid: r.firebaseUid,
      name: r.name,
      company: r.company,
      email: r.email,
      targetUniversities: Array.from(r.targetUniversities),
      jobs: r.jobs
    }));

    res.json({ university: universityName, recruiters });
  } catch (err) {
    console.error('getRecruitersByUniversity error', err);
    res.status(500).json({ error: 'Server error' });
  }
};
