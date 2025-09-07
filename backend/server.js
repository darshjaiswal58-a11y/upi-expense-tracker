// backend/server.js

// --- 1. IMPORT OUR TOOLKITS ---
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

// --- 2. SETUP DATABASE CONNECTION ---
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// --- 3. THE PARSING FUNCTION ---
function parseSms(smsText) {
    const patterns = [
        { regex: /paid\s(?:Rs\.?|₹)\s?(\d+\.?\d*)\s*to\s*([A-Za-z0-9\s\.]+)\./i, map: (match) => ({ amount: parseFloat(match[1]), merchant: match[2].trim() }) },
        { regex: /debited from.*credited to\s([A-Za-z0-9@\._-]+).*by\s(?:Rs\.?|₹)\s?(\d+\.?\d*)/i, map: (match) => ({ amount: parseFloat(match[2]), merchant: match[1].trim() }) },
        { regex: /^(?:Rs\.?|₹)\s?(\d+\.?\d*)\sdebited from.*credited to\s([A-Za-z0-9@\._-]+)/i, map: (match) => ({ amount: parseFloat(match[1]), merchant: match[2].trim() }) }
    ];
    for (const pattern of patterns) {
        const match = smsText.match(pattern.regex);
        if (match) {
            const transactionData = pattern.map(match);
            return transactionData;
        }
    }
    return null;
}

// --- 4. CREATE OUR SERVER APP & MIDDLEWARE ---
const app = express();
app.use(cors());
app.use(express.json());
const PORT = 3000;

// --- 5. CREATE OUR API ENDPOINTS ---
app.post('/process-sms', async (req, res) => {
    const { smsBody } = req.body;
    const transactionData = parseSms(smsBody);
    if (!transactionData) {
        return res.status(400).json({ message: 'Could not understand the SMS format.' });
    }
    try {
        const query = `INSERT INTO transactions (amount, merchant_name, category) VALUES ($1, $2, $3) RETURNING *;`;
        const category = 'Uncategorized'; // You can add logic to categorize here later
        const values = [transactionData.amount, transactionData.merchant, category];
        const result = await pool.query(query, values);
        res.status(201).json({ message: 'Transaction saved successfully!', data: result.rows[0] });
    } catch (error) {
        console.error('Error saving to database:', error);
        res.status(500).json({ message: 'Internal server error: Could not save to database.' });
    }
});

app.get('/api/transactions', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM transactions ORDER BY transaction_date DESC');
        res.status(200).json(result.rows);
    } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({ message: 'Internal server error: Could not fetch from database.' });
    }
});

// Replace the old /api/dashboard-summary endpoint in backend/server.js with this one

app.get('/api/dashboard-summary', async (req, res) => {
    try {
        // Query 1: Get the spending breakdown by category for the pie chart.
        const categoryQuery = `
            SELECT category, SUM(amount) AS total_spent
            FROM transactions
            GROUP BY category
            ORDER BY total_spent DESC;
        `;

        // Query 2: Get the overall statistics (total, count, average).
        // We use COUNT(*) to count all rows and AVG(amount) to get the average.
        const statsQuery = `
            SELECT
                SUM(amount) AS total_spending,
                COUNT(*) AS transaction_count,
                AVG(amount) AS average_transaction
            FROM transactions;
        `;

        // We run both queries at the same time for better performance.
        const [categoryResult, statsResult] = await Promise.all([
            pool.query(categoryQuery),
            pool.query(statsQuery)
        ]);

        // Combine the results into a single object to send to the frontend.
        res.status(200).json({
            byCategory: categoryResult.rows,
            stats: statsResult.rows[0] // statsQuery returns only one row
        });

    } catch (error) {
        console.error('Error fetching dashboard summary:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});
// --- 6. START THE SERVER ---
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});