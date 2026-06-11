import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import dotenv from 'dotenv';

dotenv.config();

const jwtSecret = process.env.JWT_SECRET || 'supersecretjwttokenforbookmyshowproduction2026';
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '24h';

export class AuthController {
  static async register(req: Request, res: Response) {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    try {
      // 1. Check if user already exists
      const userCheckResult = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [email.toLowerCase()]
      );

      if (userCheckResult.rowCount && userCheckResult.rowCount > 0) {
        return res.status(409).json({ message: 'User with this email already exists.' });
      }

      // 2. Hash password
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      // 3. Create user
      const insertResult = await pool.query(
        'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
        [name, email.toLowerCase(), passwordHash, 'USER']
      );

      const newUser = insertResult.rows[0];

      // 4. Generate JWT
      const token = jwt.sign(
        { id: newUser.id, email: newUser.email, role: newUser.role },
        jwtSecret,
        { expiresIn: jwtExpiresIn }
      );

      return res.status(201).json({
        message: 'User registered successfully.',
        token,
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
        },
      });
    } catch (err) {
      console.error('Registration error:', err);
      return res.status(500).json({ message: 'Internal server error during registration.' });
    }
  }

  static async login(req: Request, res: Response) {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    try {
      // 1. Fetch user
      const result = await pool.query(
        'SELECT id, name, email, password_hash, role FROM users WHERE email = $1',
        [email.toLowerCase()]
      );

      if (result.rowCount === 0) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      const user = result.rows[0];

      // 2. Validate password
      const isPasswordValid = await bcrypt.compare(password, user.password_hash);
      if (!isPasswordValid) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      // 3. Generate JWT
      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        jwtSecret,
        { expiresIn: jwtExpiresIn }
      );

      return res.status(200).json({
        message: 'Login successful.',
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (err) {
      console.error('Login error:', err);
      return res.status(500).json({ message: 'Internal server error during login.' });
    }
  }

  static async me(req: Request, res: Response) {
    // Verified by auth middleware, request will contain req.user
    const authReq = req as any;
    if (!authReq.user) {
      return res.status(401).json({ message: 'Unauthorized.' });
    }

    try {
      const result = await pool.query(
        'SELECT id, name, email, role FROM users WHERE id = $1',
        [authReq.user.id]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ message: 'User not found.' });
      }

      return res.status(200).json({ user: result.rows[0] });
    } catch (err) {
      console.error('Me error:', err);
      return res.status(500).json({ message: 'Internal server error.' });
    }
  }
}
