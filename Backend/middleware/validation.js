// Validation middleware for rejection requests

const validateRejection = (req, res, next) => {
  const { studentUid, reason } = req.body;
  
  // Check if studentUid is provided
  if (!studentUid) {
    return res.status(400).json({ 
      error: 'Student UID is required',
      field: 'studentUid'
    });
  }
  
  // Check if reason is provided
  if (!reason) {
    return res.status(400).json({ 
      error: 'Rejection reason is required',
      field: 'reason'
    });
  }
  
  // Trim and validate reason length
  const trimmedReason = reason.trim();
  if (trimmedReason.length === 0) {
    return res.status(400).json({ 
      error: 'Rejection reason cannot be empty',
      field: 'reason'
    });
  }
  
  if (trimmedReason.length < 10) {
    return res.status(400).json({ 
      error: 'Rejection reason must be at least 10 characters long',
      field: 'reason',
      currentLength: trimmedReason.length,
      minLength: 10
    });
  }
  
  if (trimmedReason.length > 500) {
    return res.status(400).json({ 
      error: 'Rejection reason is too long (maximum 500 characters)',
      field: 'reason',
      currentLength: trimmedReason.length,
      maxLength: 500
    });
  }
  
  // Store the trimmed reason back in the request body
  req.body.reason = trimmedReason;
  
  next();
};

module.exports = {
  validateRejection
};
