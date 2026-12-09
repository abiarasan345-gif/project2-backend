require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const seedDemoDoctors = require('./scripts/seedDemoDoctors');

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((value) => value.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const fallbackOrigins = [
  'https://project1-frontend-theta.vercel.app',
  'https://project1-frontend-qdtd-psi.vercel.app'
];

function isProjectVercelPreview(origin) {
  try {
    const hostname = new URL(origin).hostname;
    return hostname.startsWith('project1-frontend-qdtd-') &&
      hostname.endsWith('.vercel.app');
  } catch {
    return false;
  }
}

const corsOptions = {
  origin(origin, callback) {
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      fallbackOrigins.includes(origin) ||
      isProjectVercelPreview(origin)
    ) {
      return callback(null, true);
    }

    console.warn('CORS blocked origin:', origin);
    return callback(new Error('Origin is not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({ message: 'MediBook API is running!' });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'MediBook API is healthy' });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/doctors', require('./routes/doctors'));
app.use('/api/appointments', require('./routes/appointments'));

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

const PORT = process.env.PORT || 5001;

connectDB()
  .then(async () => {
    // Seed idempotently on each deploy so demo doctors exist in Render's MongoDB.
    await seedDemoDoctors();
    app.listen(PORT, () => {
      console.log(`MediBook server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Database initialization failed:', error.message);
    process.exit(1);
  });
