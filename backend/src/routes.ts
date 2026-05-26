import express from 'express';
import { handleTask, handleEntity } from './tasks';
import { handleQuery } from './sql';

const router = express.Router();

// ---------------------------------------------------------------------------
// POST /task  — trigger any write operation
// { entity, action, payload }
// ---------------------------------------------------------------------------
router.post('/task', async (req, res) => {
  try {
    const result = await handleTask(req.body);
    res.json({ success: true, data: result });
  } catch (err: unknown) {
    res.status(400).json({ success: false, error: (err as Error).message });
  }
});

// ---------------------------------------------------------------------------
// POST /entity  — create or update a domain object
// { entity, ...fields }
// ---------------------------------------------------------------------------
router.post('/entity', async (req, res) => {
  try {
    const result = await handleEntity(req.body);
    res.json({ success: true, data: result });
  } catch (err: unknown) {
    res.status(400).json({ success: false, error: (err as Error).message });
  }
});

// ---------------------------------------------------------------------------
// GET /list  — paginated list
// ?entity=Property&filter={}&offset=0&limit=10
// ---------------------------------------------------------------------------
router.get('/list', async (req, res) => {
  try {
    const result = await handleQuery(
      'list',
      req.query as Record<string, string>
    );
    res.json({ success: true, data: result });
  } catch (err: unknown) {
    res.status(400).json({ success: false, error: (err as Error).message });
  }
});

// ---------------------------------------------------------------------------
// GET /get  — fetch single by id
// ?entity=Property&id=uuid
// ---------------------------------------------------------------------------
router.get('/get', async (req, res) => {
  try {
    const result = await handleQuery(
      'get',
      req.query as Record<string, string>
    );
    res.json({ success: true, data: result });
  } catch (err: unknown) {
    res.status(400).json({ success: false, error: (err as Error).message });
  }
});

// ---------------------------------------------------------------------------
// GET /count  — count matching records
// ?entity=Property&filter={}
// ---------------------------------------------------------------------------
router.get('/count', async (req, res) => {
  try {
    const result = await handleQuery(
      'count',
      req.query as Record<string, string>
    );
    res.json({ success: true, data: result });
  } catch (err: unknown) {
    res.status(400).json({ success: false, error: (err as Error).message });
  }
});

// ---------------------------------------------------------------------------
// GET /all  — fetch all records (no pagination)
// ?entity=Property
// ---------------------------------------------------------------------------
router.get('/all', async (req, res) => {
  try {
    const result = await handleQuery(
      'all',
      req.query as Record<string, string>
    );
    res.json({ success: true, data: result });
  } catch (err: unknown) {
    res.status(400).json({ success: false, error: (err as Error).message });
  }
});

// ---------------------------------------------------------------------------
// GET /options  — schema and metadata
// ?entity=Property
// ---------------------------------------------------------------------------
router.get('/options', async (req, res) => {
  try {
    const result = await handleQuery(
      'options',
      req.query as Record<string, string>
    );
    res.json({ success: true, data: result });
  } catch (err: unknown) {
    res.status(400).json({ success: false, error: (err as Error).message });
  }
});

export default router;
