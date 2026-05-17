import { Request, Response } from 'express';
import pool from '../db';

// GET /sites
export const getAllSites = async (req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM sites ORDER BY created_at DESC');
    res.json({ success: true, count: result.rows.length, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Database error', error });
  }
};

// GET /sites/:id
export const getSiteById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM sites WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      res.status(404).json({ success: false, message: 'Site not found' });
      return;
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Database error', error });
  }
};

// POST /sites
export const createSite = async (req: Request, res: Response) => {
  try {
    const { name, location, habitat_type, area_hectares } = req.body;

    if (!name || !location || !habitat_type) {
      res.status(400).json({ success: false, message: 'name, location and habitat_type are required' });
      return;
    }

    const result = await pool.query(
      'INSERT INTO sites (name, location, habitat_type, area_hectares) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, location, habitat_type, area_hectares || 0]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Database error', error });
  }
};

// DELETE /sites/:id
export const deleteSite = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM sites WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      res.status(404).json({ success: false, message: 'Site not found' });
      return;
    }

    res.json({ success: true, message: 'Site deleted', data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Database error', error });
  }
};