let admin;
try {
  // Try to require firebase-admin if installed and configured
  admin = require('firebase-admin');
} catch (e) {
  admin = null;
}

module.exports = async function firebaseAuth(req, res, next) {
  if (!admin || !admin.apps || admin.apps.length === 0) {
    // firebase-admin not available or not initialized; skip verification
    return next();
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return next();
  const idToken = authHeader.split(' ')[1];
  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    req.user = { uid: decoded.uid, email: decoded.email };
    return next();
  } catch (err) {
    console.warn('Failed to verify Firebase ID token:', err.message || err);
    // Do not block request entirely; allow handlers to fallback to body-provided firebaseUid
    return next();
  }
};