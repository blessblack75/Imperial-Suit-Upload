const sqlite3 = require('sqlite3').verbose();

// Open a database connection (creates 'test.db' if it doesn't exist)
const db = new sqlite3.Database('./test.db', (err) => {
  if (err) {
    return console.error("Connection error: ", err.message);
  }
  console.log("Connected to the SQLite database.");
});

// --- YOUR TEST SNIPPET ---
db.get("SELECT 1", (err, row) => {
  if (err) {
    console.error("Query error: ", err.message);
  } else {
    console.log("DB working", row);
  }
});
// -------------------------

// Close the connection when done
db.close();
