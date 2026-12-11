const path = require('node:path');
const express = require('express');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { User, Post, Event, Registration, ProgramRequest } = require('./models');
const { validateSignup, validatePost, validateEvent, validateRegistration } = require('./validation');

const root = path.resolve(__dirname, '..');
const pages = new Set(['index.html', 'about.html', 'coaching.html', 'tournaments.html', 'activities.html', 'gallery.html', 'coupons.html', 'social.html', 'contact.html', 'register.html', 'blog.html', 'login.html', 'signup.html', 'dashboard.html']);
const publicUser = (user) => ({ id: String(user._id), name: user.name, email: user.email, role: user.role });
const failure = (res, errors, status = 400) => res.status(status).json({ errors });

function createApp({ mongoUrl = process.env.MONGO_URI, sessionSecret = process.env.SESSION_SECRET, sessionStore } = {}) {
  if (!sessionSecret || sessionSecret.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters.');
  if (!sessionStore && !mongoUrl) throw new Error('MONGO_URI is required.');
  const app = express();
  const production = process.env.NODE_ENV === 'production';
  const secureCookies = production || process.env.HTTPS === 'true';
  if (production) app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (production && req.protocol !== 'https') return res.redirect(308, `https://${req.get('host')}${req.originalUrl}`);
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  app.use(session({
    name: 'splashes.sid',
    secret: sessionSecret,
    store: sessionStore || MongoStore.create({ mongoUrl }),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: secureCookies, maxAge: 1000 * 60 * 60 * 24 }
  }));
  // All state-changing browser requests must come from this site's origin.
  app.use('/api', (req, res, next) => {
    if (!['POST', 'PATCH', 'DELETE'].includes(req.method)) return next();
    const origin = req.get('origin');
    if (origin && origin !== `${req.protocol}://${req.get('host')}`) return failure(res, ['Invalid request origin.'], 403);
    next();
  });

  async function requireMember(req, res, next) {
    if (!req.session.userId) return failure(res, ['Please log in first.'], 401);
    const user = await User.findById(req.session.userId);
    if (!user) return failure(res, ['Account not found.'], 401);
    req.user = user;
    next();
  }
  function requireAdmin(req, res, next) {
    if (req.user.role !== 'admin') return failure(res, ['Administrator access required.'], 403);
    next();
  }

  app.get('/api/me', async (req, res) => {
    if (!req.session.userId) return res.json({ user: null });
    const user = await User.findById(req.session.userId);
    res.json({ user: user ? publicUser(user) : null });
  });
  app.post('/api/auth/signup', async (req, res) => {
    const { errors, data } = validateSignup(req.body);
    if (errors.length) return failure(res, errors);
    if (await User.exists({ email: data.email })) return failure(res, ['Email already registered.'], 409);
    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await User.create({ name: data.name, email: data.email, passwordHash, role: 'member' });
    await new Promise((resolve, reject) => req.session.regenerate((error) => error ? reject(error) : resolve()));
    req.session.userId = String(user._id);
    res.status(201).json({ user: publicUser(user) });
  });
  app.post('/api/auth/login', async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = req.body.password;
    if (!email || typeof password !== 'string') return failure(res, ['Enter your email and password.']);
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !await bcrypt.compare(password, user.passwordHash)) return failure(res, ['Invalid email or password.'], 401);
    await new Promise((resolve, reject) => req.session.regenerate((error) => error ? reject(error) : resolve()));
    req.session.userId = String(user._id);
    res.json({ user: publicUser(user) });
  });
  app.post('/api/auth/logout', (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie('splashes.sid');
      res.json({ ok: true });
    });
  });

  app.get('/api/posts', async (req, res) => {
    const posts = await Post.find({ published: true }).sort({ createdAt: -1 }).lean();
    res.json({ posts });
  });
  app.post('/api/posts', requireMember, requireAdmin, async (req, res) => {
    const { errors, data } = validatePost(req.body);
    if (errors.length) return failure(res, errors);
    const post = await Post.create({ ...data, author: req.user._id });
    res.status(201).json({ post });
  });
  app.patch('/api/posts/:id', requireMember, requireAdmin, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return failure(res, ['Invalid post.']);
    const { errors, data } = validatePost(req.body);
    if (errors.length) return failure(res, errors);
    const post = await Post.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!post) return failure(res, ['Post not found.'], 404);
    res.json({ post });
  });
  app.delete('/api/posts/:id', requireMember, requireAdmin, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return failure(res, ['Invalid post.']);
    const post = await Post.findByIdAndDelete(req.params.id);
    if (!post) return failure(res, ['Post not found.'], 404);
    res.json({ ok: true });
  });

  app.get('/api/events', async (req, res) => {
    const events = await Event.find().sort({ eventCode: 1, date: 1, eventName: 1 }).lean();
    res.json({ events });
  });
  app.post('/api/events', requireMember, requireAdmin, async (req, res) => {
    const { errors, data } = validateEvent(req.body);
    if (errors.length) return failure(res, errors);
    const event = await Event.create(data);
    res.status(201).json({ event });
  });
  app.patch('/api/events/:id', requireMember, requireAdmin, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return failure(res, ['Invalid event.']);
    const { errors, data } = validateEvent(req.body);
    if (errors.length) return failure(res, errors);
    const event = await Event.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!event) return failure(res, ['Event not found.'], 404);
    res.json({ event });
  });
  app.delete('/api/events/:id', requireMember, requireAdmin, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return failure(res, ['Invalid event.']);
    if (await Registration.exists({ event: req.params.id })) return failure(res, ['This event already has registrations.'], 409);
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return failure(res, ['Event not found.'], 404);
    res.json({ ok: true });
  });

  app.get('/api/registrations/mine', requireMember, async (req, res) => {
    const registrations = await Registration.find({ user: req.user._id }).populate('event', 'title date location').sort({ createdAt: -1 }).lean();
    const programRequests = await ProgramRequest.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ registrations, programRequests });
  });
  app.post('/api/registrations', async (req, res) => {
    const { errors, data } = validateRegistration(req.body);
    if (errors.length) return failure(res, errors);
    const user = req.session.userId ? await User.findById(req.session.userId) : null;
    const event = await Event.findById(data.eventId);
    if (!event) return failure(res, ['Choose an available event.'], 404);
    const eventName = event.eventName || event.title || event.eventCode;
    if (!user) {
      const request = await ProgramRequest.create({ ...data, event: event._id, eventName });
      return res.status(201).json({ request });
    }
    const count = await Registration.countDocuments({ event: event._id });
    if (count >= event.capacity) return failure(res, ['This event is full.'], 409);
    const registration = await Registration.create({ ...data, event: event._id, user: user._id });
    res.status(201).json({ registration });
  });

  for (const directory of ['css', 'js', 'images']) app.use(`/${directory}`, express.static(path.join(root, directory)));
  app.get('/manifest.webmanifest', (req, res) => res.type('application/manifest+json').sendFile(path.join(root, 'manifest.webmanifest')));
  app.get('/sw.js', (req, res) => res.type('application/javascript').sendFile(path.join(root, 'sw.js')));
  app.get('/', (req, res) => res.sendFile(path.join(root, 'index.html')));
  app.get('/:page', (req, res, next) => pages.has(req.params.page) ? res.sendFile(path.join(root, req.params.page)) : next());
  app.use((req, res) => failure(res, ['Page not found.'], 404));
  app.use((error, req, res, next) => {
    if (error.code === 11000) return failure(res, ['This account or event registration already exists.'], 409);
    console.error(error);
    failure(res, ['Something went wrong. Please try again.'], 500);
  });
  return app;
}

module.exports = { createApp };
