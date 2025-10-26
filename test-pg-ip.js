import pkg from 'pg';
const { Client } = pkg;

const client = new Client({
  host: '127.0.0.1',  // Try explicit IP instead of localhost
  port: 5432,
  user: 'postgres',
  database: 'repolens'
});

console.log('Attempting to connect to 127.0.0.1:5432...');

client.connect()
  .then(() => {
    console.log('✅ Connected successfully!');
    return client.query('SELECT version()');
  })
  .then((result) => {
    console.log('PostgreSQL version:', result.rows[0].version);
    return client.end();
  })
  .then(() => {
    console.log('Connection closed');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Connection error:', err.message);
    process.exit(1);
  });
