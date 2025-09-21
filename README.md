# Synapse - Learn-to-Earn Platform

This document provides a complete guide to setting up and running the Synapse application, including the Supabase backend and the React frontend with Sui ZK Login and wallet integration for **Sui Mainnet**.

## Table of Contents

1.  [Features](#features)
2.  [Tech Stack](#tech-stack)
3.  [Prerequisites](#prerequisites)
4.  [Smart Contract Deployment (Sui Mainnet)](#smart-contract-deployment-sui-mainnet)
5.  [Backend Setup (Supabase)](#backend-setup-supabase)
6.  [ZK Login Setup (Google Cloud)](#zk-login-setup-google-cloud)
7.  [Frontend Setup](#frontend-setup)

---

## Features

-   **Learn-to-Earn**: Complete courses to earn off-chain `$SYN` tokens.
-   **Tap-to-Earn**: A daily mini-game to earn micro-rewards.
-   **On-Chain Redemption**: Securely redeem `$SYN` for SUI on Mainnet.
-   **Real-Time Leaderboard**: See top learners update live.
-   **Sui Wallet Integration**: Connect your Sui wallet to redeem rewards.
-   **ZK Login**: Secure, passwordless login using your Google account.

## Tech Stack

-   **Frontend**: React, TypeScript, Tailwind CSS
-   **Backend**: Supabase (Postgres, Auth, Edge Functions)
-   **Blockchain**: Sui (Mainnet)
-   **Authentication**: `@mysten/zklogin`, `@mysten/dapp-kit`

## Prerequisites

-   Node.js and npm (or yarn/pnpm)
-   [Sui CLI](https://docs.sui.io/guides/developer/getting-started/sui-install)
-   A Supabase account ([supabase.com](https://supabase.com))
-   A Google Cloud account ([cloud.google.com](https://cloud.google.com))
-   Sui Wallet browser extension with some SUI for gas fees.

---

## Smart Contract Deployment (Sui Mainnet)

Follow the instructions in `DEPLOYMENT.md` to compile, publish, and initialize your smart contract on the Sui Mainnet. After deployment, you will have three crucial object IDs that you will need for your `.env` file:
-   Package ID
-   Treasury ID
-   VoucherRegistry ID

---

## Backend Setup (Supabase)

### Step 1: Create a Supabase Project

1.  Go to your [Supabase Dashboard](https://app.supabase.com/) and create a new project.
2.  Navigate to **Project Settings > API**. You will need the **Project URL** and the **`anon` public key**.

### Step 2: Set up Database

1.  In your Supabase project, go to the **SQL Editor**.
2.  Click **+ New query**.
3.  Copy the entire content from `supabase/setup.sql` and paste it into the editor.
4.  Click **Run**. This will create all necessary tables, RLS policies, and RPC functions.

### Step 3: Set Backend Signing Key

The backend needs a private key to sign redemption vouchers.

1.  Generate a new Sui keypair using the Sui CLI: `sui keytool generate`. This will output a new address and a 32-byte private key encoded in Base64.
2.  **Copy the Base64 private key.**
3.  In your Supabase project, go to **Project Settings > Edge Functions**.
4.  Click **+ Add new secret**.
5.  For the **Name**, enter `BACKEND_SIGNING_KEY`.
6.  For the **Value**, paste the **Base64 private key** you copied.
7.  Click **Create Secret**.

### Step 4: Deploy Edge Functions

You will need the [Supabase CLI](https://supabase.com/docs/guides/cli) for this step.

1.  Log in to the CLI: `supabase login`.
2.  Link your project: `supabase link --project-ref <YOUR_PROJECT_ID>`.
3.  Deploy the functions: `supabase functions deploy`. This will deploy the `complete-course`, `tap`, and `create-redeem-voucher` functions.

---

## ZK Login Setup (Google Cloud)

Follow the ZK Login setup steps from the old `README.md` to create a Google Cloud Project and get your OAuth Client ID. The process remains the same.

---

## Frontend Setup

### Step 1: Install Dependencies

Open a terminal in the project directory and run: `npm install`

### Step 2: Create Environment File

1.  Create a new file named `.env` in the root of the project.
2.  Copy the contents of `.env.example` into your new `.env` file.
3.  Fill in all the values, including your Supabase URL/key, Google Client ID, and the **Sui mainnet object IDs** from the smart contract deployment step.

### Step 3: Run the Application

Now you can start the development server:

```bash
npm run dev
```

The application should now be running locally, connected to your Supabase backend, and fully configured for real ZK Login and on-chain redemptions on Sui Mainnet.