# CRM presentation
- Owner identity and BU labels use presentation-only BuOwnerText with local select styles, so wrapping never changes shared selectors or eligibility.
- Owner pickers without a pipeline retain their own pre-BU query and disable it once a pipeline is chosen, preserving legacy eligibility without mixing cached lists.
- Every CRM layout (Incorporador and BU) renders its section menu through the presentation-only CrmNavMenu; item lists, order and role filters stay in each layout, so the menus cannot drift visually.
