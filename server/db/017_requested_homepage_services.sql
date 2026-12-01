BEGIN;

INSERT INTO services (slug, name, department_id, description, available_days, working_hours, location, emergency, bookable)
VALUES
 ('yellow-fever-vaccination','Yellow Fever Vaccination',(SELECT id FROM departments WHERE slug='opd'),'Yellow fever vaccination and travel-health service. Request an appointment at step 03.','Mon–Fri','8:00–17:00',NULL,false,true),
 ('general-surgery','General Surgery',(SELECT id FROM departments WHERE slug='surgery'),'Assessment and specialist surgical care for a broad range of conditions. Procedures are arranged after clinical assessment.','Mon–Fri','8:00–17:00','Surgical block',false,true),
 ('pediatric-surgery','Pediatric Surgery',(SELECT id FROM departments WHERE slug='surgery'),'Specialist surgical assessment and care for infants, children and adolescents.','Mon–Fri','8:00–17:00','Surgical block',false,true),
 ('orthopedic-surgery','Orthopedic Surgery',(SELECT id FROM departments WHERE slug='surgery'),'Surgical assessment and treatment of bone, joint and musculoskeletal conditions.','Mon–Fri','8:00–17:00','Surgical block',false,true),
 ('obstetrics-gynecology-surgery','Obstetrics and Gynecology Surgery',(SELECT id FROM departments WHERE slug='surgery'),'Specialist surgical care related to obstetric and gynecologic conditions.','Mon–Fri','8:00–17:00','Surgical block',false,true),
 ('ophthalmic-surgery','Ophthalmic Surgery',(SELECT id FROM departments WHERE slug='surgery'),'Surgical assessment and treatment for eye conditions.','Mon–Fri','8:00–17:00','Surgical block',false,true),
 ('ent-surgery','ENT Surgery',(SELECT id FROM departments WHERE slug='surgery'),'Surgical assessment and treatment for ear, nose and throat conditions.','Mon–Fri','8:00–17:00','Surgical block',false,true),
 ('urology-surgery','Urology Surgery',(SELECT id FROM departments WHERE slug='surgery'),'Surgical assessment and treatment of urinary tract and male reproductive system conditions.','Mon–Fri','8:00–17:00','Surgical block',false,true),
 ('oral-maxillofacial-surgery','Oral and Maxillofacial Surgery',(SELECT id FROM departments WHERE slug='surgery'),'Surgical assessment and care for conditions involving the mouth, jaw and face.','Mon–Fri','8:00–17:00','Surgical block',false,true),
 ('breast-endocrine-surgery','Breast and Endocrine Surgery',(SELECT id FROM departments WHERE slug='surgery'),'Surgical assessment and care for breast, thyroid and other endocrine-related conditions.','Mon–Fri','8:00–17:00','Surgical block',false,true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO hospital_settings (key, value, description)
VALUES ('stat_emergency_availability', '24/7', 'Emergency availability shown in homepage impact statistics')
ON CONFLICT (key) DO NOTHING;

COMMIT;
