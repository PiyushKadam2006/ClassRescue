# ClassRescue

**AI-Powered Smart Timetable Recovery System**
Hackathon prototype for AIgnite 2026 · JSPM’s RSCOE, Pune

ClassRescue is a responsive, GitHub Pages-ready timetable recovery dashboard. Coordinators can describe a teacher or room disruption in plain language, preview a conflict-checked recovery plan, and apply changes only after review. Approved changes and copy-ready student notices are saved in the browser with `localStorage`.

> The prototype uses transparent, rule-based natural-language detection and a small constraint-based recovery engine. It does not connect to an AI model, API, backend, or database.

## Run locally

Open `index.html` in a modern browser. No installation or build step is required.

## Deploy to GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select the `main` branch and `/ (root)`, then save.
4. Open the Pages URL GitHub provides after deployment.

The app is static and uses relative asset paths, so the repository root can be served directly.

## Try the prototype

- Choose **Demo 1** to report Patil unavailable after 11. SY-B DSA is proposed with qualified, available teacher Deshmukh.
- Choose **Demo 2** to report Lab 2 computers down. The DBMS Lab is proposed in available Lab 1 during Kulkarni’s free period.
- Choose **Demo 3** to report Room 301 unavailable. SY-A DSA is proposed in available Room 303.
- Review the recovery preview and select **Apply changes** to update the timetable and generate student notices.
- Use **Reset timetable** to restore the initial sample data.

The natural-language detector recognizes the sample teachers, numbered rooms and laboratories, explicit windows such as “after 11” or “from 11 to 1”, and “today” as the full sample schedule (10 AM–1 PM). Unclear resources or times prompt for clarification rather than guessing.

## Sample availability and constraints

| Resource | Confirmed free time |
| --- | --- |
| Joshi | 10–12 |
| Deshmukh | 11–1 |
| Kulkarni | 12–1 |
| Room 303 | 10–1 |
| Lab 1 | 12–1 |

Teacher qualifications are enforced for all proposed assignments. Lab classes can only be scheduled in labs. Teacher, class, and room overlaps are checked before a plan can be applied; resources not listed as available are not assumed to be free. Existing sample assignments are treated as occupied.

## Files

- `index.html` — dashboard layout and navigation
- `style.css` — responsive visual design
- `script.js` — disruption parsing, recovery checks, notifications, and local persistence

**Developed by Piyush Pankesh Kadam** · AIgnite 2026
