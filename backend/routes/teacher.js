const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('TEACHER'));

// Get teacher's assigned subjects/classes
router.get('/assignments', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT sa.subject_id, s.name as subject_name, c.id as class_id, c.name as class_name
            FROM teacher_assignments sa
            JOIN teachers t ON sa.teacher_id = t.id
            JOIN subjects s ON sa.subject_id = s.id
            JOIN classes c ON s.class_id = c.id
            WHERE t.user_id = ?
        `, [req.user.id]);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get students for a specific subject (by class_id of that subject)
router.get('/students', async (req, res) => {
    try {
        const { subject_id } = req.query;
        if (!subject_id) return res.status(400).json({ message: 'subject_id is required' });

        const [rows] = await db.query(`
            SELECT st.id, st.name
            FROM students st
            JOIN subjects su ON st.class_id = su.class_id
            WHERE su.id = ?
        `, [subject_id]);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Mark attendance
router.post('/attendance', async (req, res) => {
    const connection = await db.getConnection();
    try {
        const { subject_id, date, attendance_data } = req.body;
        // attendance_data: [{student_id: 1, status: 'PRESENT'}, ...]
        
        await connection.beginTransaction();

        for (let record of attendance_data) {
            await connection.query(`
                INSERT INTO attendance (student_id, subject_id, date, status) 
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE status = ?
            `, [record.student_id, subject_id, date, record.status, record.status]);
        }

        await connection.commit();
        res.json({ success: true });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
});

// Get attendance for a date
router.get('/attendance', async (req, res) => {
    try {
        const { subject_id, date } = req.query;
        if (!subject_id || !date) return res.status(400).json({ message: 'subject_id and date are required' });

        const [rows] = await db.query(`
            SELECT student_id, status FROM attendance
            WHERE subject_id = ? AND date = ?
        `, [subject_id, date]);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get attendance report for a subject
router.get('/report', async (req, res) => {
    try {
        const { subject_id } = req.query;
        if (!subject_id) return res.status(400).json({ message: 'subject_id is required' });

        const [rows] = await db.query(`
            SELECT 
                st.id as student_id,
                st.name as student_name,
                (SELECT COUNT(DISTINCT date) FROM attendance WHERE subject_id = ?) as total_classes,
                SUM(CASE WHEN a.status = 'PRESENT' THEN 1 ELSE 0 END) as present_classes
            FROM students st
            JOIN subjects su ON st.class_id = su.class_id
            LEFT JOIN attendance a ON st.id = a.student_id AND a.subject_id = su.id
            WHERE su.id = ?
            GROUP BY st.id, st.name
        `, [subject_id, subject_id]);

        const report = rows.map(row => {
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

        res.json(report);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
