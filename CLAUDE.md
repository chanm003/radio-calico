# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Radio Calico is a web-based HLS radio stream player with dual backend architecture:
- **Node.js/Express** (server.js): Primary production server for streaming, ratings, and frontend
- **Flask/Python** (app.py): Secondary backend for user management with SQLite database

### Style Guide
- a style guide exists in RadioCalico_Style_Guide.txt
- logo file RadioCalicoLogoTM.png

## Development Commands

### Node.js/Express Server (Primary)
```bash
# Start production server
npm start

# Development with auto-reload
npm run dev

# Install dependencies
npm install
```

### Flask Server (Secondary)
```bash
# Install Python dependencies
pip install -r requirements.txt

# Run Flask server
python app.py
```

The Express server runs on port 3000 by default. The Flask server also defaults to port 3000 (configure via PORT environment variable to avoid conflicts).

## Architecture

### Backend Structure

**server.js** - Main Express application with:
- Static file serving from `public/` directory
- Cookie-based user tracking (UUID assigned to each user)
- File-based ratings persistence (`ratings.json`)
- HTTPS proxy endpoints for stream metadata and album art
- Song rating API with vote tracking (up/down votes per user)

**app.py** - Flask application with:
- SQLite database (`database.sqlite`) for user management
- User CRUD API endpoints
- Database connection managed through Flask's `g` context

### Data Storage

**ratings.json** - File-based storage with structure:
```json
{
  "ratings": {
    "songKey": { "up": 0, "down": 0, "artist": "...", "title": "..." }
  },
  "userVotes": {
    "userId": { "songKey": "up" }
  }
}
```

**database.sqlite** - SQLite database with `users` table (id, name, email, created_at)

### Frontend

**public/index.html** - Single-page application structure
**public/styles.css** - Stylesheet with responsive design
**public/app.js** - Main application JavaScript with:
- HLS.js integration for stream playback
- Real-time metadata display (artist, title, album art)
- Rating UI (thumbs up/down buttons)
- Custom audio controls (play/pause, volume)
- Automatic metadata polling every 10 seconds

### API Endpoints

**Express (server.js)**:
- `GET /api/metadata` - Proxies stream metadata from CloudFront
- `GET /api/cover` - Proxies album art from CloudFront
- `GET /api/ratings/:songKey` - Get ratings and user's vote for a song
- `POST /api/ratings` - Submit or change a vote (requires songKey, artist, title, vote)

**Flask (app.py)**:
- `GET /api/status` - Health check endpoint
- `POST /api/users` - Create new user (name, email required)
- `GET /api/users` - List all users
- `GET /api/users/:id` - Get specific user

## Stream Configuration

The HLS stream is hosted on CloudFront:
- Base URL: `https://d3d4yli4hf5bmh.cloudfront.net`
- Stream: `/hls/live.m3u8`
- Metadata: `/metadatav2.json`
- Cover art: `/cover.jpg`

## Key Implementation Details

- **User Identification**: Express server assigns UUID via httpOnly cookie (1-year expiration)
- **Vote Logic**: Users can vote once per song, can change vote (removes old, adds new), cannot vote same way twice
- **Song Keys**: Generated from artist and title to uniquely identify tracks
- **Error Handling**: Stream player includes auto-recovery for connection issues
