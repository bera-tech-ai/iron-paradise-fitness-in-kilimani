const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const SIGNUPS_FILE = path.join(DATA_DIR, 'signups.json');

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure data directory and signups file exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(SIGNUPS_FILE)) {
  fs.writeFileSync(SIGNUPS_FILE, JSON.stringify([]), 'utf8');
}

// Helper to read signups
function readSignups() {
  const raw = fs.readFileSync(SIGNUPS_FILE, 'utf8');
  return JSON.parse(raw);
}

// Helper to write signups
function writeSignups(data) {
  fs.writeFileSync(SIGNUPS_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// GET /api/signups - return array as JSON
app.get('/api/signups', (req, res) => {
  try {
    const signups = readSignups();
    res.json(signups);
  } catch (err) {
    console.error('Error reading signups:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/signups - add new signup
app.post('/api/signups', (req, res) => {
  try {
    const { name, phone, email, plan, startDate } = req.body;

    // Validate all fields present
    if (!name || !phone || !email || !plan || !startDate) {
      return res.status(400).json({ error: 'All fields (name, phone, email, plan, startDate) are required.' });
    }

    const signups = readSignups();
    const maxId = signups.reduce((max, s) => Math.max(max, s.id), 0);
    const newSignup = {
      id: maxId + 1,
      name,
      phone,
      email,
      plan,
      startDate,
      createdAt: new Date().toISOString()
    };

    signups.push(newSignup);
    writeSignups(signups);
    res.status(201).json(newSignup);
  } catch (err) {
    console.error('Error adding signup:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /signups - HTML page listing all signups
app.get('/signups', (req, res) => {
  try {
    const signups = readSignups();
    let rows = '';
    for (const s of signups) {
      rows += `<tr>
        <td>${s.id}</td>
        <td>${escapeHtml(s.name)}</td>
        <td>${escapeHtml(s.phone)}</td>
        <td>${escapeHtml(s.email)}</td>
        <td>${escapeHtml(s.plan)}</td>
        <td>${escapeHtml(s.startDate)}</td>
        <td>${escapeHtml(s.createdAt)}</td>
      </tr>`;
    }

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Signed Up Members - Iron Paradise Fitness</title>
  <style>
    body {
      background-color: #000;
      color: #fff;
      font-family: Arial, Helvetica, sans-serif;
      margin: 0;
      padding: 20px;
    }
    h1 {
      color: #ff6600;
      text-align: center;
      border-bottom: 3px solid #ff6600;
      padding-bottom: 10px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
    }
    th, td {
      border: 2px solid #ff6600;
      padding: 10px;
      text-align: left;
    }
    th {
      background-color: #333;
      color: #ff6600;
      font-weight: bold;
    }
    tr:nth-child(even) {
      background-color: #111;
    }
    tr:hover {
      background-color: #222;
    }
    .no-signups {
      text-align: center;
      color: #ff6600;
      font-size: 1.2em;
      margin-top: 40px;
    }
  </style>
</head>
<body>
  <h1>Iron Paradise Fitness - Signups</h1>
  ${signups.length === 0 ? '<p class="no-signups">No signups yet.</p>' : `
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>Name</th>
        <th>Phone</th>
        <th>Email</th>
        <th>Plan</th>
        <th>Start Date</th>
        <th>Created At</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>`}
</body>
</html>`;

    res.send(html);
  } catch (err) {
    console.error('Error generating signups page:', err);
    res.status(500).send('Internal server error');
  }
});

// Helper to escape HTML special characters
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return String(text).replace(/[&<>"']/g, (ch) => map[ch]);
}

app.listen(PORT, () => {
  console.log(`Iron Paradise Fitness server running on port ${PORT}`);
});