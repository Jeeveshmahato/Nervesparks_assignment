const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Ensure the required directories exist
const dirs = [
  path.join(__dirname, 'uploads'),
  path.join(__dirname, 'temp')
];

dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`Created directory: ${dir}`);
  }
});

// Start the server
const server = spawn('node', ['server.js'], {
  stdio: 'inherit',
  shell: true
});

console.log('Starting server...');

// Wait a bit for the server to start before starting the client
setTimeout(() => {
  console.log('Starting client...');
  const client = spawn('npm', ['start'], {
    cwd: path.join(__dirname, 'client'),
    stdio: 'inherit',
    shell: true
  });

  client.on('error', (error) => {
    console.error(`Client error: ${error.message}`);
    process.exit(1);
  });

  client.on('close', (code) => {
    console.log(`Client process exited with code ${code}`);
    server.kill();
    process.exit(code);
  });
}, 3000);

server.on('error', (error) => {
  console.error(`Server error: ${error.message}`);
  process.exit(1);
});

server.on('close', (code) => {
  console.log(`Server process exited with code ${code}`);
  process.exit(code);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('Shutting down...');
  server.kill();
  process.exit(0);
});