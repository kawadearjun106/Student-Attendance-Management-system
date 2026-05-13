const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('ADMIN'));

// Utilities for generating random passwords
const generatePin = () => Math.floor(1000 + Math.random() * 9000).toString();

// --- CLASSES ---
router.get('/classes', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM classes');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/classes', async (req, res) => {
    try {
        const { name } = req.body;
        const [result] = await db.query('INSERT INTO classes (name) VALUES (?)', [name]);
        res.json({ id: result.insertId, name });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- SUBJECTS ---
router.get('/subjects', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT s.*, c.name as class_name 
            FROM subjects s 
            JOIN classes c ON s.class_id = c.id
        `);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/subjects', async (req, res) => {
    try {
        const { name, class_id } = req.body;
        const [result] = await db.query('INSERT INTO subjects (name, class_id) VALUES (?, ?)', [name, class_id]);
        res.json({ id: result.insertId, name, class_id });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- TEACHERS ---
router.get('/teachers', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT t.id, t.name, u.username 
            FROM teachers t 
            JOIN users u ON t.user_id = u.id
        `);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/teachers', async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const { name, username } = req.body;
        const pin = generatePin();
        const hashedPwd = await bcrypt.hash(pin, 10);
        
        const [userResult] = await connection.query(
            "INSERT INTO users (username, password, role) VALUES (?, ?, 'TEACHER')", 
            [username, hashedPwd]
        );
        
        const [teacherResult] = await connection.query(
            "INSERT INTO teachers (user_id, name) VALUES (?, ?)", 
            [userResult.insertId, name]
        );
        
        await connection.commit();
        res.json({ id: teacherResult.insertId, name, username, plainPassword: pin });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
});

// --- STUDENTS ---
router.get('/students', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT s.id, s.name, s.class_id, c.name as class_name, u.username
            FROM students s
            JOIN classes c ON s.class_id = c.id
            JOIN users u ON s.user_id = u.id
        `);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/students', async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const { name, username, class_id } = req.body;
        const pin = generatePin();
        const hashedPwd = await bcrypt.hash(pin, 10);
        
        const [userResult] = await connection.query(
            "INSERT INTO users (username, password, role) VALUES (?, ?, 'STUDENT')", 
            [username, hashedPwd]
        );
        
        const [studentResult] = await connection.query(
            "INSERT INTO students (user_id, name, class_id) VALUES (?, ?, ?)", 
            [userResult.insertId, name, class_id]
        );
        
        await connection.commit();
        res.json({ id: studentResult.insertId, name, username, class_id, plainPassword: pin });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        connection.release();
    }
});

// --- TEACHER ASSIGNMENTS ---
router.post('/teacher-assignments', async (req, res) => {
    try {
        const { teacher_id, subject_id } = req.body;
        await db.query('INSERT INTO teacher_assignments (teacher_id, subject_id) VALUES (?, ?)', [teacher_id, subject_id]);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
