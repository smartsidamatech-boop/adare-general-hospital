// Staff-only doctor image management.
import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { one } from '../db.js';
import { ok, fail, wrap, validate } from '../http.js';
import { requireAuth, requireRole, audit } from '../auth.js';
import { config } from '../config.js';

export const doctorsAdminRouter = Router();
doctorsAdminRouter.use(requireAuth, requireRole('content_manager'));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxUploadBytes } });
const signatures = [
  { ext: 'jpg', bytes: [0xff, 0xd8, 0xff] },
  { ext: 'png', bytes: [0x89, 0x50, 0x4e, 0x47] },
  { ext: 'webp', bytes: [0x52, 0x49, 0x46, 0x46] },
];
const doctorCreateSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  title: z.string().max(120).optional().default(''),
  department_id: z.number().int().positive().nullable().optional(),
  specialty: z.string().max(150).optional().default(''),
  qualifications: z.string().max(255).optional().default(''),
  languages: z.string().max(150).optional().default('Amharic, English'),
  working_days: z.string().max(120).optional().default('Mon–Fri'),
  working_hours: z.string().max(120).optional().default('8:00–17:00'),
  accepts_appointments: z.boolean().optional().default(true),
  biography: z.string().max(5000).optional().default(''),
});
function imageType(buffer) {
  return signatures.find(s => s.bytes.every((value, index) => buffer[index] === value) && (s.ext !== 'webp' || buffer.slice(8, 12).toString() === 'WEBP'))?.ext;
}

doctorsAdminRouter.post('/', requireRole(), validate(doctorCreateSchema), wrap(async (req, res) => {
  const doctor = req.body;
  const departmentId = doctor.department_id ?? null;
  if (departmentId !== null && !await one('SELECT id FROM departments WHERE id=$1 AND is_active', [departmentId])) {
    throw fail(422, 'VALIDATION', 'Choose an active hospital department.');
  }

  const baseSlug = doctor.full_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 130)
    || `doctor-${crypto.randomBytes(4).toString('hex')}`;
  let slug = baseSlug;
  let suffix = 2;
  let row;
  while (!row) {
    row = await one(
      `INSERT INTO doctors (
         slug, full_name, title, department_id, specialty, qualifications,
         languages, working_days, working_hours, accepts_appointments, biography
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       ON CONFLICT (slug) DO NOTHING
       RETURNING id, slug, full_name`,
      [
        slug, doctor.full_name, doctor.title.trim() || null, departmentId, doctor.specialty.trim() || null,
        doctor.qualifications.trim() || null, doctor.languages.trim() || 'Amharic, English',
        doctor.working_days.trim() || 'Mon–Fri', doctor.working_hours.trim() || '8:00–17:00',
        doctor.accepts_appointments, doctor.biography.trim() || null,
      ]);
    if (!row) {
      const suffixText = `-${suffix++}`;
      slug = `${baseSlug.slice(0, 140 - suffixText.length)}${suffixText}`;
    }
  }
  await audit(req, 'DOCTOR_CREATED', 'doctors', row.id, row.slug);
  ok(res, { doctor: row }, 'Doctor added', 201);
}));

doctorsAdminRouter.patch('/:id(\\d+)', requireRole(), validate(doctorCreateSchema), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const doctor = req.body;
  const departmentId = doctor.department_id ?? null;
  if (departmentId !== null && !await one('SELECT id FROM departments WHERE id=$1 AND is_active', [departmentId])) {
    throw fail(422, 'VALIDATION', 'Choose an active hospital department.');
  }
  const row = await one(
    `UPDATE doctors SET
       full_name=$1, title=$2, department_id=$3, specialty=$4, qualifications=$5,
       languages=$6, working_days=$7, working_hours=$8, accepts_appointments=$9,
       biography=$10, updated_at=now()
     WHERE id=$11 AND is_active
     RETURNING id, full_name`,
    [
      doctor.full_name, doctor.title.trim() || null, departmentId, doctor.specialty.trim() || null,
      doctor.qualifications.trim() || null, doctor.languages.trim() || 'Amharic, English',
      doctor.working_days.trim() || 'Mon–Fri', doctor.working_hours.trim() || '8:00–17:00',
      doctor.accepts_appointments, doctor.biography.trim() || null, id,
    ]);
  if (!row) throw fail(404, 'NOT_FOUND', 'Active doctor not found.');
  await audit(req, 'DOCTOR_UPDATED', 'doctors', id);
  ok(res, { doctor: row }, 'Doctor updated');
}));

doctorsAdminRouter.delete('/:id(\\d+)', requireRole(), wrap(async (req, res) => {
  const id = Number(req.params.id);
  const row = await one(
    `UPDATE doctors SET is_active=false, updated_at=now()
     WHERE id=$1 AND is_active RETURNING id, full_name`,
    [id]);
  if (!row) throw fail(404, 'NOT_FOUND', 'Active doctor not found.');
  await audit(req, 'DOCTOR_DELETED', 'doctors', id, 'Removed from public directory');
  ok(res, { doctor: row }, 'Doctor removed from public directory');
}));

doctorsAdminRouter.post('/:id(\\d+)/photo', upload.single('photo'), wrap(async (req, res) => {
  const id = Number(req.params.id);
  if (!req.file) throw fail(422, 'VALIDATION', 'Attach a doctor photo using the photo field.');
  const ext = imageType(req.file.buffer);
  if (!ext) throw fail(415, 'UPLOAD_TYPE', 'Doctor photos must be JPEG, PNG, or WebP images.');
  const doctor = await one('SELECT id, full_name FROM doctors WHERE id=$1', [id]);
  if (!doctor) throw fail(404, 'NOT_FOUND', 'Doctor not found.');
  const dir = path.join(config.uploadDir, 'doctors');
  fs.mkdirSync(dir, { recursive: true });
  const name = `doctor-${id}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(dir, name), req.file.buffer, { mode: 0o644 });
  const photoPath = `/uploads/doctors/${name}`;
  await one('UPDATE doctors SET photo_path=$1, updated_at=now() WHERE id=$2 RETURNING id, photo_path', [photoPath, id]);
  await audit(req, 'DOCTOR_PHOTO_UPLOADED', 'doctors', id, name);
  ok(res, { photo_path: photoPath }, 'Doctor photo uploaded');
}));
