# Tasks and Personal Todo

## Shared tasks

Tasks may be linked to a project or created as individual tasks without a project. Admins are assigned to themselves by default and can choose themselves, an employee, or (when appropriate) a registered client. Project tasks assign only to active employees on that project; individual tasks can assign to any active employee. For a client assignment, a project task uses that project’s client, while an individual task can use any registered client. The task form does not create new employee or client records.

- Admins manage project tasks and may assign a task to the registered project client for a specific request.
- Clients may create tasks only in projects assigned to them and must assign each task to an employee listed on that project.
- Employees may update the status of tasks assigned to them. Clients may update tasks for their projects. Admins may update every task.
- These checks currently shape the browser preview only. Enforce authorization in server actions/API and database queries after backend setup.

## Personal Todo

Personal Todo is private to its owner and supports priority, due date, reminder date, notes, and open/done status. Todo records are saved only in the current browser preview. It remains separate from shared project tasks.
