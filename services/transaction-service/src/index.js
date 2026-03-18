require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { initDB } = require('./config/db');
const { connectMongo } = require('./config/mongo');
const { connectRabbitMQ } = require('./config/rabbitmq');
const transactionRoutes = require('./routes/transactions');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(morgan('combined'));
app.use(express.json());

app.use('/api/transactions', transactionRoutes);
app.get('/health', (_, res) => res.json({ status: 'ok', service: 'transaction-service' }));

const start = async () => {
  await initDB();
  await connectMongo();
  await connectRabbitMQ();
  app.listen(process.env.PORT || 3003, () => console.log(`Transaction service on port ${process.env.PORT || 3003}`));
};

start();
