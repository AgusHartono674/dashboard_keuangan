const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Middleware untuk mengecek Token JWT
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Akses ditolak, token tidak ada' });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token tidak valid' });
    req.user = user;
    next();
  });
};

// 1. REGISTER
app.post('/api/register', async (req, res) => {
  try {
    const { nama, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (nama, email, password) VALUES ($1, $2, $3) RETURNING id, nama, email',
      [nama, email, hashedPassword]
    );
    res.status(201).json({ message: 'Registrasi berhasil', user: result.rows[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. LOGIN
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Email tidak ditemukan' });

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).json({ message: 'Password salah' });

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ message: 'Login berhasil', token, user: { id: user.id, nama: user.nama, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. CREATE TRANSAKSI
app.post('/api/transactions', verifyToken, async (req, res) => {
  try {
    const { judul, nominal, tipe } = req.body;
    const result = await pool.query(
      'INSERT INTO transactions (user_id, judul, nominal, tipe) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.user.id, judul, nominal, tipe]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. READ SEMUA TRANSAKSI MILIK USER
app.get('/api/transactions', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM transactions WHERE user_id = $1 ORDER BY tanggal DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. UPDATE TRANSAKSI
app.put('/api/transactions/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { judul, nominal, tipe } = req.body;
    const result = await pool.query(
      'UPDATE transactions SET judul = $1, nominal = $2, tipe = $3 WHERE id = $4 AND user_id = $5 RETURNING *',
      [judul, nominal, tipe, id, req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Data tidak ditemukan' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. DELETE TRANSAKSI
app.delete('/api/transactions/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Data tidak ditemukan' });
    res.json({ message: 'Transaksi berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
