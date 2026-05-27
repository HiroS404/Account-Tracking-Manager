-- Quick setup script for  ATM database
-- Run this before generating snapshots

-- Insert 15 accounts
INSERT INTO accounts (account_id, account_name, industry, country, status) VALUES
(1,  'TechCorp Global',        'Technology',            'United States',  'active'),
(2,  'FinServe Solutions',     'Financial Services',    'United Kingdom', 'active'),
(3,  'HealthTech Inc',         'Healthcare',            'Canada',         'active'),
(4,  'RetailMax Digital',      'Retail',                'United States',  'active'),
(5,  'EduPlatform Co',         'Education',             'Australia',      'active'),
(6,  'LogisticsPro',           'Logistics',             'Germany',        'active'),
(7,  'MediaStream Ltd',        'Media & Entertainment', 'United States',  'active'),
(8,  'AutoTech Systems',       'Automotive',            'Japan',          'active'),
(9,  'EnergyGrid Networks',    'Energy',                'United States',  'active'),
(10, 'CloudFirst Enterprises', 'Technology',            'Singapore',      'active'),
(11, 'SecureBank Digital',     'Financial Services',    'Switzerland',    'active'),
(12, 'StartupHub Ventures',    'Technology',            'United States',  'active'),
(13, 'BioMed Research',        'Healthcare',            'United States',  'active'),
(14, 'Legacy Systems Corp',    'Technology',            'United States',  'inactive'),
(15, 'Dormant Holdings',       'Various',               'United States',  'inactive')
ON CONFLICT (account_id) DO NOTHING;

-- Link active accounts to manager owners (by email, not user_id, to avoid sequence fragility)
UPDATE accounts SET user_id = (SELECT user_id FROM users WHERE email = 'alyanna@company.com')  WHERE account_id IN (1, 8);
UPDATE accounts SET user_id = (SELECT user_id FROM users WHERE email = 'kate@company.com')     WHERE account_id IN (2, 9);
UPDATE accounts SET user_id = (SELECT user_id FROM users WHERE email = 'syd@company.com')      WHERE account_id IN (3, 10);
UPDATE accounts SET user_id = (SELECT user_id FROM users WHERE email = 'andre@company.com')    WHERE account_id IN (4, 11);
UPDATE accounts SET user_id = (SELECT user_id FROM users WHERE email = 'joebert@company.com')  WHERE account_id IN (5, 12);
UPDATE accounts SET user_id = (SELECT user_id FROM users WHERE email = 'aaron@company.com')    WHERE account_id IN (6, 13);
UPDATE accounts SET user_id = (SELECT user_id FROM users WHERE email = 'christian@company.com') WHERE account_id = 7;
-- accounts 14, 15 (inactive) left with user_id = NULL — no assigned manager

-- Reset sequence
SELECT setval('accounts_account_id_seq', 15, true);

-- Insert primary contacts for each account
INSERT INTO account_contacts (account_id, name, role, email, is_primary) VALUES
( 1, 'Sandra Lee',       'VP of Engineering',     'sandra.lee@techcorp.com',       true),
( 2, 'James Whitfield',  'CTO',                   'j.whitfield@finserve.co.uk',    true),
( 3, 'Dr. Mara Collins', 'Director of IT',        'mara.collins@healthtech.ca',    true),
( 4, 'Kevin Durran',     'Head of Digital',       'k.durran@retailmax.com',        true),
( 5, 'Priya Nair',       'Engineering Manager',   'priya.nair@eduplatform.com.au', true),
( 6, 'Hans Gruber',      'IT Director',           'h.gruber@logisticspro.de',      true),
( 7, 'Tanya Rhodes',     'VP of Technology',      'tanya.rhodes@mediastream.com',  true),
( 8, 'Hiroshi Tanaka',   'Chief Digital Officer', 'h.tanaka@autotech.co.jp',       true),
( 9, 'Carol Simmons',    'Director of Systems',   'c.simmons@energygrid.com',      true),
(10, 'Wei Liang',        'CTO',                   'wei.liang@cloudfirst.sg',       true),
(11, 'Urs Meier',        'Head of InfoSec',       'u.meier@securebank.ch',         true),
(12, 'Jess Park',        'Co-Founder & CTO',      'jess@startuphub.io',            true),
(13, 'Dr. Alan Foster',  'Research IT Lead',      'a.foster@biomed.org',           true),
(14, 'Robert Tran',      'IT Manager',            'r.tran@legacysystems.com',      true),
(15, 'Patricia Stone',   'Business Development',  'p.stone@dormantholdings.com',   true)
ON CONFLICT DO NOTHING;

SELECT setval('account_contacts_contact_id_seq', 15, true);

