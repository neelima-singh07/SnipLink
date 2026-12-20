import mongoose from 'mongoose';

// Store only minimal non-personal click metadata for the MVP.
const clickSchema = new mongoose.Schema({
  urlId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Url',
    required: true,
    index: true,
  },
  clickedAt: {
    type: Date,
    default: Date.now,
    required: true,
  },
});

const Click = mongoose.model('Click', clickSchema);

export default Click;
