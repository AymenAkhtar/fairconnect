const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const passport = require('passport');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

dotenv.config();
require('./config/passport');
const posthog = require('./config/posthog');
posthog.init();

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
const allowedOrigins = [process.env.CLIENT_URL, 'http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173'];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) callback(null, true);
    else callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

// Static files (resume uploads)
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth',         require('./routes/auth'));
app.use('/api/fairs',        require('./routes/fairs'));
app.use('/api/companies',    require('./routes/companies'));
app.use('/api/jobs',         require('./routes/jobs'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/reviews',      require('./routes/reviews'));
app.use('/api/students',     require('./routes/students'));
app.use('/api/analytics',    require('./routes/analytics'));
app.use('/api/interviews',   require('./routes/interviews'));
app.use('/api/ai-match',    require('./routes/aiMatch'));
app.use('/api/chatbot',     require('./routes/chatbot'));

// Chatbot API check
if (process.env.OPENROUTER_API_KEY) {
  console.log('🤖 FairBot chatbot initialized (OpenRouter)');
} else {
  console.warn('⚠️  OPENROUTER_API_KEY not set — chatbot will not work');
}

// Health check
app.get('/', (req, res) => res.json({ message: 'FairConnect API Running ✅' }));

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
