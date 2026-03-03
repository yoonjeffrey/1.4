const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
app.use(cors());
app.use(express.json());

// MariaDB Connection Pool
const pool = mysql.createPool({
    host: 'localhost',
    user: 'yoonjeffrey',
    password: '',
    database: 'libro_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// GET all articles
app.get('/api/articles', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM articles');
        // Convert date objects back to YYYY-MM-DD strings to match frontend expectations
        const formattedRows = rows.map(row => {
            const result = { ...row };
            ['submittedDate', 'assignedDate', 'dueDate', 'completedDate'].forEach(dateField => {
                if (result[dateField]) {
                    // Get the date part only (handling timezone differences minimally)
                    result[dateField] = new Date(result[dateField]).toISOString().split('T')[0];
                }
            });
            return result;
        });
        res.json(formattedRows);
    } catch (err) {
        console.error('Error fetching articles:', err);
        res.status(500).json({ error: 'Database error fetching articles' });
    }
});

// SYNC (Push local changes to server)
// Expects: { articles: [...] }
// Approach: Upsert each article. If the client's article is newer (updatedAt), overwrite.
app.post('/api/articles/sync', async (req, res) => {
    const localArticles = req.body.articles;
    if (!Array.isArray(localArticles)) {
        return res.status(400).json({ error: 'Invalid payload, expected array of articles' });
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        let updatedCount = 0;
        let insertedCount = 0;
        let conflictCount = 0;

        for (const localArt of localArticles) {
            // Check if article exists
            const [rows] = await connection.query('SELECT updatedAt FROM articles WHERE id = ?', [localArt.id]);

            if (rows.length === 0) {
                // Insert new
                await connection.query(
                    `INSERT INTO articles (id, title, author, area, status, reviewer, submittedDate, assignedDate, dueDate, completedDate, updatedAt)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        localArt.id, localArt.title, localArt.author, localArt.area, localArt.status,
                        localArt.reviewer || null, localArt.submittedDate || null, localArt.assignedDate || null,
                        localArt.dueDate || null, localArt.completedDate || null, localArt.updatedAt
                    ]
                );
                insertedCount++;
            } else {
                // Existing record
                const serverUpdatedAt = rows[0].updatedAt;

                if (localArt.updatedAt > serverUpdatedAt) {
                    // Local is newer -> update server
                    await connection.query(
                        `UPDATE articles SET title=?, author=?, area=?, status=?, reviewer=?, submittedDate=?, assignedDate=?, dueDate=?, completedDate=?, updatedAt=?
                         WHERE id = ?`,
                        [
                            localArt.title, localArt.author, localArt.area, localArt.status,
                            localArt.reviewer || null, localArt.submittedDate || null, localArt.assignedDate || null,
                            localArt.dueDate || null, localArt.completedDate || null, localArt.updatedAt,
                            localArt.id
                        ]
                    );
                    updatedCount++;
                } else if (localArt.updatedAt < serverUpdatedAt) {
                    // Server is newer -> conflict (we'll let the client fetch the updated version later)
                    conflictCount++;
                }
                // If equal, no action needed
            }
        }

        await connection.commit();
        res.json({ message: 'Sync successful', stats: { inserted: insertedCount, updated: updatedCount, conflicts_ignored: conflictCount } });
    } catch (err) {
        await connection.rollback();
        console.error('Sync error:', err);
        res.status(500).json({ error: 'Database error during sync' });
    } finally {
        connection.release();
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
});
