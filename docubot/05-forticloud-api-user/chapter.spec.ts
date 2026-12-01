// The FortiCloud IAM chapter: create the permission profile and API user the FortiFlex / FortiCloud Asset
// Management connectors authenticate with, photograph each documented action, download the credential file,
// show it with every value redacted, and add the credentials to the FortiFlex connector on FortiSOAR. Both
// created IAM objects AND the connector configuration are scratch: tracked the moment they exist, swept if a
// run died, deleted (with a read-back proof) when the run ends.
//
// Account discipline: this repo ships publicly, so every picture masks e-mail addresses, the API user's UUID and
// the account/company strings named in DOCUBOT_ACCOUNT_MASK (comma-separated). The chapter changes only what it
// tracks: it never edits the default SysAdmin profile and never touches other users.
//
// Sign-in: a dead session is never filled with a password. Sign in once in a visible browser with the docubot
// kit's `make forticloud-signin T=<this repo>`; the saved session carries the run, and a dead session fails with
// that instruction instead of typing anything. The credential-file password is likewise typed only by the
// operator: once into the Security Check dialog (step fcw05-12), once into the FortiSOAR config's Password field
// (step fcw05-15) - automation waits for the field to be filled and never reads the value.
//
// FortiSOAR leg (steps fcw05-14..16) needs DOCUBOT_SOAR_LEG=1 and a configured `soar` device (real URL/user/pass
// in labconfig.local.yaml or DOCUBOT_SOAR_* env, or a pyfsr instance alias) with the FortiFlex connector
// installed. Without the flag those steps log SKIPPED and their pictures stay absent until the leg runs.
//
// Selector status: the forticloud driver's selectors are semantic (roles plus the IAM guide's control names) and
// need the headed discovery pass before the first unattended run - see docubot/05-forticloud-api-user/plan.md.
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  addConfiguration,
  checkConnectorHealth,
  chapter,
  env,
  fieldAfterLabel,
  forticloud,
  fortisoar,
  openConnector,
  pollUntil,
} from 'docubot';
import type { ContentPolicy } from 'docubot';

const PROFILE_NAME = 'Workshop Connectors Profile';
const PROFILE_DESCRIPTION = 'Permission profile for the connector workshop API user';
const API_EMAIL = 'docubot.scratch@example.com';
const API_DESCRIPTION = 'Scratch API user for the connector workshop chapter';
const PORTALS = ['FortiFlex', 'Asset Management'] as const;

const SOAR_CONFIG_NAME = 'Workshop FortiFlex';
/** The credential file the run downloaded (step fcw05-12); a ONLY=<13> re-run reads DOCUBOT_CREDENTIALS_CSV instead. */
let credentialsFile: string | null = null;

const escape = (s: string) => s.replace(/[.*+?${}()|[\]\\]/g, '\\$&');
const accountNames = (env.optional('DOCUBOT_ACCOUNT_MASK') ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => new RegExp(escape(s), 'i'));

const policy: ContentPolicy = {
  name: 'forticloud-api-user',
  redact: true,
  scrubSkip: ['date-or-time'],
  maskText: [
    /[\w.+-]+@[\w.-]+\.\w+/,
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i,
    ...accountNames,
  ],
};

/** Every value cell of the credential file, redacted: the picture shows the file's shape, never its secrets. */
const maskCsvValues = (raw: string): string => {
  const printable = raw.replace(/[^\x09\x0a\x0d\x20-\x7e]/g, '');
  if (printable.length < raw.length * 0.9) {
    throw new Error('the credential download is not readable text (it is likely password-protected); extract the CSV with its password and set DOCUBOT_CREDENTIALS_CSV to its path');
  }
  return raw
    .replace(/\r/g, '')
    .split('\n')
    .map((line, i) => (i === 0 || !line.trim() ? line : line.split(',').map(() => 'REDACTED').join(',')))
    .join('\n');
};

const soarLegOn = (): boolean => env.optional('DOCUBOT_SOAR_LEG') === '1';
const soarSkipped = 'SKIPPED: the FortiSOAR leg needs DOCUBOT_SOAR_LEG=1 and a configured soar device (the FortiFlex connector installed)';

