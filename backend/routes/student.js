const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('STUDENT'));

router.get('/attendance', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.date, a.status, s.name as subject_name
            FROM attendance a
            JOIN subjects s ON a.subject_id = s.id
            JOIN students st ON a.student_id = st.id
            WHERE st.user_id = ?
            ORDER BY a.date DESC
        `, [req.user.id]);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get subjects summary for student
router.get('/subjects-summary', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                su.id as subject_id,
                su.name as subject_name,
                (SELECT COUNT(DISTINCT date) FROM attendance WHERE subject_id = su.id) as total_classes,
                SUM(CASE WHEN a.status = 'PRESENT' THEN 1 ELSE 0 END) as present_classes
            FROM subjects su
            JOIN students st ON su.class_id = st.class_id
            LEFT JOIN attendance a ON su.id = a.subject_id AND st.id = a.student_id
            WHERE st.user_id = ?
            GROUP BY su.id, su.name
        `, [req.user.id]);

        const summary = rows.map(row => {
            const total = parseInt(row.total_classes) || 0;
            const present = parseInt(row.present_classes) || 0;
            const percentage = total === 0 ? 0 : Math.round((present / total) * 100);
            return {
                ...row,
                total_classes: total,
                present_classes: present,
                percentage
            };
        });

        res.json(summary);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
