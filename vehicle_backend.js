// server.js - Backend API for Vehicle Management System
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// PostgreSQL connection (Neon DB)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Initialize database tables
async function initDB() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS owners (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        address TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS vehicles (
        id SERIAL PRIMARY KEY,
        make VARCHAR(100) NOT NULL,
        model VARCHAR(100) NOT NULL,
        year INTEGER,
        plate VARCHAR(50) NOT NULL,
        vin VARCHAR(100),
        owner_id INTEGER REFERENCES owners(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS repairs (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        description TEXT,
        mechanic VARCHAR(255),
        cost DECIMAL(10, 2),
        status VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS parts (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        part_number VARCHAR(100),
        quantity INTEGER,
        price DECIMAL(10, 2),
        supplier VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Database tables initialized');
  } catch (err) {
    console.error('Error initializing database:', err);
  } finally {
    client.release();
  }
}

initDB();

// ============ OWNERS ENDPOINTS ============
app.get('/api/owners', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM owners ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/owners', async (req, res) => {
  const { name, email, phone, address } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO owners (name, email, phone, address) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, email, phone, address]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/owners/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email, phone, address } = req.body;
  try {
    const result = await pool.query(
      'UPDATE owners SET name=$1, email=$2, phone=$3, address=$4 WHERE id=$5 RETURNING *',
      [name, email, phone, address, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/owners/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM owners WHERE id=$1', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ VEHICLES ENDPOINTS ============
app.get('/api/vehicles', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT v.*, o.name as owner_name 
      FROM vehicles v 
      LEFT JOIN owners o ON v.owner_id = o.id 
      ORDER BY v.id DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/vehicles', async (req, res) => {
  const { make, model, year, plate, vin, owner_id } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO vehicles (make, model, year, plate, vin, owner_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [make, model, year, plate, vin, owner_id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/vehicles/:id', async (req, res) => {
  const { id } = req.params;
  const { make, model, year, plate, vin, owner_id } = req.body;
  try {
    const result = await pool.query(
      'UPDATE vehicles SET make=$1, model=$2, year=$3, plate=$4, vin=$5, owner_id=$6 WHERE id=$7 RETURNING *',
      [make, model, year, plate, vin, owner_id, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/vehicles/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM vehicles WHERE id=$1', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ REPAIRS ENDPOINTS ============
app.get('/api/repairs', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, v.make, v.model, v.plate 
      FROM repairs r 
      LEFT JOIN vehicles v ON r.vehicle_id = v.id 
      ORDER BY r.date DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/repairs', async (req, res) => {
  const { vehicle_id, date, description, mechanic, cost, status } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO repairs (vehicle_id, date, description, mechanic, cost, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [vehicle_id, date, description, mechanic, cost, status]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/repairs/:id', async (req, res) => {
  const { id } = req.params;
  const { vehicle_id, date, description, mechanic, cost, status } = req.body;
  try {
    const result = await pool.query(
      'UPDATE repairs SET vehicle_id=$1, date=$2, description=$3, mechanic=$4, cost=$5, status=$6 WHERE id=$7 RETURNING *',
      [vehicle_id, date, description, mechanic, cost, status, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/repairs/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM repairs WHERE id=$1', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ PARTS ENDPOINTS ============
app.get('/api/parts', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM parts ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/parts', async (req, res) => {
  const { name, part_number, quantity, price, supplier } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO parts (name, part_number, quantity, price, supplier) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [name, part_number, quantity, price, supplier]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/parts/:id', async (req, res) => {
  const { id } = req.params;
  const { name, part_number, quantity, price, supplier } = req.body;
  try {
    const result = await pool.query(
      'UPDATE parts SET name=$1, part_number=$2, quantity=$3, price=$4, supplier=$5 WHERE id=$6 RETURNING *',
      [name, part_number, quantity, price, supplier, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/parts/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM parts WHERE id=$1', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============ STATS ENDPOINT ============
app.get('/api/stats', async (req, res) => {
  try {
    const totalCost = await pool.query('SELECT SUM(cost) as total FROM repairs');
    const vehicleCount = await pool.query('SELECT COUNT(*) FROM vehicles');
    const repairCount = await pool.query('SELECT COUNT(*) FROM repairs');
    
    res.json({
      totalRepairCost: totalCost.rows[0].total || 0,
      totalVehicles: vehicleCount.rows[0].count,
      totalRepairs: repairCount.rows[0].count
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'Vehicle Management API is running' });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});