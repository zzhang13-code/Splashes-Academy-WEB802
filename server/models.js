const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['member', 'admin'], default: 'member' }
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  title: { type: String, required: true, maxlength: 120 },
  excerpt: { type: String, required: true, maxlength: 240 },
  body: { type: String, required: true, maxlength: 10000 },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  published: { type: Boolean, default: true }
}, { timestamps: true });

const eventSchema = new mongoose.Schema({
  title: { type: String, maxlength: 120 },
  eventName: { type: String, maxlength: 120 },
  eventCode: { type: String, maxlength: 40 },
  date: { type: Date, required: true },
  location: { type: String, required: true, maxlength: 120 },
  level: { type: String, enum: ['Beginner', 'Intermediate', 'Competitive', 'Elite'], required: true },
  description: { type: String, required: true, maxlength: 1000 },
  capacity: { type: Number, min: 1, max: 500, required: true }
}, { timestamps: true });

const programRequestSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  eventName: { type: String, required: true, maxlength: 120 },
  firstName: { type: String, required: true, maxlength: 80 },
  lastName: { type: String, required: true, maxlength: 80 },
  age: { type: Number, required: true, min: 4, max: 99 },
  level: { type: String, required: true },
  interest: { type: String, required: true },
  startDate: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  coupon: { type: String, default: '' }
}, { timestamps: true });

const registrationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  firstName: { type: String, required: true, maxlength: 80 },
  lastName: { type: String, required: true, maxlength: 80 },
  age: { type: Number, required: true, min: 4, max: 99 },
  level: { type: String, required: true },
  interest: { type: String, required: true },
  startDate: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  coupon: { type: String, default: '' }
}, { timestamps: true });
registrationSchema.index({ user: 1, event: 1 }, { unique: true });

module.exports = {
  User: mongoose.model('User', userSchema),
  Post: mongoose.model('Post', postSchema),
  Event: mongoose.model('Event', eventSchema),
  Registration: mongoose.model('Registration', registrationSchema),
  ProgramRequest: mongoose.model('ProgramRequest', programRequestSchema)
};
