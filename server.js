const express = require('express');
const path = require('path');
const https = require('https');
const cookieParser = require('cookie-parser');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

const STREAM_HOST = 'd3d4yli4hf5bmh.cloudfront.net';
const RATINGS_FILE = path.join(__dirname, 'ratings.json');

// Middleware
app.use(express.json());
app.use(cookieParser());

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// Initialize ratings file if it doesn't exist
if (!fs.existsSync(RATINGS_FILE)) {
  fs.writeFileSync(RATINGS_FILE, JSON.stringify({ ratings: {}, userVotes: {} }));
}

// Load ratings from file
function loadRatings() {
  try {
    const data = fs.readFileSync(RATINGS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return { ratings: {}, userVotes: {} };
  }
}

// Save ratings to file
function saveRatings(data) {
  fs.writeFileSync(RATINGS_FILE, JSON.stringify(data, null, 2));
}

// Ensure user has a unique ID
app.use((req, res, next) => {
  if (!req.cookies.userId) {
    res.cookie('userId', uuidv4(), { maxAge: 365 * 24 * 60 * 60 * 1000, httpOnly: true });
  }
  next();
});

// Proxy endpoint for metadata
app.get('/api/metadata', (req, res) => {
  const options = {
    hostname: STREAM_HOST,
    path: '/metadatav2.json',
    method: 'GET',
    headers: {
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache'
    }
  };

  https.get(options, (response) => {
    let data = '';

    response.on('data', (chunk) => {
      data += chunk;
    });

    response.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(data);
    });
  }).on('error', (err) => {
    console.error('Error fetching metadata:', err);
    res.status(500).json({ error: 'Failed to fetch metadata' });
  });
});

// Proxy endpoint for album art
app.get('/api/cover', (req, res) => {
  const options = {
    hostname: STREAM_HOST,
    path: '/cover.jpg',
    method: 'GET',
    headers: {
      'Cache-Control': 'no-cache'
    }
  };

  https.get(options, (response) => {
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'no-cache');
    response.pipe(res);
  }).on('error', (err) => {
    console.error('Error fetching cover art:', err);
    res.status(500).send('Failed to fetch cover art');
  });
});

// Get ratings for a specific song
app.get('/api/ratings/:songKey', (req, res) => {
  const { songKey } = req.params;
  const userId = req.cookies.userId;
  const data = loadRatings();

  const songRatings = data.ratings[songKey] || { up: 0, down: 0 };
  const userVote = data.userVotes[userId]?.[songKey] || null;

  res.json({
    up: songRatings.up,
    down: songRatings.down,
    userVote: userVote
  });
});

// Submit a rating for a song
app.post('/api/ratings', (req, res) => {
  const { songKey, artist, title, vote } = req.body;
  const userId = req.cookies.userId;

  if (!songKey || !artist || !title || !vote || !['up', 'down'].includes(vote)) {
    return res.status(400).json({ error: 'Invalid request' });
  }

  const data = loadRatings();

  // Initialize song ratings if not exists
  if (!data.ratings[songKey]) {
    data.ratings[songKey] = { up: 0, down: 0, artist, title };
  }

  // Initialize user votes if not exists
  if (!data.userVotes[userId]) {
    data.userVotes[userId] = {};
  }

  // Check if user already voted for this song
  const existingVote = data.userVotes[userId][songKey];

  if (existingVote === vote) {
    // User is trying to vote the same way again - not allowed
    return res.status(400).json({ error: 'You have already voted this way' });
  }

  if (existingVote) {
    // User is changing their vote - remove the old vote
    data.ratings[songKey][existingVote]--;
    if (data.ratings[songKey][existingVote] < 0) {
      data.ratings[songKey][existingVote] = 0;
    }
  }

  // Record the new vote
  data.ratings[songKey][vote]++;
  data.userVotes[userId][songKey] = vote;

  saveRatings(data);

  res.json({
    up: data.ratings[songKey].up,
    down: data.ratings[songKey].down,
    userVote: vote
  });
});

// Root route serves the index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`🎵 Radio Calico server running on http://localhost:${PORT}`);
});
