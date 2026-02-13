const audio = document.getElementById('audioPlayer');
const customPlayBtn = document.getElementById('customPlayBtn');
const customVolumeSlider = document.getElementById('customVolumeSlider');
const timeDisplay = document.getElementById('timeDisplay');
const streamUrl = 'https://d3d4yli4hf5bmh.cloudfront.net/hls/live.m3u8';

let hls;
let startTime = null;
let elapsedSeconds = 0;
let timerInterval = null;

// Initialize HLS
function initPlayer() {
    if (Hls.isSupported()) {
        hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true,
            backBufferLength: 90
        });

        hls.loadSource(streamUrl);
        hls.attachMedia(audio);

        hls.on(Hls.Events.MANIFEST_PARSED, function() {
            console.log('HLS manifest loaded, ready to play');
        });

        hls.on(Hls.Events.ERROR, function(event, data) {
            console.error('HLS error:', data);
            if (data.fatal) {
                switch(data.type) {
                    case Hls.ErrorTypes.NETWORK_ERROR:
                        console.log('Network error - trying to recover...');
                        hls.startLoad();
                        break;
                    case Hls.ErrorTypes.MEDIA_ERROR:
                        console.log('Media error - trying to recover...');
                        hls.recoverMediaError();
                        break;
                    default:
                        console.error('Fatal error - cannot recover');
                        hls.destroy();
                        break;
                }
            }
        });
    } else if (audio.canPlayType('application/vnd.apple.mpegurl')) {
        // Native HLS support (Safari)
        audio.src = streamUrl;
        console.log('Using native HLS support');
    } else {
        alert('HLS is not supported in your browser. Please use a modern browser like Chrome, Firefox, or Safari.');
    }
}

// Custom play/pause button
customPlayBtn.addEventListener('click', function() {
    if (audio.paused) {
        audio.play().then(() => {
            customPlayBtn.textContent = '⏸';
        }).catch(error => {
            console.error('Play error:', error);
        });
    } else {
        audio.pause();
        customPlayBtn.textContent = '▶';
    }
});

// Handle play/pause events
audio.addEventListener('play', function() {
    startTimer();
    customPlayBtn.textContent = '⏸';
});

audio.addEventListener('pause', function() {
    stopTimer();
    customPlayBtn.textContent = '▶';
});

// Custom volume control
customVolumeSlider.addEventListener('input', function() {
    const volume = this.value / 100;
    audio.volume = volume;
});

// Set initial volume
audio.volume = 0.8;

// Timer functions
function startTimer() {
    if (!timerInterval) {
        startTime = Date.now() - (elapsedSeconds * 1000);
        timerInterval = setInterval(updateElapsedTime, 1000);
    }
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
        elapsedSeconds = Math.floor((Date.now() - startTime) / 1000);
    }
}

function resetTimer() {
    elapsedSeconds = 0;
    startTime = null;
    updateTimeDisplay();
}

function updateElapsedTime() {
    elapsedSeconds = Math.floor((Date.now() - startTime) / 1000);
    updateTimeDisplay();
}

function updateTimeDisplay() {
    const minutes = Math.floor(elapsedSeconds / 60);
    const secs = elapsedSeconds % 60;
    timeDisplay.textContent = `${minutes}:${String(secs).padStart(2, '0')} / Live`;
}

function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// Metadata functions
const metadataUrl = '/api/metadata';
const coverUrl = '/api/cover';
let lastTrackTitle = null;
let currentSongKey = null;
let currentArtist = null;
let currentTitle = null;

async function fetchMetadata() {
    try {
        const response = await fetch(metadataUrl, {
            cache: 'no-cache',
            headers: {
                'Cache-Control': 'no-cache',
                'Pragma': 'no-cache'
            }
        });
        const data = await response.json();

        // Check if track has changed
        const currentTitle = data.title;
        if (lastTrackTitle !== null && lastTrackTitle !== currentTitle) {
            console.log('Track changed from:', lastTrackTitle, 'to:', currentTitle);
            highlightUpdate();
        }
        lastTrackTitle = currentTitle;

        updateNowPlaying(data);
        updateRecentlyPlayed(data);
        updateLastUpdateTime();
    } catch (error) {
        console.error('Error fetching metadata:', error);
        document.getElementById('lastUpdateText').textContent = 'Update failed - retrying...';
    }
}

function updateLastUpdateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    document.getElementById('lastUpdateText').textContent = `Last updated: ${timeString}`;
}

function highlightUpdate() {
    const nowPlaying = document.querySelector('.now-playing');
    nowPlaying.style.animation = 'pulse 0.5s ease-in-out';
    setTimeout(() => {
        nowPlaying.style.animation = '';
    }, 500);
}

