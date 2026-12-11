require('dotenv').config(); // reads FIREBASE_API_KEY (and PORT, CORS_ORIGIN) from the .env file
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const optionalAuth = require('./middleware/optionalAuth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '2mb' })); // 2mb: a movie can carry a small uploaded poster image
// CORS_ORIGIN can limit which website may call the API, e.g. CORS_ORIGIN=http://localhost:5173
app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN.split(',') } : undefined));

app.get('/', (req, res) => {
  res.json({
    message: 'SIA101 REST API Server is running!',
    status: 'Online',
    endpoints: ['/api/auth/login', '/api/movies', '/api/genres', '/api/directors', '/api/actors', '/api/cast', '/api/movie-actors', '/api/reviews'],
  });
});

app.use('/api', optionalAuth, apiRoutes);

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(errorHandler);

// Only start listening when run directly (so tests can import the app)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
