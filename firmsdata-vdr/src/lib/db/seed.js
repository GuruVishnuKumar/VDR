// Run: node src/lib/db/seed.js
// Seeds a demo company owner + super admin account

const { getDb } = require("./index.js");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const db = getDb();

// Check if already seeded
const existing = db.prepare("SELECT id FROM companies WHERE email = 'demo@firmsdata.com'").get();
if (existing) {
  console.log("⚠️  Demo data already exists. Skipping seed.");
  console.log("   To re-seed: delete data/vdr.db and run again.");
  process.exit(0);
}

const companyId = uuidv4();
const ownerId   = uuidv4();
const adminId   = uuidv4();
const roomId    = uuidv4();
const folderId  = uuidv4();

// Run everything in a transaction for safety
const seedAll = db.transaction(() => {
  // Company
  db.prepare(`
    INSERT INTO companies (id, name, email, is_active)
    VALUES (?, 'FirmsData Demo', 'demo@firmsdata.com', 1)
  `).run(companyId);

  // Subscription
  db.prepare(`
    INSERT INTO subscriptions (id, company_id, storage_gb, max_users, status, starts_at, expires_at)
    VALUES (?, ?, 10, 50, 'active', datetime('now'), datetime('now', '+1 year'))
  `).run(uuidv4(), companyId);

  // Company Owner
  const ownerHash = bcrypt.hashSync("Owner@1234", 10);
  db.prepare(`
    INSERT INTO users (id, company_id, full_name, email, password_hash, role)
    VALUES (?, ?, 'Company Owner', 'owner@firmsdata.com', ?, 'company_owner')
  `).run(ownerId, companyId, ownerHash);

  // Super Admin
  const adminHash = bcrypt.hashSync("Admin@1234", 10);
  db.prepare(`
    INSERT INTO users (id, company_id, full_name, email, password_hash, role)
    VALUES (?, ?, 'Super Admin', 'admin@firmsdata.com', ?, 'super_admin')
  `).run(adminId, companyId, adminHash);

  // Demo Data Room
  db.prepare(`
    INSERT INTO data_rooms (id, company_id, name, description, created_by)
    VALUES (?, ?, 'IPO Filing 2025', 'Main data room for IPO due diligence', ?)
  `).run(roomId, companyId, adminId);

  // Demo Folder
  db.prepare(`
    INSERT INTO folders (id, data_room_id, name, index_number, created_by)
    VALUES (?, ?, 'Finance', 1, ?)
  `).run(folderId, roomId, adminId);

  // Watermark config
  db.prepare(`
    INSERT INTO watermark_configs (id, company_id)
    VALUES (?, ?)
  `).run(uuidv4(), companyId);
});

seedAll();

console.log("✅ Seed complete!");
console.log("");
console.log("   Demo accounts:");
console.log("   owner@firmsdata.com  /  Owner@1234  (Company Owner)");
console.log("   admin@firmsdata.com  /  Admin@1234  (Super Admin)");
console.log("");
console.log("   Run: npm run dev");
console.log("   Open: http://localhost:3000");
