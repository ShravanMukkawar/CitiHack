const TPO = require('../Models/tpo');

// Create university TPO
exports.createTPO = async (req, res) => {
  try {
    const { firebaseUid, email, name, university } = req.body;
    const tpo = new TPO({ firebaseUid, email, name, university });
    await tpo.save();
    res.status(201).json({ message: 'TPO created', tpo });
  } catch (err) {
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
