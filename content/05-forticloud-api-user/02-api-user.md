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
![fcw05-09-users-page](fcw05-09-users-page.png)

The Users page lists every user in the account scope with its **Type** (IAM user or API user), **Permission Profile** and **Status**.

## 2. Start an API user

<!-- step: fcw05-10-new-api-user -->

1. Select **Add New** > **API User**.
2. Enter an **Email** address. It receives notifications such as an upcoming credential expiry - it is not the credential itself.
3. Enter a **Description** that says what the user is for, for example `Connector workshop API user`.
4. Select the permission profile from the previous page in the **Permission Profile** dropdown.

<!-- capture: fcw05-10-new-api-user -->
![fcw05-10-new-api-user](fcw05-10-new-api-user.png)

## 3. Add the user

<!-- step: fcw05-11-api-user-added -->

1. Select **Add**. The portal creates the user and opens its details, with a success message.

<!-- capture: fcw05-11-api-user-added -->
![fcw05-11-api-user-added](fcw05-11-api-user-added.png)

If the portal shows a summary grid that asks you to confirm the user, select **Add** there too.

The **API User ID** is the UUID your connector configuration uses as its username. It is also the user's **Username/Role/ID** on the Users page. The Users page shows no email for API users.

## 4. Download the credentials

<!-- step: fcw05-12-download-credentials -->

1. Select **Download Credentials**. The **Security Check** dialog opens.

<!-- capture: fcw05-12-download-credentials -->
![fcw05-12-download-credentials](fcw05-12-download-credentials.png)

2. Enter a password that protects the credential file and select **Proceed**. A zip file named `API_Credential_<API ID>_<date>.zip` downloads to your computer.

{{% notice warning %}}
Downloading credentials resets the API user's security credentials every time: any password from an earlier download becomes invalid. Download once, store the password with the rest of the lab's environment file, and do not re-download casually.
{{% /notice %}}

## 5. Open the credential file

<!-- step: fcw05-13-open-credentials -->

1. Open the downloaded zip. It is password-protected: the password is the one you set in the Security Check dialog. It holds one text file.

<!-- capture: fcw05-13-open-credentials -->
![fcw05-13-open-credentials](fcw05-13-open-credentials.png)

The text file lists the API user's credentials, one per line: `apiId` (the API ID, which is the username), `password` (the API user's password), and a client ID for each portal (`clientId for FortiFlex Cloud` is `flexvm`). The picture above shows the file with every value redacted. Never share an unredacted credential file, and never commit one.

The Security Check password only protects the zip. The connector needs the `password` from inside the file.

{{% notice note %}}
Downloading the credentials a second time resets the user's password and invalidates the first file, so the copy on disk stops working the moment anyone re-downloads. Store the password with the lab's environment file and keep one download per user.
{{% /notice %}}

## 6. Add the credentials to FortiSOAR

The connector configuration takes the API ID as its username and the `password` from the credential file. The chapter's run adds the configuration to the lab's FortiSOAR with the scratch API user, and photographs the form and the health check. Follow the same steps with your own API user.

<!-- step: fcw05-14a-content-hub -->

1. In FortiSOAR, select **Content Hub** in the left navigation bar.

<!-- capture: fcw05-14a-content-hub -->
![fcw05-14a-content-hub](fcw05-14a-content-hub.png)

<!-- step: fcw05-14b-search-connector -->

2. Select the **Manage** tab, which lists installed content, and type `FortiFlex` in the search box. The connector must be installed first.

<!-- capture: fcw05-14b-search-connector -->
![fcw05-14b-search-connector](fcw05-14b-search-connector.png)

<!-- step: fcw05-14-soar-connector -->

3. Select the **Fortinet FortiFlex** card to open the connector.

<!-- capture: fcw05-14-soar-connector -->
![fcw05-14-soar-connector](fcw05-14-soar-connector.png)

4. On the **Configurations** tab, select **Add New Configuration**.

<!-- step: fcw05-15-soar-config -->

5. Fill the configuration: a **Configuration Name**, the **Server URL** (`https://support.fortinet.com`), the **Username** (the API ID from the credential file), and the **Client ID** (`flexvm`). Enter the `password` from the credential file in the **Password** field (not the Security Check password).

<!-- capture: fcw05-15-soar-config -->
![fcw05-15-soar-config](fcw05-15-soar-config.png)

6. Select **Save**. The connector runs a health check against FortiFlex with the new credentials.

<!-- step: fcw05-16-soar-health -->

<!-- capture: fcw05-16-soar-health -->
![fcw05-16-soar-health](fcw05-16-soar-health.png)

A passing health check is the proof the whole chain works: the permission profile grants the portal, the API user carries it, and its credentials authenticate.

## 7. Wire the credentials into your connector configs

The credential file and the portal each connector talks to map into the two FortiCloud connectors like this:

| Connector config field | Value | Source |
|---|---|---|
| FortiFlex **Username** | the API user's ID | the API User ID on the user's details (and the credential file) |
| FortiFlex **Password** | the credential-file password | set in the Security Check dialog |
| FortiFlex **Client ID** | `flexvm` | the FortiFlex API guide's token request |
| Asset Management **API ID** | the API user's ID (UUID) | the API User ID on the user's details |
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
