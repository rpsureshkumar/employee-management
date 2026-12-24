-- Sample data for local runs only; loaded with the "dev" profile.
-- All people and addresses are made up (example.com).

-- Department heads first: they have no manager and the others report to them.
insert into employees (first_name, last_name, email, job_title, department_id, manager_id, hire_date, salary, status)
select v.first_name, v.last_name, v.email, v.job_title, d.id, null, v.hire_date, v.salary, v.status
from (values
    ('Mira',   'Calloway', 'mira.calloway@example.com',   'Head of Engineering', 'Engineering',     date '2019-02-04', 142000.00, 'ACTIVE'),
    ('Tobias', 'Wren',     'tobias.wren@example.com',     'HR Director',         'Human Resources', date '2018-06-18', 118000.00, 'ACTIVE'),
    ('Imogen', 'Fairweather', 'imogen.fairweather@example.com', 'Finance Director', 'Finance',      date '2017-09-11', 125000.00, 'ACTIVE'),
    ('Dario',  'Okonkwo',  'dario.okonkwo@example.com',   'Marketing Director',  'Marketing',       date '2020-01-13', 115000.00, 'ACTIVE'),
    ('Lena',   'Hartmann', 'lena.hartmann@example.com',   'Support Lead',        'Support',         date '2019-10-07', 98000.00,  'ACTIVE')
) as v(first_name, last_name, email, job_title, dept, hire_date, salary, status)
join departments d on d.name = v.dept;

