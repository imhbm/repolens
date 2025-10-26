import pkg from 'pg';
const { Pool } = pkg;

console.log('DATABASE_URL from env:', process.env.DATABASE_URL);

// Use connection string with 127.0.0.1 explicitly
const connectionString = 'postgresql://postgres:postgres@127.0.0.1:5432/repolens';

console.log('Creating pool with connection string');

const pool = new Pool({
  connectionString,
});

async function testConnection() {
  try {
    console.log('Testing connection to localhost:5432...');
    const result = await pool.query('SELECT version()');
    console.log('✅ Database connection successful!');
    console.log('PostgreSQL version:', result.rows[0].version);
    await pool.end();
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }
}

testConnection();
