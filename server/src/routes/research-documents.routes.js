import { Router } from 'express';
import { z } from 'zod';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import { q, one } from '../db.js';
import { config } from '../config.js';
import { ok, fail, wrap, validate } from '../http.js';
import { requireAuth, requireRole, audit } from '../auth.js';

export const researchDocumentsPublicRouter = Router();
export const researchDocumentsAdminRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadBytes, files: 1 },
});

const uploadSchema = z.object({
  title: z.string().trim().min(3).max(240),
  description: z.string().trim().max(5000).optional().or(z.literal('')),
  category: z.enum(['research', 'guideline', 'report', 'policy', 'other']),
});
const reviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  review_note: z.string().trim().max(1000).optional().or(z.literal('')),
});

const parseDocument = (req, res, next) => upload.single('document')(req, res, (error) => {
  if (!error) return next();
  if (error instanceof multer.MulterError) {
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    return next(fail(tooLarge ? 413 : 422, tooLarge ? 'UPLOAD_TOO_LARGE' : 'UPLOAD_INVALID',
      tooLarge ? 'The PDF exceeds the configured upload size limit.' : error.message));
  }
  next(error);
});

const documentFields = `d.id, d.title, d.description, d.category, d.original_name, d.file_size,
  d.status, d.review_note, d.created_at, d.reviewed_at,
  uploader.full_name AS uploader_name, reviewer.full_name AS reviewer_name`;

function safeOriginalName(name) {
  return path.posix.basename(String(name).replace(/\\/g, '/')).replace(/[\r\n]/g, '').slice(0, 255);
}

function sendPdf(res, row) {
  if (!fs.existsSync(row.storage_path)) throw fail(404, 'FILE_NOT_FOUND', 'The document file is unavailable.');
  res.set('X-Content-Type-Options', 'nosniff');
  res.type('application/pdf');
  res.download(row.storage_path, row.original_name);
}

researchDocumentsPublicRouter.get('/', wrap(async (_req, res) => {
  const rows = (await q(`SELECT id, title, description, category, original_name, file_size, reviewed_at
    FROM research_documents WHERE status='APPROVED' ORDER BY reviewed_at DESC, id DESC LIMIT 100`)).rows;
  ok(res, {
    documents: rows.map(row => ({ ...row, download_url: `/api/research-documents/${row.id}/download` })),
  }, 'Published research and documents');
}));

researchDocumentsPublicRouter.get('/:id(\\d+)/download', wrap(async (req, res) => {
  const row = await one(`SELECT storage_path, original_name FROM research_documents
    WHERE id=$1 AND status='APPROVED'`, [Number(req.params.id)]);
  if (!row) throw fail(404, 'NOT_FOUND', 'Published document not found.');
  sendPdf(res, row);
}));

researchDocumentsAdminRouter.get('/', requireAuth, requireRole('content_manager'), wrap(async (_req, res) => {
  const rows = (await q(`SELECT ${documentFields}
    FROM research_documents d
    LEFT JOIN users uploader ON uploader.id=d.uploaded_by
    LEFT JOIN users reviewer ON reviewer.id=d.reviewed_by
    ORDER BY d.created_at DESC`)).rows;
  ok(res, { documents: rows }, 'Research document submissions');
}));

researchDocumentsAdminRouter.post('/', requireAuth, requireRole('content_manager'), parseDocument,
  validate(uploadSchema), wrap(async (req, res) => {
    if (!req.file) throw fail(422, 'VALIDATION', 'Attach a PDF using the document field.');
    const originalName = safeOriginalName(req.file.originalname);
    if (path.extname(originalName).toLowerCase() !== '.pdf'
      || req.file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw fail(415, 'UPLOAD_TYPE', 'Only valid PDF documents are accepted.');
    }

    const dir = path.join(config.privateDir, 'research');
    fs.mkdirSync(dir, { recursive: true });
    const storagePath = path.join(dir, `${randomBytes(16).toString('hex')}.pdf`);
    fs.writeFileSync(storagePath, req.file.buffer, { mode: 0o640, flag: 'wx' });
    let row;
    try {
      row = await one(`INSERT INTO research_documents
        (title, description, category, original_name, storage_path, file_size, uploaded_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
        RETURNING id, title, description, category, original_name, file_size, status, created_at`,
      [req.body.title, req.body.description || null, req.body.category, originalName,
        storagePath, req.file.size, req.user.id]);
    } catch (error) {
      try { fs.rmSync(storagePath, { force: true }); }
      catch (cleanupError) { console.error('[research-documents] upload cleanup failed:', cleanupError.message); }
      throw error;
    }
    await audit(req, 'RESEARCH_DOCUMENT_UPLOADED', 'research_documents', row.id, originalName);
    ok(res, { document: row }, 'Document uploaded for approval', 201);
  }));

researchDocumentsAdminRouter.get('/:id(\\d+)/download', requireAuth, requireRole('content_manager'), wrap(async (req, res) => {
  const row = await one('SELECT storage_path, original_name FROM research_documents WHERE id=$1', [Number(req.params.id)]);
  if (!row) throw fail(404, 'NOT_FOUND', 'Document not found.');
  sendPdf(res, row);
}));

researchDocumentsAdminRouter.patch('/:id(\\d+)/review', requireAuth, requireRole('hospital_admin', 'super_admin'),
  validate(reviewSchema), wrap(async (req, res) => {
    const { status, review_note } = req.body;
    if (status === 'REJECTED' && !review_note) {
      throw fail(422, 'VALIDATION', 'Provide a reason when rejecting a document.');
    }
    const row = await one(`UPDATE research_documents SET status=$1, review_note=$2,
      reviewed_by=$3, reviewed_at=now(), updated_at=now()
      WHERE id=$4 AND status='PENDING'
      RETURNING id, title, status, review_note, reviewed_at`,
    [status, review_note || null, req.user.id, Number(req.params.id)]);
    if (!row) {
      const existing = await one('SELECT id FROM research_documents WHERE id=$1', [Number(req.params.id)]);
      if (!existing) throw fail(404, 'NOT_FOUND', 'Document submission not found.');
      throw fail(409, 'ALREADY_REVIEWED', 'Only pending document submissions can be reviewed.');
    }
    await audit(req, `RESEARCH_DOCUMENT_${status}`, 'research_documents', row.id, row.title);
    ok(res, { document: row }, status === 'APPROVED' ? 'Document published' : 'Document rejected');
  }));
