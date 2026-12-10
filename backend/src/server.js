const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');

const config = require('./config/env');
const { ensureDirs } = require('./store/jsonStore');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const notesRoutes = require('./routes/notes');
const vtuRoutes = require('./routes/vtu');
const codeRoutes = require('./routes/code');
const quizRoutes = require('./routes/quizzes');
const contactRoutes = require('./routes/contact');
const adminRoutes = require('./routes/admin');
const certificatesRoutes = require('./routes/certificates');
const internshipsRoutes = require('./routes/internships');

ensureDirs();

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: [...new Set([...config.clientUrls, 'http://localhost:5173', 'http://127.0.0.1:5173'])],
    credentials: true,
  })
);
app.use(morgan('dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

app.use('/uploads/avatars', express.static(path.join(config.uploadsDir, 'avatars')));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'EduPath API',
    timestamp: new Date().toISOString(),
    judge0Configured: Boolean(config.judge0ApiUrl && config.judge0ApiKey),
    mongodbConfigured: Boolean(config.mongodbUri),
    supabaseConfigured: Boolean(config.supabaseUrl && config.supabaseServiceKey),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/vtu', vtuRoutes);
app.use('/api/code', codeRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/certificates', certificatesRoutes);
app.use('/api/internships', internshipsRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

app.listen(config.port, () => {
  console.log(`EduPath API running on http://localhost:${config.port}`);
});
