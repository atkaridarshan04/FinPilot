require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { initDB } = require('./config/db');
const { connectRabbitMQ } = require('./config/rabbitmq');
const subscriptionRoutes = require('./routes/subscription');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(morgan('combined'));

// Stripe webhook needs raw body — must be before express.json()
app.use('/api/subscriptions/webhook', express.raw({ type: 'application/json' }));
app.use(express.json());

app.use('/api/subscriptions', rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));
app.use('/api/subscriptions', subscriptionRoutes);

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'subscription-service' }));

const start = async () => {
  await initDB();
  await connectRabbitMQ();
  app.listen(process.env.PORT || 3006, () =>
    console.log(`Subscription service on port ${process.env.PORT || 3006}`)
  );
};

start();
