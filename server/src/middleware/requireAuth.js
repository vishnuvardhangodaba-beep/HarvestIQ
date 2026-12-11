'use strict';
const jwt = require('jsonwebtoken');
module.exports = function requireAuth(req, res, next) {
  const secret = process.env.JWT_SECRET;
  if (!secret) return res.status(503).json({ message: 'Authentication is not configured. Set JWT_SECRET before using protected routes.' });
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : req.headers.cookie?.split(';').map(v => v.trim()).find(v => v.startsWith('harvestiq_session='))?.slice('harvestiq_session='.length);
  if (!token) return res.status(401).json({ message: 'Sign in to continue.' });
  try { req.auth = jwt.verify(decodeURIComponent(token), secret, { issuer: 'harvestiq' }); next(); }
  catch { res.clearCookie('harvestiq_session', { httpOnly: true, sameSite: 'lax', path: '/' }); return res.status(401).json({ message: 'Session expired. Sign in again.' }); }
};
