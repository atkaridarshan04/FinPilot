require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { initDB } = require('./config/db');
const { connectRabbitMQ } = require('./config/rabbitmq');
const portfolioRoutes = require('./routes/portfolio');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(morgan('combined'));
app.use(express.json());

app.use('/api/portfolio', portfolioRoutes);
app.get('/health', (_, res) => res.json({ status: 'ok', service: 'portfolio-service' }));

const start = async () => {
  await initDB();
  await connectRabbitMQ();
  app.listen(process.env.PORT || 3004, () => console.log(`Portfolio service on port ${process.env.PORT || 3004}`));
};

start();
