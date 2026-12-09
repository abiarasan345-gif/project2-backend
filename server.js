require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const app = express();
app.use(cors({ origin: 'https://project1-frontend-theta.vercel.app' }));
app.use(express.json());
app.use('/api/auth', require('./routes/auth'));
app.use('/api/doctors', require('./routes/doctors'));
app.use('/api/appointments', require('./routes/appointments'));
connectDB().then(() => app.listen(process.env.PORT, () => console.log('Server on ' + process.env.PORT)))
  .catch((e) => { console.error(e.message); process.exit(1); });
