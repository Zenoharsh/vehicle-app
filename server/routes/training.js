const asyncRouter = require("../asyncRouter");
const router = asyncRouter();
const { getDB } = require("../db");

// Get all training records
router.get("/", async (req, res) => {
  const db = getDB();
  const rows = await db.all(`
    SELECT t.*, v.ba_no, v.coy, v.vehicle_type 
    FROM training t
    LEFT JOIN vehicles v ON t.vehicle_id = v.vehicle_id
    ORDER BY t.conducted_on DESC
  `);
  res.json(rows);
});

// Add new training record
router.post("/", async (req, res) => {
  const db = getDB();
  const { title, category, conducted_on, remarks, vehicle_id } = req.body;

  try {
    await db.run(
      `INSERT INTO training (title, category, conducted_on, remarks, vehicle_id)
       VALUES (?, ?, ?, ?, ?)`,
      title,
      category,
      conducted_on,
      remarks,
      vehicle_id || null
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update existing training record
router.put("/:id", async (req, res) => {
  const db = getDB();
  const id = req.params.id;
  const { title, category, conducted_on, remarks, vehicle_id } = req.body;
  try {
    await db.run(
      `UPDATE training SET title=?, category=?, conducted_on=?, remarks=?, vehicle_id=? WHERE training_id=?`,
      title, category, conducted_on, remarks, vehicle_id || null, id
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ==========================================
// DELETE TRAINING
// ==========================================
router.delete('/:id', async (req, res) => {
  const db = getDB();
  try {
    await db.run('DELETE FROM training WHERE training_id = ?', req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