-- Insert 12 roles (with salary_range as annual midpoint USD)
INSERT INTO roles (role_id, role_name, seniority, salary_range_min, salary_range_max) VALUES
(1,  'Software Engineer',        'mid',        105000.00, 130000.00),
(2,  'Software Engineer',        'senior',     140000.00, 170000.00),
(3,  'DevOps Engineer',          'mid',        120000.00, 150000.00),
(4,  'Data Engineer',            'senior',     130000.00, 160000.00),
(5,  'Frontend Developer',       'mid',        100000.00, 130000.00),
(6,  'Backend Developer',        'mid',        107500.00, 137500.00),
(7,  'Full Stack Developer',     'senior',     115000.00, 155000.00),
(8,  'QA Engineer',              'mid',         90000.00, 120000.00),
(9,  'Security Engineer',        'senior',     145000.00, 175000.00),
(10, 'Cloud Architect',          'principal',  170000.00, 200000.00),
(11, 'Product Manager',          'senior',     132500.00, 162500.00),
(12, 'Scrum Master',             'mid',         97500.00, 127500.00)
ON CONFLICT (role_id) DO UPDATE SET
    salary_range_min = EXCLUDED.salary_range_min,
    salary_range_max = EXCLUDED.salary_range_max;

-- Reset sequence
SELECT setval('roles_role_id_seq', 12, true);

-- Insert sample projects for each active account
INSERT INTO projects (project_id, account_id, project_name, start_date, status) VALUES
(1,  1,  'Cloud Migration Initiative',  '2024-06-01', 'ongoing'),
(2,  1,  'Mobile App Development',      '2024-09-15', 'ongoing'),
(3,  2,  'Digital Banking Platform',    '2024-05-01', 'ongoing'),
(4,  3,  'Patient Portal System',       '2024-07-01', 'ongoing'),
(5,  4,  'E-commerce Modernization',    '2024-08-01', 'ongoing'),
(6,  5,  'Learning Management System',  '2024-10-01', 'ongoing'),
(7,  6,  'Supply Chain Optimization',   '2024-06-15', 'ongoing'),
(8,  7,  'Streaming Platform Upgrade',  '2024-11-01', 'ongoing'),
(9,  8,  'Connected Vehicle Platform',  '2024-07-01', 'ongoing'),
(10, 9,  'Smart Grid Implementation',   '2024-09-01', 'ongoing'),
(11, 10, 'Infrastructure as Code',      '2024-08-15', 'ongoing'),
(12, 11, 'Security Modernization',      '2024-10-01', 'ongoing'),
(13, 12, 'MVP Development',             '2024-11-15', 'ongoing'),
(14, 13, 'Clinical Data System',        '2024-12-01', 'ongoing')
ON CONFLICT (project_id) DO NOTHING;

-- Reset sequence
SELECT setval('projects_project_id_seq', 14, true);

-- Insert sample requisitions (mix of open, filled, cancelled)
-- requisition_id is explicit so contractors INSERT can reliably reference them by FK
INSERT INTO requisitions (requisition_id, account_id, project_id, role_id, amount, open_date, fill_date, status, qualified) VALUES
-- Account 1
( 1, 1,  1,  1, 5, '2025-06-01', '2025-07-13', 'filled', 8),   -- SWE mid:      42 days
( 2, 1,  1,  3, 3, '2025-06-01', '2025-07-16', 'filled', 6),   -- DevOps mid:   45 days
( 3, 1,  2,  5, 4, '2025-09-15', '2025-10-23', 'filled', 10),  -- Frontend mid: 38 days
-- Account 2
( 4, 2,  3,  2, 4, '2025-05-01', '2025-06-20', 'filled', 7),   -- SWE senior:   50 days
( 5, 2,  3,  6, 3, '2025-05-01', '2025-06-11', 'filled', 9),   -- Backend mid:  41 days
( 6, 2,  3,  9, 3, '2025-07-01', '2025-09-04', 'filled', 5),   -- Security sr:  65 days
-- Account 3
( 7, 3,  4,  7, 4, '2025-07-01', '2025-08-20', 'filled', 6),   -- Full Stack sr: 50 days
( 8, 3,  4,  8, 4, '2025-07-15', '2025-08-22', 'filled', 11),  -- QA mid:        38 days
-- Account 4
( 9, 4,  5,  1, 3, '2025-08-01', '2025-09-12', 'filled', 9),   -- SWE mid:      42 days
(10, 4,  5,  5, 4, '2025-08-10', '2025-09-15', 'filled', 12),  -- Frontend mid: 36 days
-- Account 5
(11, 5,  6,  6, 3, '2025-10-01', '2025-11-12', 'filled', 8),   -- Backend mid:  42 days
(12, 5,  6,  8, 3, '2025-10-05', '2025-11-12', 'filled', 10),  -- QA mid:       38 days
-- Account 6
(13, 6,  7,  4, 3, '2025-06-15', '2025-08-14', 'filled', 6),   -- Data Eng sr:  60 days
(14, 6,  7,  3, 2, '2025-06-20', '2025-08-04', 'filled', 7),   -- DevOps mid:   45 days
-- Account 7
(15, 7,  8,  2, 3, '2025-11-01', '2025-12-21', 'filled', 5),   -- SWE senior:   50 days
(16, 7,  8,  5, 2, '2025-11-05', '2025-12-12', 'filled', 8),   -- Frontend mid: 37 days
-- Account 8
(17, 8,  9,  1, 2, '2025-07-01', '2025-08-10', 'filled', 7),   -- SWE mid:      40 days
(18, 8,  9, 10, 2, '2025-08-01', '2025-10-15', 'filled', 4),   -- Cloud Arch:   75 days
-- Account 9
(19, 9,  10, 3, 2, '2025-09-01', '2025-10-16', 'filled', 6),   -- DevOps mid:   45 days
(20, 9,  10, 9, 2, '2025-09-10', '2025-11-14', 'filled', 5),   -- Security sr:  65 days
-- Account 10
(21, 10, 11, 3, 4, '2025-08-15', '2025-09-29', 'filled', 8),   -- DevOps mid:   45 days
(22, 10, 11, 6, 2, '2025-08-20', '2025-09-29', 'filled', 9),   -- Backend mid:  40 days
-- Account 11
(23, 11, 12, 9, 3, '2025-10-01', '2025-12-05', 'filled', 4),   -- Security sr:  65 days
(24, 11, 12, 2, 2, '2025-10-05', '2025-11-24', 'filled', 7),   -- SWE senior:   50 days
-- Account 12
(25, 12, 13, 1, 2, '2025-11-15', '2025-12-27', 'filled', 10),  -- SWE mid:      42 days
(26, 12, 13,11, 1, '2025-11-20', '2026-01-09', 'filled', 6),   -- PM senior:    50 days
-- Account 13
(27, 13, 14, 4, 2, '2025-12-01', '2026-02-01', 'filled', 5),   -- Data Eng sr:  62 days
-- Open requisitions (fill_date = NULL, qualified = candidates screened so far)
(28,  1,  1,  2, 2, '2026-01-10', NULL, 'ongoing',      3),
(29,  2,  3,  8, 2, '2026-01-15', NULL, 'ongoing',      5),
(30,  4,  5,  4, 1, '2026-02-01', NULL, 'ongoing',      2),
(31,  7,  8,  7, 2, '2026-01-20', NULL, 'ongoing',      4),
(32, 10, 11,  9, 1, '2026-02-10', NULL, 'ongoing',      1),
-- Not filled requisitions (never filled)
(33,  3,  4,  3, 2, '2025-12-15', NULL, 'not_filled', 2),
(34,  5,  6,  2, 1, '2026-01-05', NULL, 'not_filled', 0)
ON CONFLICT (requisition_id) DO NOTHING;

