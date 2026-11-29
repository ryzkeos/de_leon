import { db, initializeDatabase } from './connection.js';

console.log('Running migrations...');
initializeDatabase();
console.log('Migrations completed successfully');