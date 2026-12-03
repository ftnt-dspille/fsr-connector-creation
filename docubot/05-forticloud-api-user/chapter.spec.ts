// The FortiCloud IAM chapter: create the permission profile and API user the FortiFlex / FortiCloud Asset
// Management connectors authenticate with, photograph each documented action, download the credential file,
// show it with every value redacted, and add the credentials to the FortiFlex connector on FortiSOAR.
//
// IDEMPOTENT: every step makes its state true instead of doing its action once, so any step runs alone
// (ONLY=<id>) or again without side effects, and a fingerprint-skipped step never breaks a later one:
//   - form steps (03-07, 10) open a fresh form and fill it up to their own stage when the form is not already
//     there (they never save);
//   - 08 reuses the profile when it exists, else saves it; 11 reuses the scratch API user (found by the
//     scratch profile it holds: the Users list shows no description for API users), else creates it; 12 reuses the saved credential zip for that user, else downloads one
//     (each download resets the user's password, so it is the one step that must not repeat needlessly);
//   - 15 replaces the FortiSOAR configuration.
// The scratch objects are KEPT between runs. DOCUBOT_FC_CLEANUP=1 tracks them, so the run's teardown deletes
// each with a read-back proof; DOCUBOT_FC_NEW_CREDENTIALS=1 forces a fresh download.
//
// Account discipline: this repo ships publicly, so every picture masks e-mail addresses, the API user's UUID and
// the account/company strings named in DOCUBOT_ACCOUNT_MASK (comma-separated). The chapter changes only what it
// tracks: it never edits the default SysAdmin profile and never touches other users.
//
// Sign-in: a dead session is never filled with a password. Sign in once in a visible browser with the docubot
// kit's `make forticloud-signin T=<this repo>` and leave it open; the run attaches to it. The Security Check
// password comes from DOCUBOT_CSV_PASSWORD (gitignored labconfig.local.yaml) or is typed by the operator; the
// FortiSOAR config's Password is the API user's own password, read from the credential file.
//
// FortiSOAR leg (steps fcw05-14..16) needs DOCUBOT_SOAR_LEG=1 and a configured `soar` device (real URL/user/pass
// in labconfig.local.yaml or DOCUBOT_SOAR_* env, or a pyfsr instance alias) with the FortiFlex connector
// installed. Without the flag those steps log SKIPPED and their pictures stay absent until the leg runs.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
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
  removeConnectorConfig,
  searchInstalledContent,
} from 'docubot';
import type { ContentPolicy } from 'docubot';

const PROFILE_NAME = 'Workshop Connectors Profile';
const PROFILE_DESCRIPTION = 'Permission profile for the connector workshop API user';
const API_EMAIL = 'docubot.scratch@example.com';
const API_DESCRIPTION = 'Scratch API user for the connector workshop chapter';
const PORTALS = ['FortiFlex', 'Asset Management'] as const;

/** The connector tile's display label (openConnector and the config teardown match it whole). */
const SOAR_CONNECTOR = 'Fortinet FortiFlex';
const SOAR_CONFIG_NAME = 'Workshop FortiFlex';
/** The API user's credentials, read from the saved zip and held in memory only (never logged or shot). */
let apiCredentials: Record<string, string> | null = null;
/** Which form stage this run last left on screen (form steps continue from it instead of starting over). */
let profileStage = 0;
let userFormOpen = false;

const cleanupOn = (): boolean => env.optional('DOCUBOT_FC_CLEANUP') === '1';
/** Saved credential zips, one per API user, in the target's gitignored .docubot/ (owner-only). */
const credentialsZip = (id: string): string => {
  const dir = path.join(env.optional('DOCUBOT_TARGET') ?? '.', '.docubot', 'forticloud-credentials');
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  return path.join(dir, `${id}.zip`);
};
const zipPassword = (): string => {
  const pw = env.optional('DOCUBOT_CSV_PASSWORD');
  if (!pw) throw new Error('DOCUBOT_CSV_PASSWORD (the Security Check password) is needed to open the credential zip');
  return pw;
};

