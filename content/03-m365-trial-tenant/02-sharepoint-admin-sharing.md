---
title: "SharePoint sharing"
linkTitle: "SharePoint sharing"
weight: 20
description: "Check the SharePoint admin center sharing settings that let the SOAR Lab site share files externally."
---

This page checks the sharing settings in the SharePoint admin center. The SharePoint connector can only exercise external sharing when the organisation and the `SOAR Lab` site both allow it. Sharing is limited at two levels, and a site can never be more permissive than the organisation.

Open the admin center at `https://<tenant>-admin.sharepoint.com`, where `<tenant>` is your tenant's name (the part before `.onmicrosoft.com`).

## 1. Check the site's external sharing

1. Go to **Sites** > **Active sites**.
2. Select **SOAR Lab** in the list. The site's details panel opens.
3. Select the **Settings** tab.
4. Read **External file sharing**. It should read **Anyone**.

Leave this value alone when it already reads **Anyone**. This page only checks it.

## 2. Check the organisation's sharing policy

1. Go to **Policies** > **Sharing**.
2. Under **External sharing**, read the slider for **SharePoint**. It should be set to **Anyone**.

The site-level setting cannot be more permissive than this policy. If the organisation is set to a stricter level, the site stays limited even when its own setting reads **Anyone**.

You are done when **SOAR Lab** shows **Anyone** on its Settings tab and the organisation's SharePoint slider is set to **Anyone**.

## Dialogs you may meet

The admin center shows two first-run items on arrival. They do not change any setting.

| Item | What to do |
|------|------------|
| **Welcome to your new home page** dialog | Press **Escape** to close it. |
| **Storage bar** teaching callout | Select **Got it**. |

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| The site shows **Anyone** but external sharing still fails | The organisation policy is stricter than the site. | Set the organisation's SharePoint slider to **Anyone**. |
