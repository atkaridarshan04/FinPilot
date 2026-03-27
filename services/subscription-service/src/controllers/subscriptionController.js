const Stripe = require('stripe');
const { pool } = require('../config/db');
const { publish } = require('../config/rabbitmq');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');

// GET /api/subscriptions/plans
const getPlans = async (req, res) => {
  try {
    const [plans] = await pool.execute('SELECT * FROM subscription_plans WHERE is_active = TRUE ORDER BY price_monthly ASC');
    res.json(plans.map(p => ({ ...p, features: JSON.parse(p.features) })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch plans' });
  }
};

// GET /api/subscriptions/me
const getMySubscription = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT us.*, sp.name as plan_name, sp.price_monthly, sp.price_yearly, sp.features
       FROM user_subscriptions us
       JOIN subscription_plans sp ON us.plan_id = sp.id
       WHERE us.user_id = ?`,
      [req.user.id]
    );

    if (!rows.length) {
      // Return free plan info for users without a subscription record
      const [freePlan] = await pool.execute("SELECT * FROM subscription_plans WHERE name = 'Free' LIMIT 1");
      return res.json({
        status: 'free',
        plan_name: 'Free',
        features: freePlan.length ? JSON.parse(freePlan[0].features) : [],
      });
    }

    const sub = rows[0];
    res.json({ ...sub, features: JSON.parse(sub.features) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch subscription' });
  }
};

// POST /api/subscriptions/checkout
const createCheckout = async (req, res) => {
  const { plan_id, billing_cycle = 'monthly' } = req.body;
  if (!plan_id) return res.status(400).json({ error: 'plan_id required' });

  try {
    const [plans] = await pool.execute('SELECT * FROM subscription_plans WHERE id = ? AND is_active = TRUE', [plan_id]);
    if (!plans.length) return res.status(404).json({ error: 'Plan not found' });

    const plan = plans[0];

    // Free plan — just upsert subscription record
    if (plan.price_monthly === 0) {
      await pool.execute(
        `INSERT INTO user_subscriptions (user_id, plan_id, status, billing_cycle)
         VALUES (?, ?, 'free', ?)
         ON DUPLICATE KEY UPDATE plan_id=VALUES(plan_id), status='free', billing_cycle=VALUES(billing_cycle), updated_at=NOW()`,
        [req.user.id, plan_id, billing_cycle]
      );
      return res.json({ url: null, message: 'Switched to Free plan' });
    }

    const priceId = billing_cycle === 'yearly' ? plan.stripe_price_yearly : plan.stripe_price_monthly;
    if (!priceId) return res.status(400).json({ error: 'Stripe price not configured for this plan' });

    // Get or create Stripe customer
    let customerId;
    const [existing] = await pool.execute('SELECT stripe_customer_id FROM user_subscriptions WHERE user_id = ?', [req.user.id]);
    if (existing.length && existing[0].stripe_customer_id) {
      customerId = existing[0].stripe_customer_id;
    } else {
      const customer = await stripe.customers.create({
        email: req.user.email,
        metadata: { user_id: req.user.id },
      });
      customerId = customer.id;
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.CLIENT_URL}/subscription?success=true`,
      cancel_url: `${process.env.CLIENT_URL}/subscription?cancelled=true`,
      metadata: { user_id: req.user.id, plan_id, billing_cycle },
    });

    res.json({ url: session.url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Checkout creation failed' });
  }
};

// POST /api/subscriptions/portal  — billing portal for managing/cancelling
const createPortalSession = async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT stripe_customer_id FROM user_subscriptions WHERE user_id = ?', [req.user.id]);
    if (!rows.length || !rows[0].stripe_customer_id) {
      return res.status(400).json({ error: 'No active paid subscription found' });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: rows[0].stripe_customer_id,
      return_url: `${process.env.CLIENT_URL}/subscription`,
    });

    res.json({ url: session.url });
  } catch (err) {
    res.status(500).json({ error: 'Portal session creation failed' });
  }
};

// POST /api/subscriptions/webhook  — Stripe webhook handler
const handleWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).json({ error: `Webhook error: ${err.message}` });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const { user_id, plan_id, billing_cycle } = session.metadata;
        await pool.execute(
          `INSERT INTO user_subscriptions (user_id, plan_id, stripe_customer_id, stripe_subscription_id, status, billing_cycle)
           VALUES (?, ?, ?, ?, 'active', ?)
           ON DUPLICATE KEY UPDATE
             plan_id=VALUES(plan_id), stripe_customer_id=VALUES(stripe_customer_id),
             stripe_subscription_id=VALUES(stripe_subscription_id), status='active',
             billing_cycle=VALUES(billing_cycle), updated_at=NOW()`,
          [user_id, plan_id, session.customer, session.subscription, billing_cycle]
        );
        publish('subscription.activated', { userId: user_id, planId: plan_id });
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object;
        const sub = await stripe.subscriptions.retrieve(invoice.subscription);
        await pool.execute(
          `UPDATE user_subscriptions SET status='active',
           current_period_start=FROM_UNIXTIME(?), current_period_end=FROM_UNIXTIME(?), updated_at=NOW()
           WHERE stripe_subscription_id=?`,
          [sub.current_period_start, sub.current_period_end, invoice.subscription]
        );
        break;
      }

      case 'invoice.payment_failed': {
        await pool.execute(
          "UPDATE user_subscriptions SET status='past_due', updated_at=NOW() WHERE stripe_subscription_id=?",
          [event.data.object.subscription]
        );
        break;
      }

      case 'customer.subscription.deleted': {
        const subId = event.data.object.id;
        const [freePlan] = await pool.execute("SELECT id FROM subscription_plans WHERE name='Free' LIMIT 1");
        if (freePlan.length) {
          await pool.execute(
            "UPDATE user_subscriptions SET status='free', plan_id=?, stripe_subscription_id=NULL, updated_at=NOW() WHERE stripe_subscription_id=?",
            [freePlan[0].id, subId]
          );
        }
        publish('subscription.cancelled', { stripeSubscriptionId: subId });
        break;
      }
    }
  } catch (err) {
    console.error('Webhook handler error:', err);
  }

  res.json({ received: true });
};

module.exports = { getPlans, getMySubscription, createCheckout, createPortalSession, handleWebhook };
