const Razorpay = require('razorpay');
const crypto = require('crypto');
const { publish } = require('../config/rabbitmq');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || '',
  key_secret: process.env.RAZORPAY_KEY_SECRET || '',
});

const PLANS = [
  { id: 'plan_free', name: 'Free', price_monthly: 0, price_yearly: 0, features: ['Basic dashboard', 'Up to 2 accounts', '30-day transaction history', 'Basic insights'] },
  { id: 'plan_pro', name: 'Pro', price_monthly: 499, price_yearly: 4999, features: ['Everything in Free', 'Unlimited accounts', '1-year transaction history', 'Advanced insights', 'Debt planner', 'Portfolio tracking', 'Priority support'] },
  { id: 'plan_premium', name: 'Premium', price_monthly: 1299, price_yearly: 12999, features: ['Everything in Pro', 'Unlimited history', 'AI-powered recommendations', 'Tax reports', 'Dedicated advisor', 'API access', 'White-glove onboarding'] },
];

// In-memory subscription store: { [userId]: { plan_id, plan_name, status, billing_cycle, razorpay_payment_id } }
const userSubs = {};

const getPlans = (req, res) => res.json(PLANS);

const getMySubscription = (req, res) => {
  const sub = userSubs[req.user.id];
  if (!sub) return res.json({ status: 'free', plan_name: 'Free', features: PLANS[0].features });
  const plan = PLANS.find(p => p.id === sub.plan_id) || PLANS[0];
  res.json({ ...sub, plan_name: plan.name, features: plan.features });
};

const createCheckout = async (req, res) => {
  const { plan_id, billing_cycle = 'monthly' } = req.body;
  const plan = PLANS.find(p => p.id === plan_id);
  if (!plan) return res.status(404).json({ error: 'Plan not found' });

  if (plan.price_monthly === 0) {
    userSubs[req.user.id] = { plan_id, status: 'free', billing_cycle, razorpay_payment_id: null };
    return res.json({ order_id: null, message: 'Switched to Free plan' });
  }

  try {
    const priceInRupees = billing_cycle === 'yearly' ? plan.price_yearly : plan.price_monthly;
    const order = await razorpay.orders.create({
      amount: priceInRupees * 100,
      currency: 'INR',
      receipt: `fp_${String(req.user.id).slice(0, 8)}_${Date.now().toString().slice(-8)}`,
      notes: { user_id: String(req.user.id), plan_id, billing_cycle },
    });
    res.json({ order_id: order.id, amount: order.amount, currency: order.currency, key_id: process.env.RAZORPAY_KEY_ID, plan_name: plan.name, user_email: req.user.email });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Checkout creation failed' });
  }
};

const verifyPayment = (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan_id, billing_cycle } = req.body;

  const expectedSig = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSig !== razorpay_signature) {
    return res.status(400).json({ error: 'Invalid payment signature' });
  }

  userSubs[req.user.id] = { plan_id, status: 'active', billing_cycle, razorpay_payment_id };
  publish('subscription.activated', { userId: req.user.id, planId: plan_id });
  res.json({ success: true });
};

const cancelSubscription = (req, res) => {
  const existing = userSubs[req.user.id];
  userSubs[req.user.id] = { plan_id: existing?.plan_id || 'plan_free', status: 'cancelled', billing_cycle: existing?.billing_cycle || 'monthly', razorpay_payment_id: null };
  publish('subscription.cancelled', { userId: req.user.id });
  res.json({ success: true });
};

const resumeSubscription = (req, res) => {
  const existing = userSubs[req.user.id];
  if (!existing || !['cancelled', 'active'].includes(existing.status)) {
    return res.status(400).json({ error: 'No subscription to resume' });
  }
  userSubs[req.user.id] = { ...existing, status: 'active' };
  publish('subscription.resumed', { userId: req.user.id, planId: existing.plan_id });
  res.json({ success: true });
};

module.exports = { getPlans, getMySubscription, createCheckout, verifyPayment, cancelSubscription, resumeSubscription };
