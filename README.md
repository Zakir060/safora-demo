# SAFORA 2.0

SAFORA is a bilingual food safety and restaurant operations prototype for a university demonstration. The [landing page](http://localhost:3000) introduces the product. The [live workspace](http://localhost:3000/demo) opens with a manager dashboard for three Baku branches. Use the header to switch between English and Azerbaijani or between Manager View and Employee View.

## Run locally

Use Node.js 22 or 24 and npm. From the project directory, run these commands.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). A fresh workspace includes 96 inspections, six employees, 48 inventory batches, 15 pieces of equipment, four suppliers and six checklist templates. Sample dates are relative to the day the workspace is initialized.

## Present the connected refrigerator inspection

1. Enter the workspace, switch to **Employee View**, select **Leyla Aliyeva**, and choose **Baku — City Center**.
2. Select **New inspection**. Use **Daily Kitchen Inspection** and the branch refrigerator with the default 0–5°C demonstration range. Enter **9°C** and select **Clean**, **Valid**, **Accepted** and **Compliant** for the remaining checks. Add an optional note or photo and submit. Keep the inspection ID for the final report.
3. Switch to **Manager View** and open the new critical refrigerator alert. The alert links the failed inspection to the equipment and identifies batches to assess.
4. Choose **Create corrective task**, give it a recognizable title such as **Check City Center refrigerator**, assign Leyla, choose a due date and save.
5. Switch back to **Employee View** as Leyla. In **Tasks**, open the assignment, choose **Start task**, then **Submit for review**. Enter the work performed, a follow-up reading such as **3.5°C**, and optional photo evidence. Save the submission.
6. Return to **Manager View**. Find the task in **Tasks** or use the header search. Review the notes, reading and evidence, then choose **Approve work**. Managers can also reopen work for another submission.
7. Open the related alert, enter **Refrigerator temperature adjusted.** and choose **Mark as resolved**. The dashboard and alert history update. The alert timeline records the decisions.
8. Open the inspection ID in **Inspection history**. Its original result still shows **Failed** at **9°C**. The linked corrective task shows the follow-up reading and the alert shows its resolution. Select **Print / Save as PDF** for an A4 copy.
9. Switch to Azerbaijani and reopen the record. The labels and report use the selected language. Names, evidence and entered notes retain their original content. Refresh the page to verify persistence.

For a shorter presentation, resolve an alert directly with a corrective action. When a manager assigns corrective tasks, the alert requires approval of the associated work before resolution.

## Explore the workspace

| Module | Try this |
| --- | --- |
| Dashboard and analytics | Open a summary card to inspect its records. Filter stored inspections, alerts, stock, readings and tasks by branch or period in Analytics. |
| Inventory | Filter by branch or stock status, inspect a batch and adjust its quantity with a reason. Settings controls the expiration warning period, initially three days. |
| Equipment | Open a refrigerator to inspect readings, linked stock and maintenance history. Record a manual reading, change the demonstration limits or start a unit-specific inspection. |
| Employees and tasks | Open an employee profile to see assignments and inspections. Switch between task board and list, or select an active identity in Employee View to complete an assignment. |
| Checklist builder | Create a branch template with required or optional questions, numeric limits, choice-based failures and photo evidence. Submit it as an employee, then edit the template to see how the submitted snapshot preserves the original questions and answers. |
| Suppliers and deliveries | Register a rejected delivery with a reason and inspect its alert. Accept a second delivery with inventory updating enabled and inspect the linked batch and movement history. |
| Calendar | Schedule an inspection, cleaning or task, choose a recurrence and filter the month or week. The calendar also shows stock expirations, equipment maintenance and task deadlines. |
| Search and notifications | Press **Ctrl+K** or **Cmd+K** to find a record. Open the bell to filter in-app notifications, follow a record or mark notifications as read. |
| Reports | Select a daily inspection, weekly food safety, monthly branch performance, inventory expiration, equipment temperature, corrective action, employee task or supplier delivery report. Set the branch and dates, then export CSV or use the browser's print dialog to save a PDF. |

## Data and simulation

The frontend uses Next.js App Router, TypeScript, Tailwind CSS, Lucide React and Recharts. Roles and employee identities are simulated. Temperature entries are manual, limits are configurable demonstration settings, and notifications are generated inside the workspace. Printable reports identify their university prototype origin.

The browser stores the workspace under `safora-workspace-v1`. Its internal schema is version 2. Opening an earlier workspace migrates its saved inspections, alerts, photos and corrective actions and initializes the new modules. The migration retains a copy of the original data under `safora-before-v2` when space permits. Language and view preferences are stored separately.

Use the same browser profile and origin throughout a presentation. In **Settings**, **Export JSON** downloads all workspace records and photo evidence. **Import JSON** validates a backup and asks for confirmation before replacing the current workspace. **Reset demo data** also requires confirmation and regenerates all modules. Photos in JPEG, PNG and WebP format up to 5 MB are resized and compressed locally.

Calendar recurrence uses one rule per series. The browser derives dates for the visible period and creates assigned work for the initial scheduled date and upcoming occurrences as the workspace runs. If the workspace has been closed, it adds assigned occurrences missed since the previous visit. Each scheduled occurrence has one task.

## Project checks

```sh
npm run lint
npm run typecheck
npm run build
```
