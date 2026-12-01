---
title: "FortiCloud API user"
linkTitle: "5. FortiCloud API user"
description: "Create the FortiCloud IAM permission profile and API user that the FortiFlex and FortiCloud Asset Management connectors authenticate with."
weight: 50
---

The FortiCloud connectors do not sign in as your own account. The `FortiFlex` connector and the `FortiCloud Asset Management` connector authenticate with an **API user** created in the FortiCloud **Identity & Access Management (IAM)** portal, and every API user needs a **permission profile** that says which portals it may touch. This chapter creates the two pieces in the order the IAM guide requires them:

1. [Permission profile]({{< relref "01-permission-profile" >}}): the profile that grants the FortiFlex and Asset Management portals.
2. [API user]({{< relref "02-api-user" >}}): the user that carries the profile, and the credential file its connector config consumes.

You need a FortiCloud account that can open the IAM portal for the account (the account administrator can always do this).

{{% notice note %}}
The pictures in this chapter come from the chapter's docubot spec, which creates a scratch profile and API user and deletes both when the run ends. Follow the steps with your own names - the actions are identical, only the names differ.
{{% /notice %}}
