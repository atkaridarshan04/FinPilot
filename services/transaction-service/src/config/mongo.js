const mongoose = require('mongoose');

const connectMongo = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
  }
};

// Denormalized analytics document per user-month
const spendingAnalyticsSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  year: Number,
  month: Number,
  totalIncome: Number,
  totalExpenses: Number,
  categoryBreakdown: [{
    category: String,
    amount: Number,
    count: Number,
  }],
  topMerchants: [{ merchant: String, amount: Number }],
  updatedAt: { type: Date, default: Date.now },
});

spendingAnalyticsSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });
const SpendingAnalytics = mongoose.model('SpendingAnalytics', spendingAnalyticsSchema);

module.exports = { connectMongo, SpendingAnalytics };