-- Reset sequence
SELECT setval('requisitions_requisition_id_seq', 34, true);

-- Insert talents — one per contractor placement (amount on each requisition = headcount filled) and some additional idle talents in the pool (not linked to any requisition)
-- 87 total talents, some placed (linked to a requisition) and some idle in the pool (not linked to any requisition)
INSERT INTO talents (talent_id, role_id, project_id, name, email) VALUES
-- req 1: project 1 (Cloud Migration) — role 1 SWE mid — 5 placements
( 1,  1,  1, 'James Mitchell',        'james.mitchell@talent.com'),
( 2,  1,  1, 'Aaron Cho',             'aaron.cho@talent.com'),
( 3,  1,  1, 'Priya Sharma',          'priya.sharma@talent.com'),
( 4,  1,  1, 'Luke Henderson',        'luke.henderson@talent.com'),
( 5,  1,  1, 'Yuna Park',             'yuna.park@talent.com'),
-- req 2: project 1 (Cloud Migration) — role 3 DevOps mid — 3 placements
( 6,  3,  1, 'Sofia Ramirez',         'sofia.ramirez@talent.com'),
( 7,  3,  1, 'Marcus Reed',           'marcus.reed@talent.com'),
( 8,  3,  1, 'Anya Ivanova',          'anya.ivanova@talent.com'),
-- req 3: project 2 (Mobile App) — role 5 Frontend mid — 4 placements
( 9,  5,  2, 'Ethan Park',            'ethan.park@talent.com'),
(10,  5,  2, 'Mia Torres',            'mia.torres@talent.com'),
(11,  5,  2, 'Liam Sullivan',         'liam.sullivan@talent.com'),
(12,  5,  2, 'Hana Kim',              'hana.kim@talent.com'),
-- req 4: project 3 (Digital Banking) — role 2 SWE senior — 4 placements
(13,  2,  3, 'Diego Santos',          'diego.santos@talent.com'),
(14,  2,  3, 'Elena Volkov',          'elena.volkov@talent.com'),
(15,  2,  3, 'Raj Nair',              'raj.nair@talent.com'),
(16,  2,  3, 'Nour Hassan',           'nour.hassan@talent.com'),
-- req 5: project 3 (Digital Banking) — role 6 Backend mid — 3 placements
(17,  6,  3, 'Carlos Mendez',         'carlos.mendez@talent.com'),
(18,  6,  3, 'Ingrid Larsson',        'ingrid.larsson@talent.com'),
(19,  6,  3, 'Finn Murphy',           'finn.murphy@talent.com'),
-- req 6: project 3 (Digital Banking) — role 9 Security sr — 3 placements
(20,  9,  3, 'Aisha Johnson',         'aisha.johnson@talent.com'),
(21,  9,  3, 'Kofi Mensah',           'kofi.mensah@talent.com'),
(22,  9,  3, 'Zara Qureshi',          'zara.qureshi@talent.com'),
-- req 7: project 4 (Patient Portal) — role 7 Full Stack sr — 4 placements
(23,  7,  4, 'Wei Chen',              'wei.chen@talent.com'),
(24,  7,  4, 'Mateus Oliveira',       'mateus.oliveira@talent.com'),
(25,  7,  4, 'Layla Moradi',          'layla.moradi@talent.com'),
(26,  7,  4, 'Tom Eriksson',          'tom.eriksson@talent.com'),
-- req 8: project 4 (Patient Portal) — role 8 QA mid — 4 placements
(27,  8,  4, 'Lena Kowalski',         'lena.kowalski@talent.com'),
(28,  8,  4, 'Noah Williams',         'noah.williams@talent.com'),
(29,  8,  4, 'Fatima Al-Rashid',      'fatima.alrashid@talent.com'),
(30,  8,  4, 'Soren Jensen',          'soren.jensen@talent.com'),
-- req 9: project 5 (E-commerce) — role 1 SWE mid — 3 placements
(31,  1,  5, 'Marcus Thompson',       'marcus.thompson@talent.com'),
(32,  1,  5, 'Ivan Petrov',           'ivan.petrov@talent.com'),
(33,  1,  5, 'Amara Osei',            'amara.osei@talent.com'),
-- req 10: project 5 (E-commerce) — role 5 Frontend mid — 4 placements
(34,  5,  5, 'Yuki Tanaka',           'yuki.tanaka@talent.com'),
(35,  5,  5, 'Emma Nielsen',          'emma.nielsen@talent.com'),
(36,  5,  5, 'Omar Khalil',           'omar.khalil@talent.com'),
(37,  5,  5, 'Chloe Dubois',          'chloe.dubois@talent.com'),
-- req 11: project 6 (LMS) — role 6 Backend mid — 3 placements
(38,  6,  6, 'Nadia Volkov',          'nadia.volkov@talent.com'),
(39,  6,  6, 'Tyler Brooks',          'tyler.brooks@talent.com'),
(40,  6,  6, 'Sam O''Brien',          'sam.obrien@talent.com'),
-- req 12: project 6 (LMS) — role 8 QA mid — 3 placements
(41,  8,  6, 'Akira Yamamoto',        'akira.yamamoto@talent.com'),
(42,  8,  6, 'Bianca Ferreira',       'bianca.ferreira@talent.com'),
(43,  8,  6, 'Hamid Ansari',          'hamid.ansari@talent.com'),
-- req 13: project 7 (Supply Chain) — role 4 Data sr — 3 placements
(44,  4,  7, 'Samuel Torres',         'samuel.torres@talent.com'),
(45,  4,  7, 'Mei Lin',               'mei.lin@talent.com'),
(46,  4,  7, 'Kwame Asante',          'kwame.asante@talent.com'),
-- req 14: project 7 (Supply Chain) — role 3 DevOps mid — 2 placements
(47,  3,  7, 'Raj Patel',             'raj.patel@talent.com'),
(48,  3,  7, 'Kirsten Berg',          'kirsten.berg@talent.com'),
-- req 15: project 8 (Streaming) — role 2 SWE senior — 3 placements
(49,  2,  8, 'Hana Suzuki',           'hana.suzuki@talent.com'),
(50,  2,  8, 'Andre Dupont',          'andre.dupont@talent.com'),
(51,  2,  8, 'Yara Al-Amin',          'yara.alamin@talent.com'),
-- req 16: project 8 (Streaming) — role 5 Frontend mid — 2 placements
(52,  5,  8, 'Lucas Fernandez',       'lucas.fernandez@talent.com'),
(53,  5,  8, 'Sana Malik',            'sana.malik@talent.com'),
-- req 17: project 9 (Connected Vehicle) — role 1 SWE mid — 2 placements
(54,  1,  9, 'Khalid Hassan',         'khalid.hassan@talent.com'),
(55,  1,  9, 'Yemi Adeyemi',          'yemi.adeyemi@talent.com'),
-- req 18: project 9 (Connected Vehicle) — role 10 Cloud Arch — 2 placements
(56, 10,  9, 'Viktor Sokolov',        'viktor.sokolov@talent.com'),
(57, 10,  9, 'Priya Krishnan',        'priya.krishnan@talent.com'),
-- req 19: project 10 (Smart Grid) — role 3 DevOps mid — 2 placements
(58,  3, 10, 'Olga Petersen',         'olga.petersen@talent.com'),
(59,  3, 10, 'Reza Ahmadi',           'reza.ahmadi@talent.com'),
-- req 20: project 10 (Smart Grid) — role 9 Security sr — 2 placements
(60,  9, 10, 'Amara Diallo',          'amara.diallo@talent.com'),
(61,  9, 10, 'Blake Morrison',        'blake.morrison@talent.com'),
-- req 21: project 11 (IaC) — role 3 DevOps mid — 4 placements
(62,  3, 11, 'Chen Jing',             'chen.jing@talent.com'),
(63,  3, 11, 'Astrid Lindgren',       'astrid.lindgren@talent.com'),
(64,  3, 11, 'Marcos Silva',          'marcos.silva@talent.com'),
(65,  3, 11, 'Aiko Tanaka',           'aiko.tanaka@talent.com'),
-- req 22: project 11 (IaC) — role 6 Backend mid — 2 placements
(66,  6, 11, 'Dimitri Papadopoulos',  'dimitri.papadopoulos@talent.com'),
(67,  6, 11, 'Isabelle Martin',       'isabelle.martin@talent.com'),
-- req 23: project 12 (Security Modernization) — role 9 Security sr — 3 placements
(68,  9, 12, 'Kofi Asante',           'kofi.asante@talent.com'),
(69,  9, 12, 'Natasha Romanova',      'natasha.romanova@talent.com'),
(70,  9, 12, 'Tariq Al-Farsi',        'tariq.alfarsi@talent.com'),
-- req 24: project 12 (Security Modernization) — role 2 SWE senior — 2 placements
(71,  2, 12, 'Hiroshi Yamada',        'hiroshi.yamada@talent.com'),
(72,  2, 12, 'Alicia Vega',           'alicia.vega@talent.com'),
-- req 25: project 13 (MVP) — role 1 SWE mid — 2 placements
(73,  1, 13, 'Ryan O''Brien',         'ryan.obrien@talent.com'),
(74,  1, 13, 'Fatou Dieng',           'fatou.dieng@talent.com'),
-- req 26: project 13 (MVP) — role 11 PM senior — 1 placement
(75, 11, 13, 'Leila Moradi',          'leila.moradi@talent.com'),
-- req 27: project 14 (Clinical Data) — role 4 Data sr — 2 placements
(76,  4, 14, 'Adaeze Okonkwo',        'adaeze.okonkwo@talent.com'),
(77,  4, 14, 'Pierre Dubois',         'pierre.dubois@talent.com'),
-- Idle talents — in the pool, not currently placed on any project
-- role 1: Software Engineer (mid)
(78,  1, NULL, 'Ben Carter',          'ben.carter@talent.com'),
(88,  1, NULL, 'James Walker',        'james.walker@talent.com'),
(89,  1, NULL, 'Priya Nair',          'priya.nair@talent.com'),
(90,  1, NULL, 'Diego Herrera',       'diego.herrera@talent.com'),
(91,  1, NULL, 'Aiko Sato',           'aiko.sato@talent.com'),
(92,  1, NULL, 'Tunde Bakare',        'tunde.bakare@talent.com'),
-- role 2: Software Engineer (senior)
(79,  2, NULL, 'Yoko Shimizu',        'yoko.shimizu@talent.com'),
(93,  2, NULL, 'Elena Kozlov',        'elena.kozlov@talent.com'),
(94,  2, NULL, 'Michael O''Connor',   'michael.oconnor@talent.com'),
(95,  2, NULL, 'Zainab Ibrahim',      'zainab.ibrahim@talent.com'),
(96,  2, NULL, 'Jun Wei',             'jun.wei@talent.com'),
-- role 3: DevOps Engineer (mid)
(80,  3, NULL, 'Lars Andersen',       'lars.andersen@talent.com'),
(97,  3, NULL, 'Patrick Connolly',    'patrick.connolly@talent.com'),
(98,  3, NULL, 'Ayasha Redhorse',     'ayasha.redhorse@talent.com'),
(99,  3, NULL, 'Lukas Becker',        'lukas.becker@talent.com'),
(100, 3, NULL, 'Nour Hassan',         'nour.hassan@talent.com'),
-- role 4: Data Engineer (senior)
(84,  4, NULL, 'Felix Wagner',        'felix.wagner@talent.com'),
(101, 4, NULL, 'Grace Afolabi',       'grace.afolabi@talent.com'),
(102, 4, NULL, 'Stefan Mueller',      'stefan.mueller@talent.com'),
(103, 4, NULL, 'Ananya Sharma',       'ananya.sharma@talent.com'),
(104, 4, NULL, 'Carlos Ruiz',         'carlos.ruiz@talent.com'),
-- role 5: Frontend Developer (mid)
(81,  5, NULL, 'Camille Lefebvre',    'camille.lefebvre@talent.com'),
(105, 5, NULL, 'Mia Johansson',       'mia.johansson@talent.com'),
(106, 5, NULL, 'Kevin Park',          'kevin.park@talent.com'),
(107, 5, NULL, 'Fatima Zahra',        'fatima.zahra@talent.com'),
(108, 5, NULL, 'Ethan Clarke',        'ethan.clarke@talent.com'),
(109, 5, NULL, 'Hira Baig',           'hira.baig@talent.com'),
-- role 6: Backend Developer (mid)
(82,  6, NULL, 'Arjun Mehta',         'arjun.mehta@talent.com'),
(110, 6, NULL, 'Sophie Laurent',      'sophie.laurent@talent.com'),
(111, 6, NULL, 'Ravi Kumar',          'ravi.kumar@talent.com'),
(112, 6, NULL, 'Nikolai Volkov',      'nikolai.volkov@talent.com'),
(113, 6, NULL, 'Yasmin Osei',         'yasmin.osei@talent.com'),
-- role 7: Full Stack Developer (senior)
(86,  7, NULL, 'Nkechi Eze',          'nkechi.eze@talent.com'),
(114, 7, NULL, 'Takeshi Nakamura',    'takeshi.nakamura@talent.com'),
(115, 7, NULL, 'Chioma Adeyemi',      'chioma.adeyemi@talent.com'),
(116, 7, NULL, 'Pablo Garcia',        'pablo.garcia@talent.com'),
(117, 7, NULL, 'Sara Lindqvist',      'sara.lindqvist@talent.com'),
-- role 8: QA Engineer (mid)
(83,  8, NULL, 'Tanya Okafor',        'tanya.okafor@talent.com'),
(118, 8, NULL, 'Henry Osei',          'henry.osei@talent.com'),
(119, 8, NULL, 'Mei Huang',           'mei.huang@talent.com'),
(120, 8, NULL, 'Bruno Costa',         'bruno.costa@talent.com'),
(121, 8, NULL, 'Asel Nurlanovna',     'asel.nurlanovna@talent.com'),
(122, 8, NULL, 'Oluwatobi Adeleke',   'oluwatobi.adeleke@talent.com'),
-- role 9: Security Engineer (senior)
(85,  9, NULL, 'Soo-Jin Lee',         'soojin.lee@talent.com'),
(123, 9, NULL, 'Tobias Richter',      'tobias.richter@talent.com'),
(124, 9, NULL, 'Linh Nguyen',         'linh.nguyen@talent.com'),
(125, 9, NULL, 'Emeka Obi',           'emeka.obi@talent.com'),
(126, 9, NULL, 'Valentina Cruz',      'valentina.cruz@talent.com'),
-- role 10: Cloud Architect (principal)
(127, 10, NULL, 'David Kim',          'david.kim@talent.com'),
(128, 10, NULL, 'Olumide Bakare',     'olumide.bakare@talent.com'),
(129, 10, NULL, 'Petra Novakova',     'petra.novakova@talent.com'),
(130, 10, NULL, 'Tao Zhang',          'tao.zhang@talent.com'),
-- role 11: Product Manager (senior)
(131, 11, NULL, 'Jessica Wong',       'jessica.wong@talent.com'),
(132, 11, NULL, 'Mohammed Al-Rashid', 'mohammed.alrashid@talent.com'),
(133, 11, NULL, 'Nina Bergstrom',     'nina.bergstrom@talent.com'),
(134, 11, NULL, 'Oluwaseun Adebayo',  'oluwaseun.adebayo@talent.com'),
-- role 12: Scrum Master (mid)
(87,  12, NULL, 'Matej Novak',        'matej.novak@talent.com'),
(135, 12, NULL, 'Ingrid Hoffmann',    'ingrid.hoffmann@talent.com'),
(136, 12, NULL, 'Chidi Nwosu',        'chidi.nwosu@talent.com'),
(137, 12, NULL, 'Yuna Lee',           'yuna.lee@talent.com'),
(138, 12, NULL, 'Alejandro Reyes',    'alejandro.reyes@talent.com')
ON CONFLICT (talent_id) DO NOTHING;

