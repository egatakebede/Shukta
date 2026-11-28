# Shukta (ሹክሹክታ)
**A Privacy-Conscious, Consent-Based Support and Referral Platform for Women in Ethiopia.**

## 📖 Project Overview
Women in Ethiopia face significant barriers to reporting abuse, including fear of retaliation, lack of evidence preservation, and not knowing where to turn. Existing tools often ignore online abuse and lack safe, consent-based referral mechanisms.

**Shukta** solves this by providing a multi-channel reporting system (Web, USSD, Telegram) that ensures women remain in complete control of their data. 

## 🏗️ Architecture
This is a monorepo containing:
*   `frontend/`: React + Vite (The Web App and Provider Dashboard)
*   `backend/`: Laravel (Legacy prototype for USSD/Telegram simulation)
*   `database/`: Supabase PostgreSQL schema and RPC functions

### The Stack
*   **Frontend:** React, Vite, Tailwind CSS
*   **Database & Auth:** Supabase (PostgreSQL)
*   **Security:** PostgreSQL Row Level Security (RLS) and custom RPC functions.
*   **Email:** Resend SMTP integration.

## 🛡️ Core Features & Security
1.  **Capacity-Aware Referral:** The `get_available_providers()` API checks real-time NGO capacity, ensuring women are not referred to full shelters or clinics.
2.  **Consent Logging:** The `consents` table legally tracks exactly what the woman agreed to share (e.g., her phone number, description).
3.  **Immutable Audit Logs:** If an NGO reveals a survivor's contact info, the `reveal_case_contact()` database function automatically logs the worker's ID for accountability.
4.  **Row Level Security (RLS):** NGOs can only query reports explicitly assigned to their specific `organization_id`. Even database admins cannot accidentally view unassigned cases.
5.  **Multi-Channel Ingestion:** Supports web submissions, simulated USSD (`submit_external_report`), and Telegram.

## 🚀 Quick Start (Local Development)
*(Instructions for the team)*
1. Clone the repo: `git clone https://github.com/egatakebede/Shukta.git`
2. Navigate to frontend: `cd frontend`
3. Install dependencies: `npm install`
4. Set up `.env.local` with Supabase keys.
5. Run the app: `npm run dev`
