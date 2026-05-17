import { parse } from 'csv-parse';
import pool from '../db';

interface RawObservationRow {
  site_name: string;
  species_common: string;
  species_scientific: string;
  conservation_status: string;
  count: string;
  recorded_by: string;
}

interface ETLResult {
  total: number;
  inserted: number;
  rejected: number;
  errors: string[];
}

export const processObservationsCSV = async (fileBuffer: Buffer): Promise<ETLResult> => {
  const result: ETLResult = { total: 0, inserted: 0, rejected: 0, errors: [] };

  // EXTRACT — parse raw CSV into rows
  const rows: RawObservationRow[] = await new Promise((resolve, reject) => {
    parse(fileBuffer, {
      columns: true,        // use first row as column names
      skip_empty_lines: true,
      trim: true            // remove whitespace from values
    }, (err, records) => {
      if (err) reject(err);
      else resolve(records as RawObservationRow[]);
    });
  });

  // Process each row
  for (const row of rows) {
    result.total++;

    // TRANSFORM — validate and clean each row
    if (!row.site_name || !row.species_common || !row.species_scientific) {
      result.rejected++;
      result.errors.push(`Row ${result.total}: missing required fields (site_name, species_common, species_scientific)`);
      continue;
    }

    const count = parseInt(row.count);
    if (isNaN(count) || count < 1) {
      result.rejected++;
      result.errors.push(`Row ${result.total}: invalid count "${row.count}" for species ${row.species_common}`);
      continue;
    }

    try {
      // LOAD — insert into PostgreSQL

      // 1. Find or create the site
      let siteResult = await pool.query(
        'SELECT id FROM sites WHERE name = $1', [row.site_name]
      );
      if (siteResult.rows.length === 0) {
        siteResult = await pool.query(
          'INSERT INTO sites (name, location, habitat_type) VALUES ($1, $2, $3) RETURNING id',
          [row.site_name, 'Unknown', 'Unknown']
        );
      }
      const siteId = siteResult.rows[0].id;

      // 2. Find or create the species
      let speciesResult = await pool.query(
        'SELECT id FROM species WHERE scientific_name = $1', [row.species_scientific]
      );
      if (speciesResult.rows.length === 0) {
        speciesResult = await pool.query(
          'INSERT INTO species (common_name, scientific_name, conservation_status) VALUES ($1, $2, $3) RETURNING id',
          [row.species_common, row.species_scientific, row.conservation_status || 'Unknown']
        );
      }
      const speciesId = speciesResult.rows[0].id;

      // 3. Insert the observation
      await pool.query(
        'INSERT INTO observations (site_id, species_id, count, recorded_by) VALUES ($1, $2, $3, $4)',
        [siteId, speciesId, count, row.recorded_by || 'Unknown']
      );

      result.inserted++;
    } catch (error) {
      result.rejected++;
      result.errors.push(`Row ${result.total}: database error — ${error}`);
    }
  }

  return result;
};