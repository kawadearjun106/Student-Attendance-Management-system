const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        console.log(`[LOGIN ATTEMPT] username: "${username}", password: "${password}"`);

        const [users] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        const user = users[0];
        console.log(`[LOGIN DB RESULT] found user:`, user ? 'YES' : 'NO');

        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials (User not found)' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        console.log(`[LOGIN BCRYPT MATCH] match:`, isMatch ? 'YES' : 'NO');
        
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials (Password mismatch)' });
        }

        const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        });
    } catch (error) {
        console.error('[LOGIN ERROR]', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
