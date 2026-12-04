# Leads and Opportunities

Leads are potential clients that the team has discovered and may contact. The lead form captures contact name, company, email and/or phone (at least one is required), location, source, and rich-text notes. Admins and Salespeople can create leads and update qualification status. New leads are assigned to the current user.

Opportunities can select an existing lead or client from a searchable contact picker. The form records service type, currency, estimated value, an owner, up to five individually enabled follow-up dates, and rich-text notes. Admins are assigned to themselves by default and can select another active salesperson; salespeople are assigned to themselves. Saving an opportunity creates one scheduled follow-up record for each enabled date. The pipeline stages are `Discovery`, `Proposal Sent`, `Negotiation`, `Closed Won`, and `Closed Lost`.

The canonical contact record is the Lead until a deal is won. An Opportunity references that Lead or an existing ClientProfile; contact details are read through the relation instead of copied into each opportunity. Marking a lead-backed opportunity `Closed Won` in the database performs one transaction: find or create the ClientProfile, re-link all opportunities and follow-ups for the lead, clear legacy contact snapshots, and delete the Lead. The sales opportunity remains as history under the ClientProfile.

The current Lead and Opportunity creation forms still save to this browser preview. Their create/edit API integration, database-backed client invitations, and accepted-invite account creation are still pending. Follow-up records are not sent by email or WhatsApp until messaging and scheduling are connected.
