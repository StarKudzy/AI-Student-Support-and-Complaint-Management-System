GISMA STAFF DASHBOARD PROTOTYPE

1) Copy the staff folder into the root of your existing AIStudentSupportAndComplainSystem project.
2) Run the existing project using VS Code Live Server.
3) Open http://127.0.0.1:5500/staff/dashboard.html (adjust the port if Live Server uses another).
4) Choose a demo department from the top-right dropdown.
5) Open a ticket, send a demo reply, or change its status.

This frontend demo reads student complaints from the existing key 'gisma_demo_complaints' in localStorage when both pages use the same local origin.
It stores staff-side demo changes under 'gisma_staff_demo_state_v1'. These do NOT yet synchronize with the student UI; that requires a shared database/backend.
Do not use real student information. This version has NO authentication or enforced permissions; the department picker is purely a prototype control.

Suggested Git commit:
feat: add department staff dashboard prototype
