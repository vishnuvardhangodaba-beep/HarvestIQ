'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');
const router = express.Router();
const attempts = new Map();
function rateLimit(req, res, next) {
  const now = Date.now(), key = req.ip || 'local', entry = attempts.get(key) || { count: 0, since: now };
  if (now - entry.since > 15 * 60_000) { entry.count = 0; entry.since = now; }
  if (++entry.count > 15) return res.status(429).json({ message: 'Too many authentication attempts. Try again in 15 minutes.' });
  attempts.set(key, entry); next();
}
const credentials = z.object({ email: z.string().email().max(254), password: z.string().min(10).max(128) });
function issue(user, res) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw Object.assign(new Error('Authentication is not configured; set JWT_SECRET.'), { statusCode: 503 });
  const token = jwt.sign({ sub: String(user._id), email: user.email }, secret, { expiresIn: '8h', issuer: 'harvestiq' });
  res.cookie('harvestiq_session', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000, path: '/' });
  return { user: { id: String(user._id), name: user.name, email: user.email } };
}
router.post('/auth/register', rateLimit, async (req, res, next) => {
  try {
    const value = credentials.extend({ name: z.string().trim().min(1).max(80) }).parse(req.body);
    if (!process.env.JWT_SECRET) return res.status(503).json({ message: 'Authentication is not configured; set JWT_SECRET.' });
    if (await User.exists({ email: value.email.toLowerCase() })) return res.status(409).json({ message: 'An account with this email already exists.' });
    const user = await User.create({ name: value.name, email: value.email, passwordHash: await bcrypt.hash(value.password, 12) });
    res.status(201).json(issue(user, res));
  } catch (error) { next(error); }
});
router.post('/auth/login', rateLimit, async (req, res, next) => {
  try {
    const value = credentials.parse(req.body);
    if (!process.env.JWT_SECRET) return res.status(503).json({ message: 'Authentication is not configured; set JWT_SECRET.' });
    const user = await User.findOne({ email: value.email.toLowerCase() }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(value.password, user.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect.' });
    res.json(issue(user, res));
  } catch (error) { next(error); }
});
router.get('/auth/me', requireAuth, async (req, res, next) => {
  try { const user = await User.findById(req.auth.sub).select('name email'); if (!user) return res.status(401).json({ message: 'Account no longer exists.' }); res.json({ user: { id: String(user._id), name: user.name, email: user.email } }); }
  catch (error) { next(error); }
});
router.post('/auth/logout', (_req, res) => { res.clearCookie('harvestiq_session', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' }); res.json({ ok: true }); });
module.exports = router;
