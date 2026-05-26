import express from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import { pool } from './db';
import router from './routes';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());
app.use(router);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

pool
  .connect()
  .then((client) => {
    client.release();
    console.log('Database connected');
    app.listen(PORT, () => {
      console.log(`TES backend running on http://localhost:${PORT}`);
      console.log(
        'Endpoints: POST /task /entity  |  GET /list /get /count /all /options'
      );
    });
  })
  .catch((err: Error) => {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  });
