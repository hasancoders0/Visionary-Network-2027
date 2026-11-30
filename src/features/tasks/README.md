# Tasks

Task forms, kanban and list views, assignment rules, and task-specific hooks belong here.

## Client task permissions

- A client can create a task only inside a project they belong to, update its status, and view project task updates.
- A client-created task must be assigned to an employee who is already a member of that project. If multiple project employees are assigned, the UI may let the client choose only from that project team; an unassigned employee is never selectable.
- Only an Admin can create a task assigned to a Client, for example requesting access or project information. Employees and Salespeople cannot create or assign tasks to clients.
- Employees can update tasks assigned to them. Admins can manage all project tasks. Personal Todo remains private to its owner and is separate from shared project Tasks.
- Enforce these rules in server actions/API and database queries as well as in the UI. A route or hidden button is not an authorization boundary.

The Client dashboard sidebar includes Tasks and My Todo. The existing preview routes are not database-backed yet; implement client task creation, project-team assignment, status history, and authorization when the task data layer is built.
