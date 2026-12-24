# EMS version 1 build order

Rule from EMS-1: setup → database → APIs → screens → README. Story numbers match docs/plan/backlog.md.

## Waves (stories in the same wave can run in parallel)

| Wave | Stories | Agents |
|---|---|---|
| 1 | 1 Set up the backend project, 2 Set up the frontend project | backend, frontend |
| 2 | 3 Return API errors in one format, 4 Create the departments table, 15 Add the app layout and API client | backend, db, frontend |
| 3 | 5 Create the employees table, 7 Add, edit and list departments in the API | db, backend |
| 4 | 6 Add sample data, 8 Delete an empty department, 9 Add and view an employee, 16 Show the department list | db, backend, frontend |
| 5 | 10 Edit an employee, 11 Deactivate an employee, 12 List employees with paging, 14 Dashboard figures, 17 Add and edit a department on screen, 18 Delete a department on screen | backend, frontend |
| 6 | 13 Search and filter in the API, 19 Show the employee list, 25 Show the dashboard | backend, frontend |
| 7 | 20 Search and filter on screen, 21 Show an employee's details | frontend |
| 8 | 22 Add an employee on screen, 24 Deactivate on screen | frontend |
| 9 | 23 Edit an employee on screen | frontend |
| 10 | 26 Write the README | docs |

## Critical path

1 → 3 → 9 → 12 → 19 → 21 → 22 → 23 → 26 (backend setup, error format, employee create, list, list screen,
details, add form, edit form, README). Keep the backend agent focused on 9 and 12 early; they unblock most screens.

## First end-to-end slice

Departments (stories 1, 2, 3, 4, 7, 15, 16) give a working list from database to screen by wave 4. Use it to
check the proxy, error format and test setup before the employee screens start.

## Notes for parallel work

- Within the backend, 10, 11, 12 and 14 touch different endpoints but share the employee service. Merge one at a
  time and rebase the others to avoid conflicts.
- Within the frontend, 17 and 18 both edit the department list page; same advice.
- Story 15 is placed in wave 2 (after frontend setup only) even though it is a setup story, since it does not
  need any API.
