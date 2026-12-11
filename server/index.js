require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('node:fs');
const https = require('node:https');
const path = require('node:path');
const { createApp } = require('./app');

async function main() {
  const mongoUrl = process.env.MONGO_URI;
  if (!mongoUrl) throw new Error('Set MONGO_URI before starting the server.');
  await mongoose.connect(mongoUrl);
  const app = createApp();
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
  const keyPath = path.resolve(__dirname, '..', process.env.HTTPS_KEY || 'certs/localhost-key.pem');
  const certPath = path.resolve(__dirname, '..', process.env.HTTPS_CERT || 'certs/localhost.pem');
  if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    https.createServer({ key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) }, app)
      .listen(port, host, () => console.log(`Splashes running at https://splashes-swimming.localhost:${port}`));
  } else {
    app.listen(port, host, () => console.log(`Splashes running at http://localhost:${port}`));
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
