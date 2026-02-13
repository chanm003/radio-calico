# Radio Calico

A web-based HLS radio stream player with real-time metadata display, song ratings, and user management.

## Features

### Stream Playback
- HLS stream playback with HLS.js integration
- Custom audio controls (play/pause, volume)
- Real-time metadata display (artist, title, album art)
- Automatic metadata updates every 10 seconds
- Error handling and auto-recovery for stream interruptions

### Song Ratings
- Thumbs up/down voting system
- Vote tracking per user
- Users can change their vote
- Persistent ratings storage
- Real-time rating display

### User Management
- Cookie-based user identification (UUID)
- SQLite database for user data
- User CRUD operations via API

## Tech Stack

### Frontend
- HTML5 Audio API
- HLS.js - HLS streaming library
- Vanilla JavaScript
- Responsive CSS design

### Backend
- **Node.js/Express** (Primary) - Stream playback, ratings, static file serving
- **Flask/Python** (Secondary) - User management with SQLite database
- CloudFront CDN for stream delivery

## Installation

### Prerequisites
- Node.js (v14 or higher)
- Python 3.7+ (for Flask backend)
- npm or yarn

### Node.js/Express Server Setup

```bash
# Install dependencies
npm install

# Start production server
npm start

# Development with auto-reload
npm run dev
```

The Express server runs on port 3000 by default.

### Flask Server Setup

```bash
# Install Python dependencies
pip install -r requirements.txt

# Run Flask server
python app.py
```

The Flask server also defaults to port 3000. Configure via `PORT` environment variable to avoid conflicts if running both servers simultaneously.

## Usage

1. Start the Express server:
   ```bash
   npm start
   ```

2. Open your browser to `http://localhost:3000`

3. (Optional) Start the Flask server on a different port for user management:
   ```bash
   PORT=5000 python app.py
   ```

## API Documentation

### Express Endpoints (server.js)

#### Stream & Metadata
- `GET /api/metadata` - Proxies stream metadata from CloudFront
  - Returns: Current song artist, title, and album information

- `GET /api/cover` - Proxies album art from CloudFront
  - Returns: JPEG image of current album cover

#### Ratings
- `GET /api/ratings/:songKey` - Get ratings and user's vote for a song
  - Returns: `{ up: number, down: number, userVote: "up"|"down"|null }`

- `POST /api/ratings` - Submit or change a vote
  - Body: `{ songKey: string, artist: string, title: string, vote: "up"|"down" }`
  - Returns: Updated rating counts and user's vote
  - Note: Users can change their vote; voting the same way twice removes the vote

### Flask Endpoints (app.py)

#### User Management
- `GET /api/status` - Health check endpoint
  - Returns: `{ status: "ok" }`

- `POST /api/users` - Create new user
  - Body: `{ name: string, email: string }`
  - Returns: Created user object with ID

- `GET /api/users` - List all users
  - Returns: Array of user objects

- `GET /api/users/:id` - Get specific user
  - Returns: User object

## Project Structure

```
radiocalico/
├── public/                 # Frontend assets
│   ├── index.html         # Main HTML page
│   ├── app.js             # Frontend JavaScript
│   ├── styles.css         # Stylesheet
│   └── RadioCalicoLogoTM.png
├── server.js              # Express server (primary backend)
├── app.py                 # Flask server (user management)
├── ratings.json           # Persistent ratings storage
├── database.sqlite        # SQLite database for users
├── package.json           # Node.js dependencies
├── requirements.txt       # Python dependencies
├── .gitignore
├── CLAUDE.md              # Development guide for Claude Code
└── README.md
```

## Data Storage

### ratings.json
File-based storage for song ratings and user votes:
```json
{
  "ratings": {
    "songKey": {
      "up": 0,
      "down": 0,
      "artist": "Artist Name",
      "title": "Song Title"
    }
  },
  "userVotes": {
    "userId": {
      "songKey": "up"
    }
  }
}
```

### database.sqlite
SQLite database with `users` table:
- `id` - Primary key
- `name` - User name
- `email` - User email
- `created_at` - Timestamp

## Stream Configuration

The application streams from CloudFront CDN:
- **Base URL**: `https://d3d4yli4hf5bmh.cloudfront.net`
- **Stream**: `/hls/live.m3u8`
- **Metadata**: `/metadatav2.json`
- **Cover Art**: `/cover.jpg`

## Key Implementation Details

- **User Identification**: Express server assigns UUID via httpOnly cookie (1-year expiration)
- **Vote Logic**: Users can vote once per song, can change vote (removes old, adds new), cannot vote same way twice
- **Song Keys**: Generated from artist and title to uniquely identify tracks across sessions
- **Auto-Recovery**: Stream player includes connection error handling with automatic recovery

## Development

### Running Both Servers
For full functionality, you may want to run both servers:

```bash
# Terminal 1: Express server
npm run dev

# Terminal 2: Flask server (on different port)
PORT=5000 python app.py
```

### Style Guide
See `RadioCalico_Style_Guide.txt` for branding and design guidelines.

## License

Copyright © Radio Calico. All rights reserved.
