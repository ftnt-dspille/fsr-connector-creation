---
title: "API user"
linkTitle: "API user"
weight: 20
description: "Create the FortiCloud IAM API user, download its credential file and wire the credentials into the connector configs."
---

The API user is the identity the connectors sign in with. Its credential file carries the **API ID** (a UUID that is the username) and the password the connector config asks for.

## 1. Open the Users page

<!-- step: fcw05-09-users-page -->

1. Select **Users** in the left-hand navigation menu.

<!-- capture: fcw05-09-users-page -->

The Users page lists every user in the account scope with its **Type** (IAM user or API user), **Permission Profile** and **Status**.

## 2. Start an API user

<!-- step: fcw05-10-new-api-user -->

1. Select **Add New** > **API User**.
2. Enter an **Email** address. It receives notifications such as an upcoming credential expiry - it is not the credential itself.
3. Enter a **Description** that says what the user is for, for example `Connector workshop API user`.
4. Select the permission profile from the previous page in the **Permission Profile** dropdown.

<!-- capture: fcw05-10-new-api-user -->

## 3. Add the user

<!-- step: fcw05-11-api-user-added -->

1. Select **Add**. The API user appears on the Users page.

<!-- capture: fcw05-11-api-user-added -->

The row's username is the **API ID**: the UUID your connector configuration uses as its username.

## 4. Download the credentials

<!-- step: fcw05-12-download-credentials -->

1. Select **Download Credentials**. The **Security Check** dialog opens.

<!-- capture: fcw05-12-download-credentials -->

2. Enter a password that protects the credential file and select **Proceed**. The CSV downloads to your computer.

{{% notice warning %}}
Downloading credentials resets the API user's security credentials every time: any password from an earlier download becomes invalid. Download once, store the password with the rest of the lab's environment file, and do not re-download casually.
{{% /notice %}}

## 5. Wire the credentials into the connector configs

The credential file and the portal each connector talks to map into the two FortiCloud connectors like this:

| Connector config field | Value | Source |
|---|---|---|
| FortiFlex **Username** | the API user's ID | the Users page row (and the credential file) |
| FortiFlex **Password** | the credential-file password | set in the Security Check dialog |
| FortiFlex **Client ID** | `flexvm` | the FortiFlex API guide's token request |
| Asset Management **API ID** | the API user's ID (UUID) | the Users page row |
| Asset Management **Password** | the credential-file password | set in the Security Check dialog |
| Asset Management **Client ID** | `assetmanagement` | the FortiCloud Asset Management portal |

The FortiFlex connector signs in to `support.fortinet.com`; the Asset Management connector signs in to the Asset Management API endpoint. Both authenticate the same IAM API user, so one permission profile and one credential file cover both.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| The **Permission Profile** dropdown is empty | No profile exists yet, or none is **Active**. | Create the profile on the previous page and set its Status to Active. |
| The connector authenticates but every call is refused | The profile grants the portal read-only. | Edit the profile and set **Read and Write** or above on that portal's card. |
| The downloaded credential file will not open | The Security Check password was mistyped or forgotten. | Download again with a new password - this resets the credentials, so update the connector config afterwards. |
| A second download broke a working connector | Every download resets the user's password. | Use the newest credential file and password in the connector config. |
