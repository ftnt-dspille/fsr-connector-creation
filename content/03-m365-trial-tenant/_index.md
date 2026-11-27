---
title: "M365 trial tenant setup"
linkTitle: "3. M365 trial tenant"
description: "Set up the Microsoft 365 trial tenant that the Microsoft connectors use: the shared app registration and the SharePoint sharing settings."
weight: 30
---

The Microsoft connectors call Microsoft Graph as one application, and the SharePoint connector needs the organisation to allow external sharing. This chapter covers the two settings you check or make in the admin portals. Each page is a plane:

1. [Entra app registration]({{< relref "01-entra-app-registration" >}}): the shared `fortisoar-lab` app, its client secret, its Graph API permissions and admin consent.
2. [SharePoint sharing]({{< relref "02-sharepoint-admin-sharing" >}}): the SharePoint admin center settings that decide whether the `SOAR Lab` site accepts external sharing.

You need the Global Administrator role on the trial tenant for both planes.
