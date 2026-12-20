import mongoose, { Schema } from 'mongoose';

const stateSnapshotSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    payload: { type: Buffer, required: true },
  },
  { timestamps: true },
);

export const StateSnapshot =
  mongoose.models.StateSnapshot || mongoose.model('StateSnapshot', stateSnapshotSchema);
