export const SCHEMA_SQL = `
CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  budget REAL NOT NULL
);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  department_id INTEGER,
  role TEXT NOT NULL,
  salary REAL NOT NULL,
  hire_date TEXT NOT NULL
);

CREATE TABLE projects (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL,
  deadline TEXT,
  department_id INTEGER
);

CREATE TABLE assignments (
  employee_id INTEGER,
  project_id INTEGER,
  hours_per_week INTEGER NOT NULL
);
`;

export const SEED_SQL = `
INSERT INTO departments VALUES (1, 'Engineering', 500000);
INSERT INTO departments VALUES (2, 'Marketing', 200000);
INSERT INTO departments VALUES (3, 'Sales', 350000);
INSERT INTO departments VALUES (4, 'Operations', 150000);

INSERT INTO employees VALUES (1, 'Alice Chen', 1, 'Senior Engineer', 120000, '2020-03-15');
INSERT INTO employees VALUES (2, 'Bob Martinez', 1, 'Junior Engineer', 75000, '2022-07-01');
INSERT INTO employees VALUES (3, 'Carol Lee', 2, 'Marketing Manager', 95000, '2019-11-20');
INSERT INTO employees VALUES (4, 'David Kim', 2, 'Content Strategist', 70000, '2021-04-10');
INSERT INTO employees VALUES (5, 'Eva Brown', 3, 'Sales Lead', 85000, '2020-08-30');
INSERT INTO employees VALUES (6, 'Frank Davis', 3, 'Account Executive', 65000, '2023-01-15');
INSERT INTO employees VALUES (7, 'Grace Wilson', 4, 'Operations Manager', 90000, '2018-06-01');
INSERT INTO employees VALUES (8, 'Henry Taylor', 1, 'DevOps Engineer', 110000, '2021-09-12');

INSERT INTO projects VALUES (1, 'Website Redesign', 'active', '2026-08-01', 2);
INSERT INTO projects VALUES (2, 'API v2', 'active', '2026-06-30', 1);
INSERT INTO projects VALUES (3, 'Q2 Campaign', 'completed', '2026-03-31', 2);
INSERT INTO projects VALUES (4, 'CRM Migration', 'on_hold', '2026-09-15', 4);
INSERT INTO projects VALUES (5, 'Mobile App', 'active', '2026-12-01', 1);

INSERT INTO assignments VALUES (1, 2, 30);
INSERT INTO assignments VALUES (1, 5, 10);
INSERT INTO assignments VALUES (2, 2, 40);
INSERT INTO assignments VALUES (3, 1, 20);
INSERT INTO assignments VALUES (3, 3, 30);
INSERT INTO assignments VALUES (4, 1, 15);
INSERT INTO assignments VALUES (7, 4, 25);
INSERT INTO assignments VALUES (8, 2, 20);
INSERT INTO assignments VALUES (8, 5, 20);
`;

export const SCHEMA_FOR_PROMPT = `
Tables and columns:
- departments: id (INTEGER), name (TEXT), budget (REAL, in USD)
- employees: id (INTEGER), name (TEXT), department_id (FK → departments.id), role (TEXT), salary (REAL, in USD), hire_date (TEXT, YYYY-MM-DD)
- projects: id (INTEGER), name (TEXT), status (TEXT: 'active' | 'completed' | 'on_hold'), deadline (TEXT, YYYY-MM-DD), department_id (FK → departments.id)
- assignments: employee_id (FK → employees.id), project_id (FK → projects.id), hours_per_week (INTEGER)

Sample data highlights:
- 4 departments: Engineering, Marketing, Sales, Operations
- 8 employees with various roles and salaries
- 5 projects (3 active, 1 completed, 1 on_hold)
- 9 assignment records linking employees to projects
`;
