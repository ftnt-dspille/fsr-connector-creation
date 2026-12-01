# Create a FortiCloud permission profile and API user

Step-ID prefix: `fcw05`
Devices: `forticloud`
Goal: photograph the FortiCloud IAM flow the FortiFlex and FortiCloud Asset Management connectors depend on:
a permission profile that grants the two portals, then an API user assigned to it, ending at the Security Check
dialog of Download Credentials. Reference flow: the FortiCloud IAM guide (Creating a permission profile,
Adding an API user) and the FortiFlex API guide's "To create an API user".

## Assumed lab state

- A live FortiCloud session exists at `.docubot/state-forticloud.json` (`make forticloud-signin T=<repo>` from the
  docubot kit; the operator signs in once, MFA included, and opens Services > IAM once so the IAM app storage is
  saved with the session).
- The account has no scratch objects from this chapter (the run's sweep deletes what a dead run left behind).
- `DOCUBOT_ACCOUNT_MASK` names every account/company string the portal shows in its header (comma-separated), so
  the pictures mask them along with e-mail addresses and the API user's UUID.

## Student actions

1. Open the IAM portal from the support portal - capture the portal landing (`fcw05-01-open-iam`).
2. Open **Permission Profiles** - capture the list with the default SysAdmin profile (`fcw05-02-permission-profiles`).
3. **Add New** - capture the blank New Portal Permission Profiles form (`fcw05-03-new-profile`).
4. Fill name, description, Status Active - capture the filled form (`fcw05-04-profile-details`).
5. **Add Portal**, select FortiFlex and Asset Management, **Add** - capture the picker and the cards on the form
   (`fcw05-05-add-portals`, `fcw05-05-add-portals-cards`).
6. Confirm the FortiFlex card is on the form (this build grants the portal outright; no access-level
   selector) - capture it (`fcw05-06-fortiflex-access`).
7. Confirm the Asset Management card - capture it (`fcw05-07-asset-access`).
8. **Save** - capture the profile in the list (`fcw05-08-profile-saved`). The profile is a scratch object: tracked
   the moment it exists, deleted by teardown.
9. Open **Users** - capture the list (`fcw05-09-users-page`).
10. **Add New > API User**, fill email/description, pick the profile - capture the filled form (`fcw05-10-new-api-user`).
11. **Add** - capture the row (`fcw05-11-api-user-added`). The user is a scratch object: tracked at creation.
12. **Download Credentials** - capture the Security Check dialog BEFORE anything is typed
    (`fcw05-12-download-credentials`), then the operator types the CSV password and Proceeds while the step waits
    for the download. Automation never types that password.
13. Open the credential file - the run reads its own downloaded copy (or DOCUBOT_CREDENTIALS_CSV when the file is
    password-protected and the operator extracted it) and renders every value cell REDACTED through
    capture.terminal (`fcw05-13-open-credentials`). The run's own copy is deleted after the picture.
14. FortiSOAR (needs DOCUBOT_SOAR_LEG=1 and a configured `soar` device with the FortiFlex connector installed):
    open the FortiFlex connector's Configurations tab (`fcw05-14-soar-connector`), add the configuration with the
    API ID and Client ID filled by automation while the operator types the credential-file password into the
    Password field (the field is only checked for non-empty, never read), capture the filled form
    (`fcw05-15-soar-config`), Save runs the health check, and the result is captured (`fcw05-16-soar-health`).
    Without the flag the steps log SKIPPED and their pictures stay absent.

## Cleanup requirements

- Teardown deletes, newest first: the FortiSOAR connector configuration (read back through the connectors UI),
  the API user, then the permission profile - each with a read-back proof. Sweep at run start covers a dead
  run's ledger.
- The downloaded CSV is deleted by the run after its redacted picture (step 13); it is inert once the user is
  deleted. An operator-provided DOCUBOT_CREDENTIALS_CSV file is never touched.
- Nothing else in the account or the box changes: the chapter never edits the SysAdmin profile, never touches
  other users, and never saves anything on FortiSOAR but the one tracked configuration.

## Notes for the author

- SELECTOR STATUS: the driver's selectors are semantic (roles and the guide's control names) and were written
  from the IAM guide, not from a live portal. ANONYMOUS EXPLORATION (a fresh context, no session) has since
  live-confirmed the public surface: the support portal is a hash-routed SPA at
  `https://support.fortinet.com/welcome/#/`; its Services menu and every IAM link exist only when signed in; and
  `https://support.fortinet.com/iam/#/` is the real IAM app URL, which bounces an anonymous visitor to the
  Fortinet SAML SSO (`customersso1.fortinet.com`, one password input, an "IAM user - Login with Account ID"
  mode). The driver now detects that dead-session wall (SSO host, password input, or a visible "Log in" link)
  and fails with the sign-in instruction instead of timing out.
- SESSION MODEL (live-verified): the saved storage state does NOT carry the IAM session - a restored context
  bounces straight back to the SSO, so the session lives in the browser's sessionStorage/memory and cannot be
  serialized. The sign-in tool therefore keeps a visible browser open on loopback port 9333 and the product
  attaches to it over CDP (keeper first, saved state + sessionStorage snapshot as fallback). The window must
  stay open for the run; the chapter needs the operator present anyway at the Security Check step. Liveness
  scans every page in the context, because a fresh tab may not inherit the per-tab session - the driver adopts
  the keeper's signed-in IAM tab.
- INTERIOR LIVE-CONFIRMED (keeper mapping pass): the app is one main frame, hash-routed (#/permissions,
  #/users, #/permissions/create); accessible names carry invisible extra content so role locators never use
  exact:; the create form is "New Portal Permission Profile" with placeholder-addressed fields, native Status
  (Active/Inactive) and Type (Local/Organization, default Local) selects, an inline portal-checkbox picker
  (input id = portal name) confirmed by its own Add button, and chips with no per-portal access-level control;
  the save button is Submit; list deletes are row-checkbox + top Delete; the Users Add New menu offers IAM
  User / API User / Partner Role. The API-user form and the Security Check dialog stay unconfirmed - the
  driver addresses them defensively and the first live run confirms them.
- The credential file's format decides step 13's path: a plain CSV renders straight from the run's downloaded
  copy; a password-protected container needs the operator to extract the CSV and set DOCUBOT_CREDENTIALS_CSV.
  The discovery pass shows which one reality is.
- The FortiSOAR leg needs the FortiFlex connector installed on the lab box (Discover or upload) and real device
  credentials in labconfig.local.yaml or DOCUBOT_SOAR_* env. The connector config the run saves is tracked as
  `FortiFlex::<config name>` (the fsr-connector-config scratch kind) and removed with a read-back proof.
- The API user email is a fixed `docubot.scratch@example.com` (masked in every picture by the e-mail mask). A
  same-named object that no run tagged fails the run with a clear reason instead of being deleted.
- The Security Check dialog and the FortiSOAR Password field both belong to the operator: automation checks the
  field is non-empty and never reads the value. The CSV download event completes step 12; the Save click
  completes step 15.