export default chapter('05-forticloud-api-user', {
  devices: ['forticloud', 'soar'],
  scratch: ['profiles', 'api-users', 'soar:connector-configs'],
  policy,
  stepTimeoutMs: 300_000,
  timeoutMs: 1_800_000,
  steps: {
    'fcw05-01-open-iam': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.openIam();
      await fc.shot('fcw05-01-open-iam', { expect: /Permission Profiles/i });
    },

    'fcw05-02-permission-profiles': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.go('permission-profiles');
      await fc.shot('fcw05-02-permission-profiles', { expect: /SysAdmin|Add New/i });
    },

    'fcw05-03-new-profile': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.openNewProfile();
      await fc.shot('fcw05-03-new-profile', { expect: /New Portal Permission Profiles/i });
    },

    'fcw05-04-profile-details': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.fillProfileDetails({ name: PROFILE_NAME, description: PROFILE_DESCRIPTION });
      await fc.shot('fcw05-04-profile-details', { expect: PROFILE_NAME });
    },

    'fcw05-05-add-portals': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.addPortals([...PORTALS], async (milestone) => {
        if (milestone === 'picker') await fc.shot('fcw05-05-add-portals', { expect: /FortiFlex/i });
        else await fc.shot('fcw05-05-add-portals-cards', { expect: /Asset Management/i });
      });
    },

    'fcw05-06-fortiflex-access': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      // Both portals start with NO access: the grant is set, not confirmed. FortiFlex Read/Write - its API
      // guide says calls that create or change data need read/write or above.
      await fc.grantPortal('FortiFlex', 'read-write');
      await fc.shot('fcw05-06-fortiflex-access', { expect: /FortiFlex/i });
    },

    'fcw05-07-asset-access': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.grantPortal('Asset Management', 'read-write');
      await fc.shot('fcw05-07-asset-access', { expect: /Asset Management/i });
    },

    'fcw05-08-profile-saved': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.saveProfile(PROFILE_NAME);
      ctx.scratch.track({ kind: ctx.scratch.kind('profiles'), id: PROFILE_NAME, label: PROFILE_NAME });
      await fc.shot('fcw05-08-profile-saved', { expect: PROFILE_NAME });
    },

    'fcw05-09-users-page': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.go('users');
      await fc.shot('fcw05-09-users-page', { expect: /Add New/i });
    },

    'fcw05-10-new-api-user': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.openNewApiUser({ email: API_EMAIL, description: API_DESCRIPTION, profile: PROFILE_NAME });
      await fc.shot('fcw05-10-new-api-user', { expect: /API User|Permission Profile/i });
    },

    'fcw05-11-api-user-added': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      const { id } = await fc.submitApiUser(API_EMAIL, async (milestone) => {
        if (milestone === 'confirm') await fc.shot('fcw05-11-api-user-confirm', { expect: /confirm the user|Add API User/i });
      });
      // Tracked by UUID: API-user rows carry no email, the UUID is the row's only handle.
      ctx.scratch.track({ kind: ctx.scratch.kind('api-users'), id, label: API_EMAIL });
      await fc.shot('fcw05-11-api-user-added', { expect: /docubot\.scratch@example\.com/i });
    },

    'fcw05-12-download-credentials': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.openSecurityCheck(await fc.apiUserId());
      // The picture is taken BEFORE anything is typed: the CSV password is the operator's, never automation's.
      await fc.shot('fcw05-12-download-credentials', { expect: /Security Check/i });
      // The operator types the password and Proceeds in the visible window; the download event completes the step.
      const download = await fc.waitForCredentialDownload();
      credentialsFile = download.file;
    },

    'fcw05-13-open-credentials': async (ctx) => {
      const provided = env.optional('DOCUBOT_CREDENTIALS_CSV');
      const file = credentialsFile ?? provided;
      if (!file) {
        throw new Error('no credential file: run fcw05-12-download-credentials first, or set DOCUBOT_CREDENTIALS_CSV to the extracted CSV');
      }
      const masked = maskCsvValues(fs.readFileSync(file, 'utf8'));
      await ctx.capture.terminal('fcw05-13-open-credentials', masked, {
        command: `cat ${path.basename(file)}`,
        title: 'FortiCloud API user credentials (values redacted)',
      });
      // The run's own copy never outlives the step; an operator-provided file stays theirs.
      if (file === credentialsFile) fs.rmSync(file, { force: true });
    },

    'fcw05-14-soar-connector': async (ctx) => {
      if (!soarLegOn()) { console.log(soarSkipped); return; }
      const soar = await ctx.open(fortisoar, 'soar');
      await openConnector(soar.page, 'FortiFlex');
      await soar.shot('fcw05-14-soar-connector', { expect: /Configurations/i });
    },

    'fcw05-15-soar-config': async (ctx) => {
      if (!soarLegOn()) { console.log(soarSkipped); return; }
      const fc = await ctx.open(forticloud, 'forticloud');
      const apiId = await fc.apiUserId();
      const soar = await ctx.open(fortisoar, 'soar');
      // Everything but the password is filled by automation; the operator types the credential-file password
      // into the Password field while the step waits for the field to be non-empty (the value is never read).
      const modal = await addConfiguration(soar.page, {
        name: SOAR_CONFIG_NAME,
        fields: { 'Server URL': 'https://support.fortinet.com', Username: apiId, 'Client ID': 'flexvm' },
        privateTeam: false,
        beforeSave: async (stage) => {
          if (stage !== 'filled') return;
          await pollUntil('operator password', async () => {
            const value = await fieldAfterLabel(soar.page, 'Password').inputValue().catch(() => '');
            return value.length > 0 || null;
          }, { timeoutMs: 600_000, intervalMs: 2_000, message: 'type the credential-file password into the Password field in the open window' });
          await soar.shot('fcw05-15-soar-config', { expect: SOAR_CONFIG_NAME });
        },
      });
      ctx.scratch.track({
        kind: ctx.scratch.kind('soar:connector-configs'),
        id: `FortiFlex::${SOAR_CONFIG_NAME}`,
        label: SOAR_CONFIG_NAME,
      });
      console.log(`[forticloud] health check after save: ${modal.split('\n').find((l) => /HEALTH CHECK/i.test(l)) ?? modal}`);
    },

    'fcw05-16-soar-health': async (ctx) => {
      if (!soarLegOn()) { console.log(soarSkipped); return; }
      const soar = await ctx.open(fortisoar, 'soar');
      // Right after the save the health-check dialog is still up: shoot it. On an ONLY=<16> re-run the dialog is
      // gone, so the saved configuration's own health check runs again.
      const modalText = await soar.page.locator('.modal-content').last().innerText().catch(() => '');
      const status = /HEALTH CHECK STATUS/i.test(modalText)
        ? (modalText.match(/HEALTH CHECK STATUS[:\s]*([^\n]+)/i)?.[1] ?? '').trim()
        : (await checkConnectorHealth(soar.page, SOAR_CONFIG_NAME)).status;
      await soar.shot('fcw05-16-soar-health', { expect: status || /HEALTH CHECK STATUS/i });
    },
  },
});
