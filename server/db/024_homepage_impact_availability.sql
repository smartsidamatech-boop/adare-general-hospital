INSERT INTO hospital_settings (key, value, description)
VALUES ('stat_emergency_availability', '24/7', 'Emergency availability shown in homepage impact statistics')
ON CONFLICT (key) DO NOTHING;
