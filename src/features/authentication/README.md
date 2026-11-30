# Authentication and access

Sign-in, invitations, role checks, sessions, and account security belong here. The current Team Management and invitation screens are browser-only workflow previews; database persistence, secure authentication, and email delivery have not been connected.

## Team member onboarding

1. An administrator creates an invitation with Full Name, Personal Email, Business Email, workspace role (`Employee` or `Salesperson`), and Title. The member's image is not collected during invitation.
2. For an Employee, the administrator may grant the separate `canManageSite` permission. This grants access to website content pages and Site Settings; it does not grant agency, client, or finance administration. Salespeople do not receive this permission.
3. The invitation is addressed to the Personal Email. The invitee follows a unique invitation link and chooses a username and password. Business Email, role, and title are displayed as read-only values.
4. After registration, the member completes My Profile with personal information, a profile photo, and a short public introduction. The member may update Personal Email, but Business Email, role, and title remain administrator-managed.
5. My Profile also stores a preferred follow-up channel (Email by default, or WhatsApp) and an optional WhatsApp click-to-chat link. The current browser preview only saves this preference; it does not send reminders. When the database and messaging are connected, scheduled WhatsApp follow-ups will need the company's WhatsApp Business Platform integration, recipient opt-in, and approved message templates where required.
6. The administrator reviews the member in Team Profiles and enables or disables public visibility. Only active members with a completed profile and public visibility enabled should be returned by the public Team page.

The preview stores invitation and profile metadata in the current browser's local storage. It does not persist passwords and the generated invitation link does not work across devices. Once database, authentication, and email services are configured, replace this preview flow with expiring, single-use server-side invitation tokens, secure password setup, role/permission enforcement at the API boundary, and email delivery. Never rely on hidden navigation alone to authorize access.
