const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Tabelle automatisch erstellen falls nicht vorhanden
pool.query(`
  CREATE TABLE IF NOT EXISTS leaderboard (
    id BIGSERIAL PRIMARY KEY,
    first_name TEXT NOT NULL,
    email TEXT NOT NULL,
    time_seconds INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )
`).catch(console.error);

// Score einreichen
app.post('/scores', async (req, res) => {
  const { first_name, email, time_seconds } = req.body;
  if (!first_name || !email || !time_seconds) {
    return res.status(400).json({ error: 'Fehlende Felder' });
  }
  try {
    await pool.query(
      'INSERT INTO leaderboard (first_name, email, time_seconds) VALUES ($1, $2, $3)',
      [first_name, email, parseInt(time_seconds)]
    );
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Top 10 abrufen
app.get('/leaderboard', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT first_name, time_seconds FROM leaderboard ORDER BY time_seconds ASC LIMIT 10'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server läuft auf Port ${PORT}`));