const escape = (s: string) => s.replace(/[.*+?${}()|[\]\\]/g, '\\$&');
const accountNames = (env.optional('DOCUBOT_ACCOUNT_MASK') ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => new RegExp(escape(s), 'i'));

const policy: ContentPolicy = {
  name: 'forticloud-api-user',
  redact: true,
  // The operator's own values (login email, username, org name) come from DOCUBOT_SHOW_AS in the gitignored
  // labconfig.local.yaml; the scratch user's ID is registered with ctx.shownAs when found. Masks are the net.
  scrubSkip: ['date-or-time'],
  maskText: [
    // Every email except the reserved documentation domain: the scratch user's example.com address is the
    // value the reader types, so it stays readable.
    /[\w.+-]+@(?!example\.com\b)[\w.-]+\.\w+/,
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i,
    ...accountNames,
  ],
};

/** Every value cell of the credential file, redacted: the picture shows the file's shape, never its secrets. */
/**
 * The credential download is a password-protected zip holding one text file of `key: value` lines (live-mapped:
 * apiId, password, clientId for Asset Management Cloud, clientId for FortiFlex Cloud). The zip password is the
 * one typed at the Security Check; the system unzip reads that zip format.
 */
const readCredentialZip = (file: string, zipPassword: string): Record<string, string> => {
  const text = execFileSync('unzip', ['-p', '-P', zipPassword, file], { encoding: 'utf8' });
  const fields: Record<string, string> = {};
  for (const line of text.replace(/\r/g, '').split('\n')) {
    const at = line.indexOf(':');
    if (at > 0) fields[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  if (!fields.apiId || !fields.password) throw new Error(`the credential file has no apiId/password (fields: ${Object.keys(fields).join(', ') || 'none'})`);
  return fields;
};

/** The file for the picture: the account's secrets redacted (apiId, password). The client IDs are fixed public
 *  values per portal (FortiFlex is flexvm) that the reader types into the connector, so they stay readable. */
const redactedCredentials = (fields: Record<string, string>): string =>
  Object.entries(fields).map(([k, v]) => `${k}: ${/^clientId\b/i.test(k) ? v : 'REDACTED'}`).join('\n');

type Fc = ReturnType<typeof forticloud.session>;

/** Bring the new-profile form to `stage` (3 open .. 7 Asset Management granted), continuing from what this
 *  run already left on screen, else from a fresh form. Shots are taken by the steps, not here. */
async function profileFormAt(fc: Fc, stage: number): Promise<void> {
  const onForm = profileStage > 0 && profileStage < stage && /\/permissions\/create/.test(fc.url());
  let at = onForm ? profileStage : 0;
  if (at < 3) { await fc.openNewProfile(); at = 3; }
  if (stage >= 4 && at < 4) { await fc.fillProfileDetails({ name: PROFILE_NAME, description: PROFILE_DESCRIPTION }); at = 4; }
  if (stage >= 5 && at < 5) { await fc.addPortals([...PORTALS]); at = 5; }
  if (stage >= 6 && at < 6) { await fc.grantPortal('FortiFlex', 'read-write'); at = 6; }
  if (stage >= 7 && at < 7) { await fc.grantPortal('Asset Management', 'read-write', { 'Renewal Notice': 'no-access' }); at = 7; }
  profileStage = at;
}

/** The profile exists (saved from the form when it is missing). */
async function ensureProfile(fc: Fc, ctx: { scratch: { track(r: unknown): void; kind(n: string): string } }): Promise<void> {
  if (!(await fc.profileExists(PROFILE_NAME))) {
    await profileFormAt(fc, 7);
    await fc.saveProfile(PROFILE_NAME);
    profileStage = 0;
  }
  if (cleanupOn()) ctx.scratch.track({ kind: ctx.scratch.kind('profiles'), id: PROFILE_NAME, label: PROFILE_NAME });
}

/** The scratch API user's UUID: reused when it exists (found by the scratch profile it holds), else created. */
async function ensureApiUser(fc: Fc, ctx: { scratch: { track(r: unknown): void; kind(n: string): string }; shownAs(real: string, shown: string): void }, capture?: () => Promise<unknown>): Promise<string> {
  let id = await fc.findApiUser(PROFILE_NAME);
  if (!id) {
    await ensureProfile(fc, ctx);
    if (!userFormOpen || !/\/users\/api\/create/.test(fc.url())) {
      await fc.openNewApiUser({ email: API_EMAIL, description: API_DESCRIPTION, profile: PROFILE_NAME });
    }
    ({ id } = await fc.submitApiUser(API_EMAIL, capture ? async () => capture() : undefined));
    userFormOpen = false;
  }
  scratchId = id;
  ctx.shownAs(id, '<API ID>');
  // Tracked by UUID: API-user rows carry no email, the UUID is the row's only handle.
  if (cleanupOn()) ctx.scratch.track({ kind: ctx.scratch.kind('api-users'), id, label: API_EMAIL });
  return id;
}

/** The API user's credentials from its saved zip (downloaded when there is none, or on request). */
async function ensureCredentials(fc: Fc, id: string, shot?: () => Promise<unknown>): Promise<Record<string, string>> {
  const zip = credentialsZip(id);
  const fresh = env.optional('DOCUBOT_FC_NEW_CREDENTIALS') === '1' || !fs.existsSync(zip);
  await fc.openSecurityCheck(id);
  // The picture is taken BEFORE anything is typed.
  if (shot) await shot();
  if (!fresh) {
    // Reuse: a download would reset the user's password and stale every saved copy.
    await fc.cancelSecurityCheck();
  } else {
    const pending = fc.waitForCredentialDownload();
    const pw = env.optional('DOCUBOT_CSV_PASSWORD');
    if (pw) await fc.enterCsvPassword(pw);
    const got = await pending;
    fs.copyFileSync(got.file, zip);
    fs.chmodSync(zip, 0o600);
    fs.rmSync(path.dirname(got.file), { recursive: true, force: true });
  }
  return readCredentialZip(zip, zipPassword());
}

/** The scratch API user's ID once known (the Users filter needs it; pictures show it as <API ID>). */
let scratchId = '';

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
      scratchId = (await fc.findApiUser(PROFILE_NAME)) ?? scratchId;
      ctx.shownAs(scratchId, '<API ID>');
      await fc.openIam();
      // IAM can open on the Users list: filter it like step 9 so no other account's users are in the picture.
      if (scratchId && /#\/users\b/.test(fc.url())) await fc.filterUsers(scratchId);
      await fc.shot('fcw05-01-open-iam', { expect: /Permission Profiles|Users/i });
      await fc.clearUsersFilter();
    },

    'fcw05-02-permission-profiles': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.go('permission-profiles');
      await fc.shot('fcw05-02-permission-profiles', { expect: /SysAdmin|Add New/i });
    },

    'fcw05-03-new-profile': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await profileFormAt(fc, 3);
      await fc.shot('fcw05-03-new-profile', { expect: /New Portal Permission Profiles/i });
    },

    'fcw05-04-profile-details': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await profileFormAt(fc, 4);
      await fc.shot('fcw05-04-profile-details', { expect: PROFILE_NAME });
    },

    'fcw05-05-add-portals': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await profileFormAt(fc, 4);
      await fc.addPortals([...PORTALS], async (milestone) => {
        if (milestone === 'picker') await fc.shot('fcw05-05-add-portals', { expect: /FortiFlex/i });
        else await fc.shot('fcw05-05-add-portals-cards', { expect: /Asset Management/i });
      });
      profileStage = 5;
    },

    'fcw05-06-fortiflex-access': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      // Both portals start with NO access: the grant is set, not confirmed. FortiFlex Read/Write - its API
      // guide says calls that create or change data need read/write or above.
      await profileFormAt(fc, 6);
      await fc.shot('fcw05-06-fortiflex-access', { expect: /FortiFlex/i });
    },

    'fcw05-07-asset-access': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await profileFormAt(fc, 7);
      await fc.shot('fcw05-07-asset-access', { expect: /Asset Management/i });
    },

    'fcw05-08-profile-saved': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await ensureProfile(fc, ctx);
      await fc.go('permission-profiles');
      await fc.shot('fcw05-08-profile-saved', { expect: PROFILE_NAME });
    },

    'fcw05-09-users-page': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      scratchId = (await fc.findApiUser(PROFILE_NAME)) ?? scratchId;
      ctx.shownAs(scratchId, '<API ID>');
      await fc.go('users');
      // A first run has no scratch user yet: the full list shows and the masks cover it.
      if (scratchId) await fc.filterUsers(scratchId);
      await fc.shot('fcw05-09-users-page', { expect: /Add New/i });
      await fc.clearUsersFilter();
    },

    'fcw05-10-new-api-user': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await ensureProfile(fc, ctx);
      // The filled form, never submitted here: step 11 submits it, or reuses the existing user.
      await fc.openNewApiUser({ email: API_EMAIL, description: API_DESCRIPTION, profile: PROFILE_NAME });
      userFormOpen = true;
      await fc.shot('fcw05-10-new-api-user', { expect: /API User|Permission Profile/i });
    },

    'fcw05-11-api-user-added': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      const id = await ensureApiUser(fc, ctx, () => fc.shot('fcw05-11-api-user-confirm', { expect: /confirm the user|Add API User/i }));
      await fc.openApiUser(id);
      await fc.shot('fcw05-11-api-user-added', { expect: /docubot\.scratch@example\.com/i });
    },

    'fcw05-12-download-credentials': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      const id = await ensureApiUser(fc, ctx);
      apiCredentials = await ensureCredentials(fc, id, () => fc.shot('fcw05-12-download-credentials', { expect: /Security Check/i }));
    },

    'fcw05-13-open-credentials': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      apiCredentials ??= await ensureCredentials(fc, await ensureApiUser(fc, ctx));
      await ctx.capture.terminal('fcw05-13-open-credentials', redactedCredentials(apiCredentials), {
        command: 'unzip -p API_Credential.zip  # API_Credential.txt',
        title: 'FortiCloud API user credentials (values redacted)',
      });
    },

    'fcw05-14a-content-hub': async (ctx) => {
      if (!soarLegOn()) { console.log(soarSkipped); return; }
      const soar = await ctx.open(fortisoar, 'soar');
      const nav = soar.page.locator('a[href="/content-hub"][title="Content Hub"]').first();
      await nav.click();
      await soar.page.waitForURL(/\/content-hub\//, { timeout: 60_000 });
      await soar.page.locator('a[href="/content-hub/my-content/"]').first().waitFor({ timeout: 60_000 });
      await soar.shot('fcw05-14a-content-hub', { highlight: nav, expect: /Content Hub/i });
    },

    'fcw05-14b-search-connector': async (ctx) => {
      if (!soarLegOn()) { console.log(soarSkipped); return; }
      const soar = await ctx.open(fortisoar, 'soar');
      await searchInstalledContent(soar.page, 'FortiFlex');
      await soar.shot('fcw05-14b-search-connector', { expect: /Fortinet FortiFlex/i });
    },

    'fcw05-14-soar-connector': async (ctx) => {
      if (!soarLegOn()) { console.log(soarSkipped); return; }
      const soar = await ctx.open(fortisoar, 'soar');
      // A reader opens a connector with no configuration yet: remove the one an earlier run left (REST, read back).
      await removeConnectorConfig(soar.page, SOAR_CONNECTOR, SOAR_CONFIG_NAME);
      await searchInstalledContent(soar.page, 'FortiFlex');
      await openConnector(soar.page, SOAR_CONNECTOR, { fromResults: true });
      await soar.shot('fcw05-14-soar-connector', { expect: /Configurations/i });
    },

    'fcw05-15-soar-config': async (ctx) => {
      if (!soarLegOn()) { console.log(soarSkipped); return; }
      const fc = await ctx.open(forticloud, 'forticloud');
      apiCredentials ??= await ensureCredentials(fc, await ensureApiUser(fc, ctx));
      const soar = await ctx.open(fortisoar, 'soar');
      // Replace, not add: a configuration left by an earlier run is removed first (REST, read back).
      await removeConnectorConfig(soar.page, SOAR_CONNECTOR, SOAR_CONFIG_NAME);
      await openConnector(soar.page, SOAR_CONNECTOR);
      // Everything but the password is filled by automation; the operator types the credential-file password
      // into the Password field while the step waits for the field to be non-empty (the value is never read).
      const modal = await addConfiguration(soar.page, {
        name: SOAR_CONFIG_NAME,
        fields: { 'Server URL': 'https://support.fortinet.com', Username: apiCredentials.apiId, 'Client ID': 'flexvm' },
        privateTeam: false,
        beforeSave: async (stage) => {
          if (stage !== 'filled') return;
          // Track BEFORE Save: a save that fails after the server took it must still be cleaned (run-proven:
          // an untracked config stayed on the box). Teardown's read-back handles one that never saved.
          if (cleanupOn()) ctx.scratch.track({ kind: ctx.scratch.kind('soar:connector-configs'), id: `${SOAR_CONNECTOR}::${SOAR_CONFIG_NAME}`, label: SOAR_CONFIG_NAME });
          // The API user's own password from the credential file (NOT the zip's Security Check password).
          if (apiCredentials?.password) await fieldAfterLabel(soar.page, 'Password').fill(apiCredentials.password);
          await pollUntil('operator password', async () => {
            const value = await fieldAfterLabel(soar.page, 'Password').inputValue().catch(() => '');
            return value.length > 0 || null;
          }, { timeoutMs: 600_000, intervalMs: 2_000, message: "type the API user's password (from the credential file) into the Password field in the open window" });
          await soar.shot('fcw05-15-soar-config', { expect: SOAR_CONFIG_NAME });
        },
      });
      console.log(`[forticloud] health check after save: ${modal.split('\n').find((l) => /HEALTH CHECK/i.test(l)) ?? modal}`);
    },

    'fcw05-16-soar-health': async (ctx) => {
      if (!soarLegOn()) { console.log(soarSkipped); return; }
      const soar = await ctx.open(fortisoar, 'soar');
      // Right after the save the health-check dialog is still up: shoot it. On an ONLY=<16> re-run the dialog is
      // gone, so the saved configuration's own health check runs again.
      const modalText = await soar.page.locator('.modal-content').last().innerText().catch(() => '');
      let status = /HEALTH CHECK STATUS/i.test(modalText)
        ? (modalText.match(/HEALTH CHECK STATUS[:\s]*([^\n]+)/i)?.[1] ?? '').trim()
        : (await checkConnectorHealth(soar.page, SOAR_CONFIG_NAME)).status;
      // A brand-new API user's credentials can be refused for a while (live: "Invalid credentials given" on one
      // run, Available on the next with the same code). Re-check before calling the chain broken.
      for (let waited = 0; !/available/i.test(status) && waited < 180_000; waited += 20_000) {
        console.log(`[forticloud] health is "${status}"; re-checking in 20s (new API user credentials can take a while)`);
        await soar.page.waitForTimeout(20_000);
        status = (await checkConnectorHealth(soar.page, SOAR_CONFIG_NAME)).status;
      }
      if (!/available/i.test(status)) throw new Error(`the FortiFlex health check stays "${status}" after 3 minutes: the API user's credentials do not authenticate`);
      await soar.shot('fcw05-16-soar-health', { expect: status || /HEALTH CHECK STATUS/i });
    },
  },
});
