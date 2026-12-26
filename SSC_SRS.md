
# SSC Portal
## Software Requirements Specification (SRS)

**Project Name:** SSC Portal  
**Project Type:** Student Government Information and Transparency Website  
**Target Completion:** December 30, 2026
**Status:** In Development

---

## 1. Project Overview

SSC Portal is a web-based platform designed to provide
students with accessible information about their
Supreme Student Council (SSC).

The platform will allow students to view current officers,
announcements, organizational information, projects,
project progress, and transparency documentation.

It will also provide administrative functionality
for authorized SSC officers to manage website content.

## 2. Project Objectives

- Provide accessible SSC information to students.
- Improve communication between SSC officers and students.
- Display project progress and documentation.
- Provide a channel for student suggestions.
- Maintain organizational records across school years.

## 3. Target Users

### 3.1 Students
- View SSC information.
- Read announcements.
- View projects and their progress.
- Submit suggestions.

### 3.2 SSC Officers
- Log in to the administrative panel.
- Manage announcements.
- Manage projects and documentation.
- Review student suggestions.
- Update SSC information.

## 3.3 Access and Authentication Policy

SSC Portal will implement public browsing
with restricted authenticated functionality.

### Public Access
- Visitors can browse all public website pages.
- No account is required to view announcements,
  projects, or SSC information.

### Student Authentication
- Students must log in to submit suggestions.
- Student accounts cannot modify official website content.

### Officer Authentication
- Authorized SSC officers must log in
  before accessing administrative features.
- Only authorized officers can manage website content.


## 3.4 Role-Based Access Control

The system will implement Role-Based Access Control (RBAC)
to ensure that users can only access features
authorized for their assigned roles.

### Super Admin
- Manage user accounts and permissions.
- Assign officer administrative roles.
- Manage school-year records.
- Access all administrative functions.

### Content Manager
- Create, edit, and delete announcements.
- Manage projects and project documentation.
- Manage events.
- Review and manage student suggestions.

### Student
- Browse public website content.
- Submit suggestions through an authenticated account.
- Cannot modify official website content.

## 4. Main Website Pages

1. Home
2. Announcements
3. About SSC
4. Project Dashboard
5. Suggestions Channel

## 5. Project Status Categories

- Proposal
- Subject to Approve
- Ongoing
- Done

## 6. Design Requirements

- Official SSC logo.
- Primary colors: Red, White, and Brown.
- Two-column layout.
- Responsive design for desktop and mobile.

## 7. Content Update Frequency

SSC officers are expected to update website
information and project documentation weekly.

## 8. Project Deadline

December 30, 2026

## 9. Recent Implementation Updates

- The public Suggestions page uses the shared navigation script so the mobile menu opens and exposes the site links.
- Suggestion form fields and submission are disabled by default. They become available only after a signed-in, non-anonymous student session is confirmed. Signed-out visitors see a login link in the form status message.
- The public Announcements page supports case-insensitive search across titles, categories, and content; category and academic-year filters (August 1 through July 31); newest/oldest date sorting with pinned notices first; and six results per page with updated counts and pagination.
- Officer workspace pages use a full-height layout so the slim footer stays at the bottom on short pages while longer pages remain scrollable.
