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
![fcw05-01-open-iam](fcw05-01-open-iam.png)

The IAM portal opens with its left-hand navigation menu: **Permission Profiles**, **Users**, **User Groups** and more.

## 2. Open Permission Profiles

<!-- step: fcw05-02-permission-profiles -->

1. Select **Permission Profiles** in the left-hand navigation menu.

<!-- capture: fcw05-02-permission-profiles -->
![fcw05-02-permission-profiles](fcw05-02-permission-profiles.png)

The list shows one profile to start with: **SysAdmin**, the default profile that grants full access to the Asset Management portal, the IAM portal and FortiCare. It cannot be edited, disabled or deleted.

## 3. Start a new profile

<!-- step: fcw05-03-new-profile -->

1. Select **Add New**. The **New Portal Permission Profiles** page opens.

<!-- capture: fcw05-03-new-profile -->
![fcw05-03-new-profile](fcw05-03-new-profile.png)

{{% notice note %}}
The profile type is locked once the profile is saved. Decide the shape before you save, not after.
{{% /notice %}}

## 4. Name and describe the profile

<!-- step: fcw05-04-profile-details -->

1. Enter a **Permission Profile Name** that says what the user is for, for example `Connector Automation`.
2. Leave **Status** on **Active**.
3. Enter a **Description** of what the profile grants.

<!-- capture: fcw05-04-profile-details -->
![fcw05-04-profile-details](fcw05-04-profile-details.png)

## 5. Add the portals

<!-- step: fcw05-05-add-portals -->

1. Select **Add Portal**. A list of the account's portals opens.
2. Select **FortiFlex** and **Asset Management**.
3. Confirm with **Add**. Each portal appears as a card on the form, with no access granted yet.

<!-- capture: fcw05-05-add-portals -->
![fcw05-05-add-portals](fcw05-05-add-portals.png)

<!-- capture: fcw05-05-add-portals-cards -->
![fcw05-05-add-portals-cards](fcw05-05-add-portals-cards.png)

{{% notice note %}}
A portal you leave out of the profile is **undefined**, not denied: it may still be reachable from the Services menu where the portal itself allows open access. To deny a portal, add it and grant it nothing.
{{% /notice %}}

## 6. Grant FortiFlex access

<!-- step: fcw05-06-fortiflex-access -->

Every portal you add starts with no access. Set the grant on each card.

1. On the **FortiFlex** card, turn on the **Access** switch.
2. Under **Access Type**, select **Read/Write**.

<!-- capture: fcw05-06-fortiflex-access -->
![fcw05-06-fortiflex-access](fcw05-06-fortiflex-access.png)

The FortiFlex API guide says calls that create or change data need read and write permissions or above. The API user inherits the grant on this card.

## 7. Grant Asset Management access

<!-- step: fcw05-07-asset-access -->

The **Asset Management** card lists the portal's resources, with one column each for **Read Only**, **Read/Write** and **No Access**. Every resource starts at **No Access**.

1. In the top row of the card, select the **Read/Write** column. Every resource below it switches to Read/Write.
2. On the **Renewal Notice** row, select **No Access**. API users cannot receive renewal notifications, so FortiCloud refuses to create the API user if its profile grants this resource.

<!-- capture: fcw05-07-asset-access -->
![fcw05-07-asset-access](fcw05-07-asset-access.png)

The asset-management connector's API user needs this for registration and asset operations.

## 8. Save the profile

<!-- step: fcw05-08-profile-saved -->

1. Select **Submit**. The profile is now available to assign to users.

<!-- capture: fcw05-08-profile-saved -->
![fcw05-08-profile-saved](fcw05-08-profile-saved.png)

The new profile sits in the Permission Profiles list under **SysAdmin**. The next page assigns it to an API user.
