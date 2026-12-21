import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const playCountPath = process.env.PLAYCOUNT_PATH || path.join(__dirname, 'data', 'playcount.json');
let playCountWrite = Promise.resolve();

function readPlayCount() {
  try { return JSON.parse(fs.readFileSync(playCountPath, 'utf8')).count || 0; }
  catch { return 0; }
}

function incrementPlayCount() {
  const next = readPlayCount() + 1;
  fs.mkdirSync(path.dirname(playCountPath), { recursive: true });
  const tempPath = `${playCountPath}.${process.pid}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify({ count: next }, null, 2));
  fs.renameSync(tempPath, playCountPath);
  return next;
}

app.use(cors());
app.use(express.static('public'));
app.use(express.json());

// Older playlists used different capitalization and Unicode spelling.
const legacyAudio = new Map([
  [
    "/music/MARINE CORPSE (2026)/Marine Corpse - MARINE CORPSE - 07 Poison In My Head.mp3",
    "music/MARINE CORPSE (2026)/Marine Corpse - MARINE CORPSE - 07 Poison in My Head.mp3"
  ],
  [
    "/music/MARINE CORPSE (2026)/Marine Corpse - MARINE CORPSE - 09 Misf\u00f8rtvnate S\u00f6n.mp3",
    "music/MARINE CORPSE (2026)/Marine Corpse - MARINE CORPSE - 09 Misf\u00f8rtvnate So\u0308n.mp3"
  ]
]);
app.get('/music/:album/:track', (req, res, next) => {
  const file = legacyAudio.get(`/music/${req.params.album}/${req.params.track}`);
  if (!file) return next();
  res.sendFile(file, { root: __dirname });
});

// Serve music files
app.use('/music', express.static('music'));

// Serve lyrics files
app.use('/lyrics', express.static('lyrics'));

// Get albums and playlist data
app.get('/api/playlists', (req, res) => {
  try {
    const playlistsPath = path.join(__dirname, 'data', 'playlists.json');
    if (fs.existsSync(playlistsPath)) {
      const playlists = JSON.parse(fs.readFileSync(playlistsPath, 'utf8'));
      res.json(playlists);
    } else {
      res.json([]);
    }
  } catch (error) {
    console.error('Error reading playlists:', error);
    res.status(500).json({ error: 'Failed to load playlists' });
  }
});

// Get total plays
app.get('/api/play-count', (req, res) => {
  res.json({ count: readPlayCount() });
});

app.post('/api/play-count', async (req, res) => {
  playCountWrite = playCountWrite.then(() => incrementPlayCount());
  try {
    const count = await playCountWrite;
    res.json({ count });
  } catch (error) {
    console.error('Error updating play count:', error);
    res.status(500).json({ error: 'Failed to update play count' });
  }
});

app.listen(PORT, () => {
  console.log(`🎵 Winamp Player running at http://localhost:${PORT}`);
});
