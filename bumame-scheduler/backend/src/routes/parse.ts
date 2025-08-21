import { Router } from 'express';
import { parseWhatsappText } from '../utils/parser';

export const router = Router();

router.post('/', (req, res) => {
  const { text } = req.body as { text?: string };
  if (!text || text.trim().length < 5) {
    return res.status(400).json({ error: 'text is required' });
  }
  const parsed = parseWhatsappText(text);
  res.json(parsed);
});
