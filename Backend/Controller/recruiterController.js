const Recruiter = require('../Models/recruiter');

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
    const recruiters = await Recruiter.find();
    res.json(recruiters);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get recruiter by id
exports.getRecruiterById = async (req, res) => {
  try {
    const recruiter = await Recruiter.findById(req.params.id);
    if (!recruiter) return res.status(404).json({ error: 'Recruiter not found' });
    res.json(recruiter);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Update recruiter by id
exports.updateRecruiter = async (req, res) => {
  try {
    const recruiter = await Recruiter.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!recruiter) return res.status(404).json({ error: 'Recruiter not found' });
    res.json(recruiter);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete recruiter by id
exports.deleteRecruiter = async (req, res) => {
  try {
    const recruiter = await Recruiter.findByIdAndDelete(req.params.id);
    if (!recruiter) return res.status(404).json({ error: 'Recruiter not found' });
    res.json({ message: 'Recruiter deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};
