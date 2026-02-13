# Radio Calico

A web-based HLS radio stream player built with Express.js.

## Features

- HLS stream playback with lossless audio support
- Modern, responsive web interface
- Play/pause and volume controls
- Error handling and auto-recovery

## Installation

```bash
npm install
```

## Usage

Start the server:

```bash
npm start
```

For development with auto-reload:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Stream URL

The player is configured to stream from:
`https://d3d4yli4hf5bmh.cloudfront.net/hls/live.m3u8`

## Tech Stack

- Express.js - Web server
- hls.js - HLS streaming library
- HTML5 Audio API
