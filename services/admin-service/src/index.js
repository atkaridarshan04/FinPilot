require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const adminRoutes = require('./routes/admin');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(morgan('combined'));
app.use(express.json());

app.use('/api/admin', adminRoutes);
app.get('/health', (_, res) => res.json({ status: 'ok', service: 'admin-service' }));

app.listen(process.env.PORT || 3005, () => console.log(`Admin service on port ${process.env.PORT || 3005}`));