-- Everyone else, each reporting to their department head.
-- Hire dates of current_date keep the "hired this month" rows true whenever this runs.
insert into employees (first_name, last_name, email, job_title, department_id, manager_id, hire_date, salary, status)
select v.first_name, v.last_name, v.email, v.job_title, d.id, m.id, v.hire_date, v.salary, v.status
from (values
    ('Anselm',  'Berg',      'anselm.berg@example.com',      'Senior Developer',   'Engineering',     'mira.calloway@example.com',   date '2020-03-02', 105000.00, 'ACTIVE'),
    ('Priya',   'Nandakumar','priya.nandakumar@example.com', 'Developer',          'Engineering',     'mira.calloway@example.com',   date '2021-05-17', 88000.00,  'ACTIVE'),
    ('Felix',   'Moreau',    'felix.moreau@example.com',     'Developer',          'Engineering',     'mira.calloway@example.com',   date '2022-01-10', 86000.00,  'ACTIVE'),
    ('Sunniva', 'Lund',      'sunniva.lund@example.com',     'QA Engineer',        'Engineering',     'mira.calloway@example.com',   date '2022-08-29', 76000.00,  'ACTIVE'),
    ('Kofi',    'Mensah',    'kofi.mensah@example.com',      'DevOps Engineer',    'Engineering',     'mira.calloway@example.com',   date '2021-11-08', 99000.00,  'INACTIVE'),
    ('Ottilie', 'Pryce',     'ottilie.pryce@example.com',    'Developer',          'Engineering',     'mira.calloway@example.com',   date '2023-04-03', 82000.00,  'ACTIVE'),
    ('Yusuf',   'Demir',     'yusuf.demir@example.com',      'Junior Developer',   'Engineering',     'mira.calloway@example.com',   date '2024-02-12', 65000.00,  'ACTIVE'),
    ('Greta',   'Solheim',   'greta.solheim@example.com',    'Developer',          'Engineering',     'mira.calloway@example.com',   current_date,      84000.00,  'ACTIVE'),
    ('Nikolai', 'Varga',     'nikolai.varga@example.com',    'Junior Developer',   'Engineering',     'mira.calloway@example.com',   current_date,      64000.00,  'ACTIVE'),
    ('Rosalind','Achebe',    'rosalind.achebe@example.com',  'Recruiter',          'Human Resources', 'tobias.wren@example.com',     date '2020-07-06', 68000.00,  'ACTIVE'),
    ('Mateo',   'Quintero',  'mateo.quintero@example.com',   'HR Generalist',      'Human Resources', 'tobias.wren@example.com',     date '2021-02-22', 64000.00,  'ACTIVE'),
    ('Hana',    'Kobayashi', 'hana.kobayashi@example.com',   'Payroll Coordinator','Human Resources', 'tobias.wren@example.com',     date '2022-06-13', 60000.00,  'INACTIVE'),
    ('Barnaby', 'Thistle',   'barnaby.thistle@example.com',  'Recruiter',          'Human Resources', 'tobias.wren@example.com',     date '2023-09-18', 62000.00,  'ACTIVE'),
    ('Celeste', 'Ardent',    'celeste.ardent@example.com',   'HR Assistant',       'Human Resources', 'tobias.wren@example.com',     current_date,      52000.00,  'ACTIVE'),
    ('Ewan',    'Gallagher', 'ewan.gallagher@example.com',   'Senior Accountant',  'Finance',         'imogen.fairweather@example.com', date '2019-04-15', 82000.00, 'ACTIVE'),
    ('Zainab',  'Rahimi',    'zainab.rahimi@example.com',    'Accountant',         'Finance',         'imogen.fairweather@example.com', date '2021-03-01', 70000.00, 'ACTIVE'),
    ('Leopold', 'Brandt',    'leopold.brandt@example.com',   'Financial Analyst',  'Finance',         'imogen.fairweather@example.com', date '2022-10-24', 73000.00, 'ACTIVE'),
    ('Noor',    'Haddad',    'noor.haddad@example.com',      'Accounts Clerk',     'Finance',         'imogen.fairweather@example.com', date '2023-01-30', 51000.00, 'INACTIVE'),
    ('Pia',     'Lindqvist', 'pia.lindqvist@example.com',    'Financial Analyst',  'Finance',         'imogen.fairweather@example.com', date '2024-05-06', 71000.00, 'ACTIVE'),
    ('Jasper',  'Whitlock',  'jasper.whitlock@example.com',  'Accounts Clerk',     'Finance',         'imogen.fairweather@example.com', current_date, 50000.00, 'ACTIVE'),
    ('Soledad', 'Ibarra',    'soledad.ibarra@example.com',   'Content Strategist', 'Marketing',       'dario.okonkwo@example.com',   date '2020-09-21', 72000.00,  'ACTIVE'),
    ('Callum',  'Draper',    'callum.draper@example.com',    'Designer',           'Marketing',       'dario.okonkwo@example.com',   date '2021-07-12', 70000.00,  'ACTIVE'),
    ('Amara',   'Osei',      'amara.osei@example.com',       'SEO Specialist',     'Marketing',       'dario.okonkwo@example.com',   date '2022-03-14', 66000.00,  'ACTIVE'),
    ('Henrik',  'Falk',      'henrik.falk@example.com',      'Social Media Manager','Marketing',      'dario.okonkwo@example.com',   date '2022-11-07', 64000.00,  'INACTIVE'),
    ('Tamsin',  'Redfern',   'tamsin.redfern@example.com',   'Copywriter',         'Marketing',       'dario.okonkwo@example.com',   date '2023-06-19', 58000.00,  'ACTIVE'),
    ('Vikram',  'Sethi',    'vikram.sethi@example.com',      'Marketing Analyst',  'Marketing',       'dario.okonkwo@example.com',   date '2024-01-22', 62000.00,  'ACTIVE'),
    ('Elodie',  'Marchand',  'elodie.marchand@example.com',  'Designer',           'Marketing',       'dario.okonkwo@example.com',   current_date,      67000.00,  'ACTIVE'),
    ('Bruno',   'Castellan', 'bruno.castellan@example.com',  'Support Specialist', 'Support',         'lena.hartmann@example.com',   date '2020-05-25', 54000.00,  'ACTIVE'),
    ('Ingrid',  'Sorensen',  'ingrid.sorensen@example.com',  'Support Specialist', 'Support',         'lena.hartmann@example.com',   date '2021-01-18', 53000.00,  'ACTIVE'),
    ('Tariq',   'Bashir',    'tariq.bashir@example.com',     'Support Specialist', 'Support',         'lena.hartmann@example.com',   date '2021-09-27', 52000.00,  'INACTIVE'),
    ('Odalys',  'Ferreira',  'odalys.ferreira@example.com',  'Customer Success Manager','Support',    'lena.hartmann@example.com',   date '2022-04-04', 68000.00,  'ACTIVE'),
    ('Rhys',    'Penhallow', 'rhys.penhallow@example.com',   'Support Specialist', 'Support',         'lena.hartmann@example.com',   date '2023-02-13', 51000.00,  'ACTIVE'),
    ('Mei',     'Tanaka',    'mei.tanaka@example.com',       'Support Specialist', 'Support',         'lena.hartmann@example.com',   date '2023-10-09', 51000.00,  'INACTIVE'),
    ('Augustin','Leclerc',   'augustin.leclerc@example.com', 'Support Specialist', 'Support',         'lena.hartmann@example.com',   date '2024-03-11', 50000.00,  'ACTIVE'),
    ('Fenella', 'Oakes',     'fenella.oakes@example.com',    'Support Specialist', 'Support',         'lena.hartmann@example.com',   current_date,      49000.00,  'ACTIVE')
) as v(first_name, last_name, email, job_title, dept, manager_email, hire_date, salary, status)
join departments d on d.name = v.dept
join employees m on m.email = v.manager_email;
