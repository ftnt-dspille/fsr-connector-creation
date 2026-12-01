// The FortiCloud IAM chapter: the permission profile and API user the FortiFlex and FortiCloud Asset Management
// connectors authenticate with. Each step is one documented action (the IAM guide's own sequence), photographed
// at the moment the guide's screenshot would sit. Both created objects are scratch: tracked the moment they
// exist, swept if a run died, deleted (with a read-back proof) when the run ends.
//
// Account discipline: this repo ships publicly, so every picture masks e-mail addresses, the API user's UUID and
// the account/company strings named in DOCUBOT_ACCOUNT_MASK (comma-separated). The chapter changes only what it
// tracks: it never edits the default SysAdmin profile and never touches other users.
//
// Sign-in: a dead session is never filled with a password. Sign in once in a visible browser with the docubot
// kit's `make forticloud-signin T=<this repo>`; the saved session carries the run, and a dead session fails with
// that instruction instead of typing anything.
//
// Selector status: the forticloud driver's selectors are semantic (roles plus the IAM guide's control names) and
// need the headed discovery pass before the first unattended run - see docubot/05-forticloud-api-user/plan.md.
import { chapter, env, forticloud } from 'docubot';
import type { ContentPolicy } from 'docubot';

const PROFILE_NAME = 'Workshop Connectors Profile';
const PROFILE_DESCRIPTION = 'Permission profile for the connector workshop API user';
const API_EMAIL = 'docubot.scratch@example.com';
const API_DESCRIPTION = 'Scratch API user for the connector workshop chapter';
const PORTALS = ['FortiFlex', 'Asset Management'] as const;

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

export default chapter('05-forticloud-api-user', {
  devices: ['forticloud'],
  scratch: ['profiles', 'api-users'],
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
      await fc.setCardAccess('FortiFlex');
      await fc.shot('fcw05-06-fortiflex-access', { expect: /FortiFlex/i });
    },

    'fcw05-07-asset-access': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.setCardAccess('Asset Management');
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
      await fc.submitApiUser(API_EMAIL);
      ctx.scratch.track({ kind: ctx.scratch.kind('api-users'), id: API_EMAIL, label: API_EMAIL });
      await fc.shot('fcw05-11-api-user-added', { expect: /docubot\.scratch@example\.com/i });
    },

    'fcw05-12-download-credentials': async (ctx) => {
      const fc = await ctx.open(forticloud, 'forticloud');
      await fc.openSecurityCheck(API_EMAIL);
      // The picture is taken BEFORE anything is typed: the CSV password is the operator's, never automation's.
      await fc.shot('fcw05-12-download-credentials', { expect: /Security Check/i });
      // The operator types the password and Proceeds in the visible window; the download event completes the step.
      await fc.waitForCredentialDownload();
    },
  },
});
