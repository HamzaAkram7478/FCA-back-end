require('dotenv').config();
const express = require('express');
const cors = require('cors');
const os = require('os');
const { Pool } = require('pg');

const app = express();
app.use(cors({ origin: 'https://black-sky-0df43e31e.3.azurestaticapps.net' }));
app.use(express.json());

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Load balancer health check
app.get('/health', (req, res) => res.send('OK'));

// Shows which VM answered
app.get('/', (req, res) => {
  res.json({ message: 'Hello from the back-end', server: os.hostname() });
});

app.get('/notes', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM notes ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/notes', async (req, res) => {
  try {
    const result = await pool.query(
      'INSERT INTO notes (text) VALUES ($1) RETURNING *',
      [req.body.text]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function init() {
  await pool.query(
    'CREATE TABLE IF NOT EXISTS notes (id SERIAL PRIMARY KEY, text TEXT NOT NULL)'
  );
}

const port = process.env.PORT || 3000;
app.listen(port, '0.0.0.0', () => console.log(`Listening on ${port}`));
init().catch((err) => console.error('DB init failed:', err.message));
