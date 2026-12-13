const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'school_equipment_db',
});

// ============================================================================
// 3. DATA ACCESS LAYER (Strict CRUD & SQL Queries Only)
// ============================================================================
const DataAccessLayer = {
  async retrieveUserRecords(schoolId) {
    const [rows] = await pool.query('SELECT * FROM Users WHERE school_id = ?', [schoolId]);
    return rows[0];
  },

  async retrieveUserById(userId) {
    const [rows] = await pool.query('SELECT * FROM Users WHERE user_id = ?', [userId]);
    return rows[0];
  },

  async insertEquipmentRecords({ item_code, name, category, total_quantity }) {
    const [result] = await pool.query(
      'INSERT INTO Equipment (item_code, name, category, total_quantity, available_quantity) VALUES (?, ?, ?, ?, ?)',
      [item_code, name, category, total_quantity, total_quantity]
    );
    return result.insertId;
  },

  async retrieveEquipmentRecords() {
    const [rows] = await pool.query('SELECT * FROM Equipment ORDER BY equipment_id DESC');
    return rows;
  },

  async retrieveEquipmentById(equipmentId) {
    const [rows] = await pool.query('SELECT * FROM Equipment WHERE equipment_id = ?', [equipmentId]);
    return rows[0];
  },

  async updateEquipmentQuantities(equipmentId, newAvailableQty) {
    await pool.query('UPDATE Equipment SET available_quantity = ? WHERE equipment_id = ?', [
      newAvailableQty,
      equipmentId,
    ]);
  },

  async insertBorrowingRecords({ user_id, equipment_id, quantity_borrowed, due_date }) {
    const [result] = await pool.query(
      'INSERT INTO Borrowing_Records (user_id, equipment_id, quantity_borrowed, due_date, status) VALUES (?, ?, ?, ?, "Borrowed")',
      [user_id, equipment_id, quantity_borrowed, due_date]
    );
    return result.insertId;
  },

  async retrieveBorrowingById(borrowId) {
    const [rows] = await pool.query('SELECT * FROM Borrowing_Records WHERE borrow_id = ?', [borrowId]);
    return rows[0];
  },

  async updateBorrowingStatus(borrowId, status) {
    await pool.query('UPDATE Borrowing_Records SET status = ? WHERE borrow_id = ?', [status, borrowId]);
  },

  async insertReturnRecords({ borrow_id, item_condition, remarks }) {
    const [result] = await pool.query(
      'INSERT INTO Return_Records (borrow_id, item_condition, remarks) VALUES (?, ?, ?)',
      [borrow_id, item_condition, remarks]
    );
    return result.insertId;
  },

  async retrieveBorrowingHistory() {
    const [rows] = await pool.query(`
      SELECT b.*, u.full_name, u.school_id, u.role, e.name AS equipment_name, e.item_code, r.return_date, r.item_condition
      FROM Borrowing_Records b
      JOIN Users u ON b.user_id = u.user_id
      JOIN Equipment e ON b.equipment_id = e.equipment_id
      LEFT JOIN Return_Records r ON b.borrow_id = r.borrow_id
      ORDER BY b.borrow_date DESC
    `);
    return rows;
  },

  async retrieveOverdueRecords() {
    const [rows] = await pool.query(`
      SELECT b.*, u.full_name, u.school_id, u.role, e.name AS equipment_name, e.item_code
      FROM Borrowing_Records b
      JOIN Users u ON b.user_id = u.user_id
      JOIN Equipment e ON b.equipment_id = e.equipment_id
      WHERE b.status != 'Returned' AND b.due_date < NOW()
      ORDER BY b.due_date ASC
    `);
    return rows;
  },
};

