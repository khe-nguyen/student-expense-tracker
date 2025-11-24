Suggested commit messages for submission:

1. feat: add date column and default date
- Update DB schema to include `date` TEXT column and set new inserts to use today's date.

2. feat: add filters (All / This Week / This Month)
- Implement in-memory filtering and UI buttons.

3. feat: show totals and totals by category
- Compute overall and per-category totals for the active filter and display them.

4. feat: implement editing with UPDATE
- Add edit flow to update amount, category, and note using a parameterized SQLite UPDATE.

5. fix: refresh totals after add/delete/edit
- Ensure list and totals refresh after database operations.

6. docs: add minimal README for run/test
- Add short README.md with run steps and basic test checklist.
