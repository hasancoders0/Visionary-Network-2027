# Project requests

Public service/product enquiry intake, preview persistence, review status, and conversion into a lead or project belong here.

The shared public form lives at `/project-request`. Service and product CTAs pass their type, name, and slug to prefill the form. It collects contact details, a short brief, optional budget/timeline, contact preference, and consent. Email is the default; choosing WhatsApp requires a WhatsApp number with country code.

The current browser preview saves records to local storage. The Admin Project Requests page can review and update statuses, and provides manual email/WhatsApp links. No external submission, payment, email, or WhatsApp automation is connected. Replace local storage with server-side validation and database persistence before production, then add notification delivery, consent-aware messaging, retention, and conversion to a lead/project.
