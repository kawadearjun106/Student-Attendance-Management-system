require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

async function initDb() {
    console.log('Connecting to MySQL to initialize database...');
    try {
        // Connect without database selected first
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            multipleStatements: true
        });

        const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
        
        console.log('Executing schema.sql...');
        await connection.query(schema);
        console.log('Database and tables created successfully.');

        // Switch to the newly created database
        await connection.changeUser({ database: process.env.DB_NAME });

        // Check if admin exists
        const [rows] = await connection.query("SELECT * FROM users WHERE username = 'admin'");
        if (rows.length === 0) {
            console.log('Creating default admin user...');
            const hashedPwd = await bcrypt.hash('admin123', 10);
            await connection.query("INSERT INTO users (username, password, role) VALUES (?, ?, ?)", ['admin', hashedPwd, 'ADMIN']);
            console.log('Admin user created (username: admin, password: admin123)');
        } else {
            console.log('Admin user already exists.');
        }

        await connection.end();
        console.log('Database initialization completed.');
    } catch (error) {
        console.error('Error initializing database:', error);
        process.exit(1);
    }
}

initDb();
