require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function resetAdmin() {
    try {
        console.log('Connecting to database to reset admin...');
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        // Delete existing admin if any
        await connection.query("DELETE FROM users WHERE username = 'admin'");

        // Insert fresh admin
        console.log('Inserting fresh admin user...');
        const hashedPwd = await bcrypt.hash('admin123', 10);
        await connection.query("INSERT INTO users (username, password, role) VALUES (?, ?, 'ADMIN')", ['admin', hashedPwd]);

        console.log('SUCCESS! Admin user has been forced to:');
        console.log('Username: admin');
        console.log('Password: admin123');
        
        await connection.end();
    } catch (error) {
        console.error('Failed to reset admin. Database error:', error.message);
    }
}

resetAdmin();