-- Reset sequence
SELECT setval('talents_talent_id_seq', 138, true);

-- Insert consultants — one row per placement, grouped by requisition
-- Columns: project_id, role_id, requisition_id, talent_id, bill_rate, buy_rate, de_minimis, duration_months, start_date, status
-- Bill/buy rates reflect  Philippine consultant model (monthly USD):
--   bill_rate     = monthly USD charged to client (~$2240–4000/mo)
--   buy_rate      = monthly USD base salary paid to consultant (~$1520–2560/mo)
--   de_minimis    = monthly USD employer statutory costs (SSS, PhilHealth, Pag-IBIG, HMO, etc.) = buy_rate × 0.15
--   duration_months = contract length in months (6–12 months typical)
--   gross margin  = (bill - buy - de_minimis) / bill ≈ 20–26% per role
INSERT INTO consultants (project_id, role_id, requisition_id, talent_id, bill_rate, buy_rate, de_minimis, duration_months, start_date, status) VALUES
-- req 1: project 1, role 1 SWE mid, 5 placements — buy=1920, de_minimis=288
(1,  1,  1,  1,  2880.00, 1920.00, 288.00, 6, '2025-07-13', 'active'),
(1,  1,  1,  2,  2880.00, 1920.00, 288.00, 6, '2025-07-13', 'active'),
(1,  1,  1,  3,  2880.00, 1920.00, 288.00, 6, '2025-07-13', 'active'),
(1,  1,  1,  4,  2880.00, 1920.00, 288.00, 6, '2025-07-13', 'active'),
(1,  1,  1,  5,  2880.00, 1920.00, 288.00, 6, '2025-07-13', 'active'),
-- req 2: project 1, role 3 DevOps mid, 3 placements — buy=2080, de_minimis=312
(1,  3,  2,  6,  3040.00, 2080.00, 312.00, 8, '2025-07-16', 'active'),
(1,  3,  2,  7,  3040.00, 2080.00, 312.00, 8, '2025-07-16', 'active'),
(1,  3,  2,  8,  3040.00, 2080.00, 312.00, 8, '2025-07-16', 'active'),
-- req 3: project 2, role 5 Frontend mid, 4 placements — buy=1760, de_minimis=264
(2,  5,  3,  9,  2560.00, 1760.00, 264.00, 6, '2025-10-23', 'active'),
(2,  5,  3, 10,  2560.00, 1760.00, 264.00, 6, '2025-10-23', 'active'),
(2,  5,  3, 11,  2560.00, 1760.00, 264.00, 6, '2025-10-23', 'active'),
(2,  5,  3, 12,  2560.00, 1760.00, 264.00, 6, '2025-10-23', 'active'),
-- req 4: project 3, role 2 SWE senior, 4 placements — buy=2240, de_minimis=336
(3,  2,  4, 13,  3360.00, 2240.00, 336.00, 11, '2025-06-20', 'active'),
(3,  2,  4, 14,  3360.00, 2240.00, 336.00, 11, '2025-06-20', 'active'),
(3,  2,  4, 15,  3360.00, 2240.00, 336.00, 11, '2025-06-20', 'active'),
(3,  2,  4, 16,  3360.00, 2240.00, 336.00, 11, '2025-06-20', 'active'),
-- req 5: project 3, role 6 Backend mid, 3 placements — buy=1840, de_minimis=276
(3,  6,  5, 17,  2720.00, 1840.00, 276.00, 7, '2025-06-11', 'active'),
(3,  6,  5, 18,  2720.00, 1840.00, 276.00, 7, '2025-06-11', 'active'),
(3,  6,  5, 19,  2720.00, 1840.00, 276.00, 7, '2025-06-11', 'active'),
-- req 6: project 3, role 9 Security sr, 3 placements — buy=2400, de_minimis=360
(3,  9,  6, 20,  3680.00, 2400.00, 360.00, 12, '2025-09-04', 'active'),
(3,  9,  6, 21,  3680.00, 2400.00, 360.00, 12, '2025-09-04', 'active'),
(3,  9,  6, 22,  3680.00, 2400.00, 360.00, 12, '2025-09-04', 'active'),
-- req 7: project 4, role 7 Full Stack sr, 4 placements — buy=2160, de_minimis=324
(4,  7,  7, 23,  3200.00, 2160.00, 324.00, 10, '2025-08-20', 'active'),
(4,  7,  7, 24,  3200.00, 2160.00, 324.00, 10, '2025-08-20', 'active'),
(4,  7,  7, 25,  3200.00, 2160.00, 324.00, 10, '2025-08-20', 'active'),
(4,  7,  7, 26,  3200.00, 2160.00, 324.00, 10, '2025-08-20', 'active'),
-- req 8: project 4, role 8 QA mid, 4 placements — buy=1520, de_minimis=228
(4,  8,  8, 27,  2240.00, 1520.00, 228.00, 6, '2025-08-22', 'active'),
(4,  8,  8, 28,  2240.00, 1520.00, 228.00, 6, '2025-08-22', 'active'),
(4,  8,  8, 29,  2240.00, 1520.00, 228.00, 6, '2025-08-22', 'active'),
(4,  8,  8, 30,  2240.00, 1520.00, 228.00, 6, '2025-08-22', 'active'),
-- req 9: project 5, role 1 SWE mid, 3 placements — buy=1920, de_minimis=288
(5,  1,  9, 31,  2880.00, 1920.00, 288.00, 6, '2025-09-12', 'active'),
(5,  1,  9, 32,  2880.00, 1920.00, 288.00, 6, '2025-09-12', 'active'),
(5,  1,  9, 33,  2880.00, 1920.00, 288.00, 6, '2025-09-12', 'active'),
-- req 10: project 5, role 5 Frontend mid, 4 placements — buy=1760, de_minimis=264
(5,  5, 10, 34,  2560.00, 1760.00, 264.00, 6, '2025-09-15', 'active'),
(5,  5, 10, 35,  2560.00, 1760.00, 264.00, 6, '2025-09-15', 'active'),
(5,  5, 10, 36,  2560.00, 1760.00, 264.00, 6, '2025-09-15', 'active'),
(5,  5, 10, 37,  2560.00, 1760.00, 264.00, 6, '2025-09-15', 'active'),
-- req 11: project 6, role 6 Backend mid, 3 placements — buy=1840, de_minimis=276
(6,  6, 11, 38,  2720.00, 1840.00, 276.00, 7, '2025-11-12', 'active'),
(6,  6, 11, 39,  2720.00, 1840.00, 276.00, 7, '2025-11-12', 'active'),
(6,  6, 11, 40,  2720.00, 1840.00, 276.00, 7, '2025-11-12', 'active'),
-- req 12: project 6, role 8 QA mid, 3 placements — buy=1520, de_minimis=228
(6,  8, 12, 41,  2240.00, 1520.00, 228.00, 6, '2025-11-12', 'active'),
(6,  8, 12, 42,  2240.00, 1520.00, 228.00, 6, '2025-11-12', 'active'),
(6,  8, 12, 43,  2240.00, 1520.00, 228.00, 6, '2025-11-12', 'active'),
-- req 13: project 7, role 4 Data sr, 3 placements — buy=2160, de_minimis=324
(7,  4, 13, 44,  3200.00, 2160.00, 324.00, 10, '2025-08-14', 'active'),
(7,  4, 13, 45,  3200.00, 2160.00, 324.00, 10, '2025-08-14', 'active'),
(7,  4, 13, 46,  3200.00, 2160.00, 324.00, 10, '2025-08-14', 'active'),
-- req 14: project 7, role 3 DevOps mid, 2 placements — buy=2080, de_minimis=312
(7,  3, 14, 47,  3040.00, 2080.00, 312.00, 8, '2025-08-04', 'active'),
(7,  3, 14, 48,  3040.00, 2080.00, 312.00, 8, '2025-08-04', 'active'),
-- req 15: project 8, role 2 SWE senior, 3 placements — buy=2240, de_minimis=336
(8,  2, 15, 49,  3360.00, 2240.00, 336.00, 11, '2025-12-21', 'active'),
(8,  2, 15, 50,  3360.00, 2240.00, 336.00, 11, '2025-12-21', 'active'),
(8,  2, 15, 51,  3360.00, 2240.00, 336.00, 11, '2025-12-21', 'active'),
-- req 16: project 8, role 5 Frontend mid, 2 placements — buy=1760, de_minimis=264
(8,  5, 16, 52,  2560.00, 1760.00, 264.00, 6, '2025-12-12', 'active'),
(8,  5, 16, 53,  2560.00, 1760.00, 264.00, 6, '2025-12-12', 'active'),
-- req 17: project 9, role 1 SWE mid, 2 placements — buy=1920, de_minimis=288
(9,  1, 17, 54,  2880.00, 1920.00, 288.00, 6, '2025-08-10', 'active'),
(9,  1, 17, 55,  2880.00, 1920.00, 288.00, 6, '2025-08-10', 'active'),
-- req 18: project 9, role 10 Cloud Arch, 2 placements — buy=2560, de_minimis=384
(9, 10, 18, 56,  4000.00, 2560.00, 384.00, 12, '2025-10-15', 'active'),
(9, 10, 18, 57,  4000.00, 2560.00, 384.00, 12, '2025-10-15', 'active'),
-- req 19: project 10, role 3 DevOps mid, 2 placements — buy=2080, de_minimis=312
(10, 3, 19, 58,  3040.00, 2080.00, 312.00, 8, '2025-10-16', 'active'),
(10, 3, 19, 59,  3040.00, 2080.00, 312.00, 8, '2025-10-16', 'active'),
-- req 20: project 10, role 9 Security sr, 2 placements — buy=2400, de_minimis=360
(10, 9, 20, 60,  3680.00, 2400.00, 360.00, 12, '2025-11-14', 'active'),
(10, 9, 20, 61,  3680.00, 2400.00, 360.00, 12, '2025-11-14', 'active'),
-- req 21: project 11, role 3 DevOps mid, 4 placements — buy=2080, de_minimis=312
(11, 3, 21, 62,  3040.00, 2080.00, 312.00, 8, '2025-09-29', 'active'),
(11, 3, 21, 63,  3040.00, 2080.00, 312.00, 8, '2025-09-29', 'active'),
(11, 3, 21, 64,  3040.00, 2080.00, 312.00, 8, '2025-09-29', 'active'),
(11, 3, 21, 65,  3040.00, 2080.00, 312.00, 8, '2025-09-29', 'active'),
-- req 22: project 11, role 6 Backend mid, 2 placements — buy=1840, de_minimis=276
(11, 6, 22, 66,  2720.00, 1840.00, 276.00, 7, '2025-09-29', 'active'),
(11, 6, 22, 67,  2720.00, 1840.00, 276.00, 7, '2025-09-29', 'active'),
-- req 23: project 12, role 9 Security sr, 3 placements — buy=2400, de_minimis=360
(12, 9, 23, 68,  3680.00, 2400.00, 360.00, 12, '2025-12-05', 'active'),
(12, 9, 23, 69,  3680.00, 2400.00, 360.00, 12, '2025-12-05', 'active'),
(12, 9, 23, 70,  3680.00, 2400.00, 360.00, 12, '2025-12-05', 'active'),
-- req 24: project 12, role 2 SWE senior, 2 placements — buy=2240, de_minimis=336
(12, 2, 24, 71,  3360.00, 2240.00, 336.00, 11, '2025-11-24', 'active'),
(12, 2, 24, 72,  3360.00, 2240.00, 336.00, 11, '2025-11-24', 'active'),
-- req 25: project 13, role 1 SWE mid, 2 placements — buy=1920, de_minimis=288
(13, 1, 25, 73,  2880.00, 1920.00, 288.00, 6, '2025-12-27', 'active'),
(13, 1, 25, 74,  2880.00, 1920.00, 288.00, 6, '2025-12-27', 'active'),
-- req 26: project 13, role 11 PM senior, 1 placement — buy=2320, de_minimis=348
(13,11, 26, 75,  3360.00, 2320.00, 348.00, 11, '2026-01-09', 'active'),
-- req 27: project 14, role 4 Data sr, 2 placements — buy=2160, de_minimis=324
(14, 4, 27, 76,  3200.00, 2160.00, 324.00, 10, '2026-02-01', 'active'),
(14, 4, 27, 77,  3200.00, 2160.00, 324.00, 10, '2026-02-01', 'active')
ON CONFLICT DO NOTHING;

-- Summary
SELECT 'Accounts'         AS entity, COUNT(*) AS count FROM accounts
UNION ALL
SELECT 'Contacts',                   COUNT(*)           FROM account_contacts
UNION ALL
SELECT 'Roles',                      COUNT(*)           FROM roles
UNION ALL
SELECT 'Projects',                   COUNT(*)           FROM projects
UNION ALL
SELECT 'Requisitions',               COUNT(*)           FROM requisitions
UNION ALL
SELECT 'Talents',                    COUNT(*)           FROM talents
UNION ALL
SELECT 'Consultants',                COUNT(*)           FROM consultants;