function updateNowPlaying(data) {
    const currentTrack = document.getElementById('currentTrack');
    const albumArt = document.getElementById('albumArt');
    const yearBadge = document.getElementById('yearBadge');

    if (data.artist && data.title) {
        const artistDiv = currentTrack.querySelector('.artist');
        const titleDiv = currentTrack.querySelector('.title');
        const albumDiv = currentTrack.querySelector('.album-info');

        artistDiv.textContent = data.artist;
        titleDiv.textContent = data.title;

        // Store current song info
        currentArtist = data.artist;
        currentTitle = data.title;
        currentSongKey = generateSongKey(data.artist, data.title);

        // Extract year from date and update badge
        if (data.date) {
            const year = data.date.match(/\d{4}/);
            if (year) {
                yearBadge.textContent = year[0];
                yearBadge.style.display = 'block';
            } else {
                yearBadge.style.display = 'none';
            }
        } else {
            yearBadge.style.display = 'none';
        }

        // Update album info
        let albumInfo = '';
        if (data.album) {
            albumInfo = data.album;
            if (data.date) {
                albumInfo += ` (${data.date})`;
            }
        } else if (data.date) {
            albumInfo = data.date;
        }
        albumDiv.textContent = albumInfo;

        // Update album art with cache-busting parameter
        albumArt.src = `${coverUrl}?t=${Date.now()}`;

        // Fetch and display ratings
        fetchRatings();
    }
}

function generateSongKey(artist, title) {
    // Create a unique key for the song
    return btoa(`${artist}|${title}`).replace(/[^a-zA-Z0-9]/g, '');
}

async function fetchRatings() {
    if (!currentSongKey) return;

    try {
        const response = await fetch(`/api/ratings/${currentSongKey}`);
        const data = await response.json();

        document.getElementById('thumbsUpCount').textContent = data.up;
        document.getElementById('thumbsDownCount').textContent = data.down;

        // Update button states based on user vote
        const thumbsUpBtn = document.getElementById('thumbsUpBtn');
        const thumbsDownBtn = document.getElementById('thumbsDownBtn');

        thumbsUpBtn.classList.remove('voted');
        thumbsDownBtn.classList.remove('voted');
        thumbsUpBtn.disabled = false;
        thumbsDownBtn.disabled = false;

        if (data.userVote === 'up') {
            thumbsUpBtn.classList.add('voted');
        } else if (data.userVote === 'down') {
            thumbsDownBtn.classList.add('voted');
        }
    } catch (error) {
        console.error('Error fetching ratings:', error);
    }
}

async function rateSong(vote) {
    if (!currentSongKey || !currentArtist || !currentTitle) {
        alert('No song currently playing');
        return;
    }

    try {
        const response = await fetch('/api/ratings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                songKey: currentSongKey,
                artist: currentArtist,
                title: currentTitle,
                vote: vote
            })
        });

        if (response.ok) {
            const data = await response.json();
            document.getElementById('thumbsUpCount').textContent = data.up;
            document.getElementById('thumbsDownCount').textContent = data.down;

            // Update button styling based on new vote
            const thumbsUpBtn = document.getElementById('thumbsUpBtn');
            const thumbsDownBtn = document.getElementById('thumbsDownBtn');

            thumbsUpBtn.classList.remove('voted');
            thumbsDownBtn.classList.remove('voted');

            if (vote === 'up') {
                thumbsUpBtn.classList.add('voted');
            } else {
                thumbsDownBtn.classList.add('voted');
            }
        } else {
            const error = await response.json();
            if (error.error === 'You have already voted this way') {
                // User clicked the same button again - show brief message
                const btn = vote === 'up' ? document.getElementById('thumbsUpBtn') : document.getElementById('thumbsDownBtn');
                const originalText = btn.innerHTML;
                btn.innerHTML = vote === 'up' ? '<span>Already voted!</span>' : '<span>Already voted!</span>';
                setTimeout(() => {
                    btn.innerHTML = originalText;
                }, 1500);
            } else {
                alert(error.error || 'Failed to submit rating');
            }
        }
    } catch (error) {
        console.error('Error submitting rating:', error);
        alert('Failed to submit rating');
    }
}

function updateRecentlyPlayed(data) {
    const trackList = document.getElementById('trackList');
    const prevTracks = [];

    // Parse the prev_artist_N and prev_title_N fields
    for (let i = 1; i <= 5; i++) {
        const artist = data[`prev_artist_${i}`];
        const title = data[`prev_title_${i}`];
        const album = data[`prev_album_${i}`];
        const date = data[`prev_date_${i}`];

        if (artist && title) {
            prevTracks.push({ artist, title, album, date });
        }
    }

    if (prevTracks.length > 0) {
        trackList.innerHTML = '';

        prevTracks.forEach((track) => {
            const li = document.createElement('li');
            li.className = 'track-item';

            let albumInfo = '';
            if (track.album) {
                albumInfo = track.album;
                if (track.date) {
                    albumInfo += ` (${track.date})`;
                }
            } else if (track.date) {
                albumInfo = track.date;
            }

            li.innerHTML = `
                <span class="track-artist">${track.artist || 'Unknown Artist'}:</span>
                <span class="track-title">${track.title || 'Unknown Title'}</span>
            `;

            trackList.appendChild(li);
        });
    } else {
        trackList.innerHTML = '<li class="track-item">No recent tracks available</li>';
    }
}

// Fetch metadata on load and every 10 seconds (even when paused)
fetchMetadata();
setInterval(fetchMetadata, 10000);

// Initialize player on load
initPlayer();
