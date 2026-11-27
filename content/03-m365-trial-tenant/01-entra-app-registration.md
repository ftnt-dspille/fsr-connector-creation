---
title: "Entra app registration"
linkTitle: "Entra app registration"
weight: 10
description: "Check the shared fortisoar-lab app registration: its client secret, its Graph API permissions and admin consent."
---

This page checks the `fortisoar-lab` app registration in the Microsoft Entra admin center. Every Microsoft connector config in the lab reuses this app, so its secret and permissions have to be in place before any connector call succeeds.

## 1. Open the app registration

1. Sign in to the **Microsoft Entra admin center** as the tenant administrator.
2. Go to **Entra ID** > **App registrations**.
3. Select the **All applications** tab. The **Owned applications** tab can be empty even for an app you created, so do not rely on it.
4. Search for `fortisoar-lab` and select it.

On the overview, the **Application (client) ID** is the value your connector configs use as the client id. Copy it into your connector configuration. It is not a secret, but do not post it in a public issue.

## 2. Check the client secret

1. In the app's left menu, select **Certificates & secrets**.
2. Select the **Client secrets** tab. You should see one secret with a description and an expiry date.

The secret **value** is shown only once, when you create it. Copy it into your local environment file at that moment. If you lose it, create a new secret and update your configs. Do not take a screenshot of this list while a secret value is visible.

## 3. Check the API permissions and admin consent

1. In the app's left menu, select **API permissions**.
2. Read the **Configured permissions** list. Each Microsoft Graph application permission the connectors need should show **Granted for** your tenant in the **Status** column.
3. If a permission shows **Not granted for** your tenant, select **Grant admin consent for** your tenant and confirm the dialog.

You are done when every permission the connectors need shows **Granted for** your tenant.

{{% notice note %}}
Admin consent can complete silently: the blade may refresh with no confirmation dialog at all. Re-open the page and read the status column. Do not treat the button click as proof.
{{% /notice %}}

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| The **Owned applications** tab is empty | The app was created without an owner attached. | Select **All applications** and search for the app. |
| A permission shows **Not granted for** your tenant | Admin consent was not given for that permission. | Select **Grant admin consent for** your tenant. |
