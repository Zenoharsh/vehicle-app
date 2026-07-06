const path = require("path");
const sqlite3 = require("sqlite3");
const { open } = require("sqlite");
const { app } = require("electron");

let db;

async function initDB() {
  // 🔴 CHANGED TO 'final' TO GUARANTEE A FRESH START
  const dbPath = path.join(app.getPath("userData"), "unit_command_final_v2.db");
  db = await open({ filename: dbPath, driver: sqlite3.Database });

  // 🔒 ALL SCHEMA LIVES HERE
  await db.exec(`
    CREATE TABLE IF NOT EXISTS vehicles (
      vehicle_id INTEGER PRIMARY KEY AUTOINCREMENT,
      ba_no TEXT UNIQUE NOT NULL,
      vehicle_type TEXT CHECK(vehicle_type IN ('A','B','C','SPECIAL')) NOT NULL,
      class TEXT,
      coy TEXT NOT NULL,
      status TEXT CHECK(status IN ('ON_ROAD','OFF_ROAD')) DEFAULT 'ON_ROAD',
      general_remarks TEXT,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS vehicle_checks (
      check_id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER UNIQUE NOT NULL,
      field_firing INTEGER DEFAULT 0,
      pre_floatation INTEGER DEFAULT 0,
      floatation INTEGER DEFAULT 0,
      preventive INTEGER DEFAULT 0,
      predictive INTEGER DEFAULT 0,
      remarks TEXT,
      last_updated TEXT,
      custom_data TEXT DEFAULT '{}',
      FOREIGN KEY(vehicle_id) REFERENCES vehicles(vehicle_id)
    );

    CREATE TABLE IF NOT EXISTS drivers (
      driver_id INTEGER PRIMARY KEY AUTOINCREMENT,
      army_no TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      coy TEXT NOT NULL,
      vehicle_type TEXT CHECK(vehicle_type IN ('A','B','C','SPECIAL')),
      license_issued TEXT,
      remarks TEXT
    );

    CREATE TABLE IF NOT EXISTS modifications (
      mod_id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      modification TEXT,
      authority TEXT,
      date TEXT,
      remarks TEXT,
      FOREIGN KEY(vehicle_id) REFERENCES vehicles(vehicle_id)
    );

    CREATE TABLE IF NOT EXISTS training (
      training_id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER,
      title TEXT,
      category TEXT,
      conducted_on TEXT,
      remarks TEXT,
      FOREIGN KEY(vehicle_id) REFERENCES vehicles(vehicle_id)
    );

    CREATE TABLE IF NOT EXISTS repair_logs (
      repair_id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      description TEXT NOT NULL,
      status TEXT CHECK(status IN ('PENDING', 'RESOLVED')) DEFAULT 'PENDING',
      reported_date TEXT,
      resolved_date TEXT,
      FOREIGN KEY(vehicle_id) REFERENCES vehicles(vehicle_id)
    );

    CREATE TABLE IF NOT EXISTS ceme_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      remarks TEXT,
      FOREIGN KEY(vehicle_id) REFERENCES vehicles(vehicle_id)
    );

    CREATE TABLE IF NOT EXISTS maintenance_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      remarks TEXT,
      FOREIGN KEY(vehicle_id) REFERENCES vehicles(vehicle_id)
    );

    CREATE TABLE IF NOT EXISTS daily_inspections (
      inspection_id INTEGER PRIMARY KEY AUTOINCREMENT,
      vehicle_id INTEGER NOT NULL,
      inspection_date TEXT NOT NULL,
      tires_checked INTEGER DEFAULT 0,
      oil_checked INTEGER DEFAULT 0,
      coolant_checked INTEGER DEFAULT 0,
      monthly_check INTEGER DEFAULT 0,
      remarks TEXT,
      custom_data TEXT DEFAULT '{}',
      FOREIGN KEY(vehicle_id) REFERENCES vehicles(vehicle_id)
    );
    /* This table is required for SOP/Instructions Modals */
    CREATE TABLE IF NOT EXISTS command_texts (
      key TEXT PRIMARY KEY,
      content TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS launchers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      coy TEXT,
      status TEXT DEFAULT 'ACTIVE',
      remarks TEXT
    );

    CREATE TABLE IF NOT EXISTS ngen_vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      release_date TEXT,
      equipment TEXT NOT NULL,
      quantity INTEGER DEFAULT 1,
      oem_details TEXT,
      remarks TEXT
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doc_type TEXT CHECK(doc_type IN ('Demands', 'Depositions', 'Collections', 'Conditioning', 'Repair')),
      date TEXT,
      equipment_name TEXT,
      remarks TEXT,
      file_path TEXT NOT NULL,
      file_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dynamic_columns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_name TEXT NOT NULL,
      column_label TEXT NOT NULL
    );
  `);

  // Safe migration to add class to existing databases
  try {
    await db.exec(`ALTER TABLE vehicles ADD COLUMN class TEXT;`);
  } catch (e) {
    // Column likely already exists, ignore
  }

  // Safe migrations for new client requirements
  try {
    await db.exec(`ALTER TABLE training ADD COLUMN vehicle_id INTEGER REFERENCES vehicles(vehicle_id);`);
  } catch(e) {}
  
  try {
    await db.exec(`ALTER TABLE ngen_vehicles ADD COLUMN quantity INTEGER DEFAULT 1;`);
  } catch(e) {}

  // Pre-seed some default dynamic columns for the maintenance module
  try {
    await db.exec(`ALTER TABLE vehicle_checks ADD COLUMN custom_data TEXT DEFAULT '{}'`);
  } catch (e) {}
  try {
    await db.exec(`ALTER TABLE daily_inspections ADD COLUMN custom_data TEXT DEFAULT '{}'`);
  } catch (e) {}

  // Initialize default Command Texts so modals aren't empty
  await db.run(
    `INSERT OR IGNORE INTO command_texts (key, content) VALUES ('SOP', '')`
  );
  await db.run(
    `INSERT OR IGNORE INTO command_texts (key, content) VALUES ('GENERAL_INSTRUCTIONS', '')`
  );

  return db;
}

function getDB() {
  if (!db) throw new Error("DB not initialized");
  return db;
}

module.exports = { initDB, getDB };
