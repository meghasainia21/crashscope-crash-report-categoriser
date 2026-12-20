import mongoose, { Schema } from 'mongoose';

// Optional MongoDB persistence schema. Local mode uses the durable JSON store.
const issueSchema = new Schema(
  {
    publicId: { type: String, unique: true, index: true },
    title: String,
    exceptionType: String,
    fingerprint: String,
    fingerprintVersion: Number,
    status: String,
    reportIds: [String],
    userIds: [String],
    releases: [String],
    firstSeen: Date,
    lastSeen: Date,
    exampleStack: String,
    priority: Number,
  },
  { timestamps: true },
);

export const IssueModel =
  mongoose.models.Issue || mongoose.model('Issue', issueSchema);