// ============================================================================
// 2. BUSINESS LOGIC LAYER (Validation, Availability & Business Rules)
// ============================================================================
const BusinessLogicLayer = {
  async authenticateUsers(schoolId, password) {
    const user = await DataAccessLayer.retrieveUserRecords(schoolId);
    if (!user || user.password !== password) {
      throw new Error('Invalid School ID or password.');
    }
    const { password: _, ...safeUser } = user;
    return safeUser;
  },

  async addEquipment(payload) {
    if (!payload.item_code || !payload.name || payload.total_quantity <= 0) {
      throw new Error('Valid item code, name, and positive quantity are required.');
    }
    return await DataAccessLayer.insertEquipmentRecords(payload);
  },

  async processEquipmentBorrowing({ school_id, equipment_id, quantity_borrowed, due_date }) {
    // 1. Validate Borrower Information
    const borrower = await DataAccessLayer.retrieveUserRecords(school_id);
    if (!borrower) {
      throw new Error('Borrower School ID not found in system records.');
    }

    // 2. Apply System Business Rules (Max 5 items per transaction)
    const qty = Number(quantity_borrowed);
    if (qty <= 0 || qty > 5) {
      throw new Error('Business Rule: Borrow quantity must be between 1 and 5 units.');
    }
    if (new Date(due_date) <= new Date()) {
      throw new Error('Business Rule: Due date must be in the future.');
    }

    // 3. Check Equipment Availability
    const equipment = await DataAccessLayer.retrieveEquipmentById(equipment_id);
    if (!equipment) {
      throw new Error('Selected equipment does not exist.');
    }
    if (equipment.available_quantity < qty) {
      throw new Error(`Insufficient stock. Only ${equipment.available_quantity} unit(s) available.`);
    }

    // 4. Process Borrowing & Manage Inventory Quantities
    const borrowId = await DataAccessLayer.insertBorrowingRecords({
      user_id: borrower.user_id,
      equipment_id,
      quantity_borrowed: qty,
      due_date,
    });
    await DataAccessLayer.updateEquipmentQuantities(equipment_id, equipment.available_quantity - qty);
    return borrowId;
  },

  async processEquipmentReturns({ borrow_id, item_condition, remarks }) {
    const record = await DataAccessLayer.retrieveBorrowingById(borrow_id);
    if (!record) {
      throw new Error('Borrowing record not found.');
    }
    if (record.status === 'Returned') {
      throw new Error('This equipment has already been returned.');
    }

    await DataAccessLayer.insertReturnRecords({ borrow_id, item_condition, remarks });
    await DataAccessLayer.updateBorrowingStatus(borrow_id, 'Returned');

    // Restore stock only if item is not missing
    if (item_condition !== 'Missing Parts') {
      const equipment = await DataAccessLayer.retrieveEquipmentById(record.equipment_id);
      await DataAccessLayer.updateEquipmentQuantities(
        record.equipment_id,
        equipment.available_quantity + record.quantity_borrowed
      );
    }
  },

  async identifyOverdueEquipment() {
    const overdueList = await DataAccessLayer.retrieveOverdueRecords();
    for (const item of overdueList) {
      if (item.status === 'Borrowed') {
        await DataAccessLayer.updateBorrowingStatus(item.borrow_id, 'Overdue');
      }
    }
    return await DataAccessLayer.retrieveOverdueRecords();
  },
};

// ============================================================================
// PRESENTATION LAYER INTERFACE ENDPOINTS (Requests & Responses)
// ============================================================================
app.post('/api/login', async (req, res) => {
  try {
    const user = await BusinessLogicLayer.authenticateUsers(req.body.school_id, req.body.password);
    res.json({ success: true, user });
  } catch (err) {
    res.status(401).json({ success: false, message: err.message });
  }
});

app.get('/api/equipment', async (req, res) => {
  const data = await DataAccessLayer.retrieveEquipmentRecords();
  res.json(data);
});

app.post('/api/equipment', async (req, res) => {
  try {
    await BusinessLogicLayer.addEquipment(req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.post('/api/borrow', async (req, res) => {
  try {
    await BusinessLogicLayer.processEquipmentBorrowing(req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.post('/api/return', async (req, res) => {
  try {
    await BusinessLogicLayer.processEquipmentReturns(req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.get('/api/history', async (req, res) => {
  await BusinessLogicLayer.identifyOverdueEquipment();
  const data = await DataAccessLayer.retrieveBorrowingHistory();
  res.json(data);
});

app.get('/api/overdue', async (req, res) => {
  const data = await BusinessLogicLayer.identifyOverdueEquipment();
  res.json(data);
});

app.listen(5000, () => console.log('Layered Architecture API running on http://localhost:5000'));