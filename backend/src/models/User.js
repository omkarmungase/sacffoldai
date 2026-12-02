import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const profileSchema = new mongoose.Schema(
  {
    headline: { type: String, trim: true, maxlength: 120, default: 'Software Engineering Candidate' },
    bio: { type: String, trim: true, maxlength: 600, default: '' },
    targetRole: { type: String, trim: true, maxlength: 80, default: 'Full Stack Developer' },
    experienceLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Intermediate',
    },
    preferredLanguages: {
      type: [String],
      default: ['JavaScript', 'Python'],
    },
    location: { type: String, trim: true, maxlength: 80, default: '' },
    githubUrl: { type: String, trim: true, maxlength: 200, default: '' },
    linkedinUrl: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    profile: {
      type: profileSchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

userSchema.statics.hashPassword = async function hashPassword(plainPassword) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plainPassword, salt);
};

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    profile: this.profile,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model('User', userSchema);
