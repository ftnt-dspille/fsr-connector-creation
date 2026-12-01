---
title: "Permission profile"
linkTitle: "Permission profile"
weight: 10
description: "Create the FortiCloud IAM permission profile that grants the FortiFlex and Asset Management portals to the API user."
---

A permission profile must exist before any API user can. It decides which portals the user reaches and what the user may do there. The `SysAdmin` profile always exists as a default - this chapter creates a dedicated profile instead, so the connector user gets exactly the two portals it needs and nothing else.

## 1. Open the IAM portal

<!-- step: fcw05-01-open-iam -->

1. Sign in to **support.fortinet.com** with the FortiCloud account.
2. Open **Services** > **Identity & Access Management (IAM)**.

<!-- capture: fcw05-01-open-iam -->

The IAM portal opens with its left-hand navigation menu: **Permission Profiles**, **Users**, **User Groups** and more.

## 2. Open Permission Profiles

<!-- step: fcw05-02-permission-profiles -->

1. Select **Permission Profiles** in the left-hand navigation menu.

<!-- capture: fcw05-02-permission-profiles -->

The list shows one profile to start with: **SysAdmin**, the default profile that grants full access to the Asset Management portal, the IAM portal and FortiCare. It cannot be edited, disabled or deleted.

## 3. Start a new profile

<!-- step: fcw05-03-new-profile -->

1. Select **Add New**. The **New Portal Permission Profiles** page opens.

<!-- capture: fcw05-03-new-profile -->

{{% notice note %}}
The profile type is locked once the profile is saved. Decide the shape before you save, not after.
{{% /notice %}}

## 4. Name and describe the profile

<!-- step: fcw05-04-profile-details -->

1. Enter a **Permission Profile Name** that says what the user is for, for example `Connector Automation`.
2. Leave **Status** on **Active**.
3. Enter a **Description** of what the profile grants.

<!-- capture: fcw05-04-profile-details -->

## 5. Add the portals

<!-- step: fcw05-05-add-portals -->

1. Select **Add Portal**. A list of the account's portals opens.
2. Select **FortiFlex** and **Asset Management**.
3. Confirm with **Add**. Each portal appears as a card on the form.

<!-- capture: fcw05-05-add-portals -->

<!-- capture: fcw05-05-add-portals-cards -->

{{% notice note %}}
A portal you leave out of the profile is **undefined**, not denied: it may still be reachable from the Services menu where the portal itself allows open access. To deny a portal, add it and grant it nothing.
{{% /notice %}}

## 6. Confirm the FortiFlex grant

<!-- step: fcw05-06-fortiflex-access -->

1. The **FortiFlex** card on the form is the grant itself: this portal build gives the portal's access outright, with no per-portal level selector to set.

<!-- capture: fcw05-06-fortiflex-access -->

The FortiFlex API guide is explicit that calls which create or change data need read and write permissions or above - the portal grant carried by the profile is what the API user inherits.

## 7. Confirm the Asset Management grant

<!-- step: fcw05-07-asset-access -->

1. Confirm the **Asset Management** card is on the form the same way. This is what the asset-management connector's API user needs for registration and asset operations.

<!-- capture: fcw05-07-asset-access -->

## 8. Save the profile

<!-- step: fcw05-08-profile-saved -->

1. Select **Submit**. The profile is now available to assign to users.

<!-- capture: fcw05-08-profile-saved -->

The new profile sits in the Permission Profiles list under **SysAdmin**. The next page assigns it to an API user.
