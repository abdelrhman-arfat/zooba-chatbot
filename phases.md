# BoardUI Sync & Implementation Phases

This document tracks the synchronization status of BoardUI **Blocks**, **Agentic / LLM Components**, **Charts**, and **Templates** in this codebase (`app/boardui/*` and `components/*`).

---

## Phase 1: Agentic, LLM & Chat Reusable Components

| Item | Slug | Status | Local Path / Route |
| :--- | :--- | :--- | :--- |
| **Chat Starter** | `agent-chat` | Synced | `components/application/agent-chat/agent-chat.tsx` (`/boardui`) |
| **Agent Thinking** | `agent-thinking` | Synced | `components/application/agent-thinking/agent-thinking.tsx` |
| **Agent Log** | `agent-log` | Synced | `components/application/agent-log/agent-log.tsx` |
| **Composer Loader** | `composer-loader` | Synced | `components/application/composer-loader/composer-loader.tsx` |
| **Agent Progress** | `agent-progress` | Synced | `components/application/agent-progress/agent-progress.tsx` |
| **Task List** | `task-list` | Synced | `components/application/task-list/task-list.tsx` |
| **Model & Provider Picker** | `composer` | Synced | `components/application/agent-chat/model-catalog.tsx` + `agent-composer.tsx` |
| **Multi-Agent Chat** | `multi-agent-chat` | Synced | `components/custom/agent/multi-agent-chat.tsx` (`/boardui/agent`) |
| **Agent Limits** | `agent-limits-card` | Synced | `components/custom/agent/agent-limits-card.tsx` (`/boardui/agent`) |
| **Questionnaire** | `questionnaire` | Synced | `components/application/questionnaire/questionnaire.tsx` (`/boardui`, `/boardui/agent`) |
| **Default Logo Handler** | `logo` | Synced | `components/foundations/brand/logo.tsx` |
| **Web Search** | `web-search` | Synced | `components/custom/agent/agent-web-search-card.tsx` (`/boardui/agent`) |
| **Agent Creator** | `agent-creator` | Partial | `components/custom/agent/sub-agents-panel.tsx` (avatar editor pending) |

---

## Phase 2: Workspace, Projects & Team Templates

| Item | Slug | Status | Local Path / Route |
| :--- | :--- | :--- | :--- |
| **Project Board** | `project-board` | Synced | `components/application/kanban/kanban-board.tsx` + `components/custom/projects/project-kanban-board.tsx` (`/boardui/projects`) |
| **Team Members** | `team-members` | Synced | `components/custom/team/team-management.tsx` (`/boardui/team`) |
| **Files Manager** | `files` | Synced | `components/custom/files/files-manager.tsx` (`/boardui/files`) |
| **Tables & Data Grid** | `data-table` / `data-grid` | Synced | `components/application/data-table/` + `data-grid/` (`/boardui/tables`) |
| **Billing Page** | `billing-page` | Pending | Planned under `/boardui/settings` |
| **Company Settings** | `company-settings` | Pending | Planned under `/boardui/settings` |
| **Integrations Page** | `integrations-page` | Pending | Planned under `/boardui/settings` |
| **Notification Settings** | `notification-settings` | Pending | Planned under `/boardui/settings` |
| **Account Settings** | `account-settings` | Pending | Planned under `/boardui/settings` |
| **Support Page** | `support-page` | Pending | Planned under `/boardui/settings` |

---

## Phase 3: Domain Dashboards & Profiles

| Item | Slug | Status | Local Path / Route |
| :--- | :--- | :--- | :--- |
| **Home Dashboard** | `home-dashboard` | Synced | `app/boardui/dashboard/page.tsx` (`/boardui/dashboard`) |
| **Medical Profile** | `medical-profile` | Synced | `app/boardui/medical/page.tsx` (`/boardui/medical`) |
| **Marketing Dashboard** | `marketing-dashboard` | Synced | `app/boardui/marketing/page.tsx` (`/boardui/marketing`) |
| **Finance Dashboard** | `finance-dashboard` | Pending | Planned `/boardui/finance` (Sankey, spending rings, transactions) |
| **HR Management** | `hr-management` | Pending | Planned `/boardui/hr` (Headcount KPIs, hiring pipeline, employees) |
| **AI Image Generation** | `ai-image-generation` | Pending | Planned `/boardui/image-gen` |
| **AI Profile** | `ai-profile` | Pending | Planned `/boardui/ai-profile` |

---

## Phase 4: Charts & Catalog Synchronization

| Item | Slug | Status | Local Path / Route |
| :--- | :--- | :--- | :--- |
| **Revenue & Orders Charts** | `revenue-chart-card` | Synced | `components/application/dashboard/` (`/boardui/dashboard`) |
| **Area / Bar List / Funnel / Heatmap / Line** | `area-chart-card`, etc. | Synced | `components/custom/charts/*` (`/boardui/charts`) |
| **Activity Rings / Combo / Radar / Radial / Sankey / Scatter / Stage Bars / Steps / Sleep Score** | various | Pending | Planned expansion in `/boardui/charts` |
| **Catalog Sync Indicators** | `components-catalog` | Synced | `components/application/app-shell/components-catalog.tsx` (`/boardui/components`) |
