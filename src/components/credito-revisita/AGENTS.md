# Credit revisits
- Read and mutate only through credito_revisita / cr_private; the team registry grants revisit access without modifying existing BU profiles or guards.
- One open revisit per client groups selected source OSs; distribution runs under a transaction lock and preserves original pair/motive on reassignment.
- Use the signed-contract event, explicitly label the updated-at fallback, and never infer bank/analyst/partner from CRM stages.
- New-OS linkage is insert-only, same normalized CPF and creation after dispatch; errors never block HARVEY ingestion. No outbound actions.
- Indicators count revisits, not source OSs; generated value is requested credit, never disbursed revenue.
