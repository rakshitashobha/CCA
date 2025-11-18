const path = require('path');
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const DATA_FILE = './data.json';

// Serve frontend folder
app.use(express.static(path.join(__dirname, 'frontend')));
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'tracker.html'));
});

// Helper to read/write data
function readData() {
  if (!fs.existsSync(DATA_FILE)) return { users: [] };
  return JSON.parse(fs.readFileSync(DATA_FILE));
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Register user
app.post('/api/register', (req, res) => {
  const { username } = req.body;
  const data = readData();
  if (data.users.find(u => u.username === username)) {
    return res.status(400).json({ error: 'User already exists' });
  }
  data.users.push({ username, budget: 0, expenses: [] });
  writeData(data);
  res.json({ message: 'User created' });
});

// Login user
app.post('/api/login', (req, res) => {
  const { username } = req.body;
  const data = readData();
  const user = data.users.find(u => u.username === username);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ username: user.username, budget: user.budget, expenses: user.expenses });
});

// Set budget
app.post('/api/budget', (req, res) => {
  const { username, budget } = req.body;
  const data = readData();
  const user = data.users.find(u => u.username === username);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.budget = budget;
  writeData(data);
  res.json({ message: 'Budget updated' });
});

// Add expense
app.post('/api/expense', (req, res) => {
  const { username, title, amount, category, date } = req.body;
  const data = readData();
  const user = data.users.find(u => u.username === username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const spent = user.expenses.reduce((s, e) => s + e.amount, 0);
  if (spent + amount > user.budget) {
    return res.status(400).json({ error: 'Budget exceeded', remaining: user.budget - spent });
  }

  user.expenses.push({ title, amount, category, date });
  writeData(data);
  res.json({ message: 'Expense added' });
});

// Delete expense
app.delete('/api/expense', (req, res) => {
  const { username, index } = req.body;
  const data = readData();
  const user = data.users.find(u => u.username === username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.expenses.splice(index, 1);
  writeData(data);
  res.json({ message: 'Expense deleted' });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
