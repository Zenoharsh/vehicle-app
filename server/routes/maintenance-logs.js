const asyncRouter = require("../asyncRouter");
const router = asyncRouter();
const { getDB } = require("../db");

// Get all maintenance logs
router.get("/", async (req, res) => {
  const db = getDB();
  const rows = await db.all(`
    SELECT m.*, v.ba_no, v.coy, v.vehicle_type 
    FROM maintenance_logs m
    LEFT JOIN vehicles v ON m.vehicle_id = v.vehicle_id
    ORDER BY m.date DESC
  `);
  res.json(rows);
});

// Add new maintenance log
router.post("/", async (req, res) => {
  const db = getDB();
  const { vehicle_id, date, remarks } = req.body;

  try {
    await db.run(
      `INSERT INTO maintenance_logs (vehicle_id, date, remarks)
       VALUES (?, ?, ?)`,
      vehicle_id,
      date,
      remarks
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update existing maintenance log
router.put("/:id", async (req, res) => {
  const db = getDB();
  const id = req.params.id;
  const { vehicle_id, date, remarks } = req.body;
  try {
    await db.run(
      `UPDATE maintenance_logs SET vehicle_id=?, date=?, remarks=? WHERE id=?`,
      vehicle_id, date, remarks, id
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete maintenance log
router.delete('/:id', async (req, res) => {
  const db = getDB();
  try {
    await db.run('DELETE FROM maintenance_logs WHERE id = ?', req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
