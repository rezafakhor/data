import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { json } from 'express';
import { router as appointmentRouter } from './routes/appointments';
import { router as parseRouter } from './routes/parse';

dotenv.config();

const app = express();
app.use(cors());
app.use(json({ limit: '1mb' }));

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/appointments', appointmentRouter);
app.use('/api/parse', parseRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
