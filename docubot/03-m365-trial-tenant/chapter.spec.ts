// M365 trial tenant setup: plane 1 (the Entra app registration the connectors share) and plane 2 (the SharePoint
// admin center sharing settings). Read-only: the spec opens and photographs the settings; it changes nothing.
//
// Secret and tenant discipline: this repo ships publicly, so tenant hostnames, the tenant display name and the admin
// account come from the local environment (DOCUBOT_TENANT_MASK, comma-separated, e.g. "<tenant>.onmicrosoft.com").
// Every picture masks GUIDs, e-mail addresses, tenant hostnames and the tenant names listed there, and the Entra
// secrets list is masked whole (it shows the partial client-secret value and the secret ID).
//
// Sign-in: a dead session is never filled with a password. Run headed once with DOCUBOT_MANUAL_SIGNIN=1 and sign in
// in the window (see the chapter page). The timeout covers that wait.
import { chapter, entraDriver, env, sharepointAdminDriver } from 'docubot';
import type { ContentPolicy } from 'docubot';

const APP_NAME = 'fortisoar-lab';
const SITE_NAME = 'SOAR Lab';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tenantNames = (env.optional('DOCUBOT_TENANT_MASK') ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => new RegExp(escape(s), 'i'));

const policy: ContentPolicy = {
  name: 'm365-trial-tenant',
  redact: true,
  scrubSkip: ['date-or-time'],
  maskText: [
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i,
    /[\w.+-]+@[\w.-]+\.\w+/,
    /[\w-]+\.onmicrosoft\.com/i,
    /[\w-]+\.sharepoint\.com/i,
    ...tenantNames,
  ],
};

export default chapter('03-m365-trial-tenant', {
  devices: ['entra', 'spadmin'],
  timeoutMs: 900_000,
  policy,
  steps: {
    // Plane 1: the fortisoar-lab app registration.
    'mte01-01-app-overview': async (ctx) => {
      const entra = await ctx.open(entraDriver, 'entra');
      await entra.openAppOverview(APP_NAME);
      await entra.shot('mte01-01-app-overview', { waitFor: 'Application (client) ID' });
    },

    'mte01-02-certs-secrets': async (ctx) => {
      const entra = await ctx.open(entraDriver, 'entra');
      const appId = await entra.openAppOverview(APP_NAME);
      await entra.go({ blade: 'certificates-and-secrets', appId }, { waitFor: 'Client secrets' });
      // The secrets list shows a partial client-secret value and a secret ID: mask the whole list.
      await entra.shot('mte01-02-certs-secrets', {
        waitFor: 'Client secrets',
        mask: [entra.page.locator('.fxc-gc-rows')],
      });
    },

    'mte01-03-api-permissions': async (ctx) => {
      const entra = await ctx.open(entraDriver, 'entra');
      const appId = await entra.openAppOverview(APP_NAME);
      await entra.go({ blade: 'api-permissions', appId }, { waitFor: 'Configured permissions' });
      await entra.shot('mte01-03-api-permissions', { waitFor: 'Configured permissions' });
    },

    // Plane 2: the SharePoint admin center.
    'mts01-01-active-sites': async (ctx) => {
      const sp = await ctx.open(sharepointAdminDriver, 'spadmin');
      await sp.go({ blade: 'active-sites' });
      await sp.shot('mts01-01-active-sites', { waitFor: 'Use this page to sort and filter sites' });
    },

    'mts01-02-site-external-sharing': async (ctx) => {
      const sp = await ctx.open(sharepointAdminDriver, 'spadmin');
      await sp.openSiteSettings(SITE_NAME);
      await sp.shot('mts01-02-site-external-sharing', { waitFor: 'External file sharing' });
    },

    'mts01-03-org-sharing': async (ctx) => {
      const sp = await ctx.open(sharepointAdminDriver, 'spadmin');
      await sp.go({ blade: 'org-sharing' });
      await sp.shot('mts01-03-org-sharing', { waitFor: 'Content can be shared with' });
    },
  },
});
