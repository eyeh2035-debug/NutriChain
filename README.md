# 🌾 NutriChain: Decentralized Nutrient Tracking for Fortified Foods

Welcome to NutriChain, a blockchain-powered solution for transparent and tamper-proof tracking of nutrients in fortified foods! Built on the Stacks blockchain using Clarity smart contracts, this project addresses real-world challenges in global food security, such as ensuring the integrity of nutrient fortification programs, preventing fraud in supply chains, and combating malnutrition by verifying that essential vitamins and minerals (like iron, vitamin A, and iodine) reach consumers as intended. Governments, NGOs, manufacturers, and consumers can all benefit from immutable records that promote accountability and trust in fortified food distribution.

## ✨ Features

🔍 Register and track food batches with detailed nutrient profiles  
📊 Immutable logging of supply chain events (e.g., manufacturing, distribution, testing)  
✅ Real-time verification of nutrient content against standards  
🚨 Alerts for discrepancies or tampering attempts  
👥 Role-based access for stakeholders (manufacturers, inspectors, distributors)  
💰 Incentive mechanisms via tokens for compliant participants  
📈 Analytics for compliance reporting and auditing  
🌐 Integration potential with off-chain oracles for lab test data  

## 🛠 How It Works

NutriChain uses a network of 8 interconnected Clarity smart contracts to handle different aspects of nutrient tracking. This modular design ensures scalability, security, and separation of concerns. Here's a high-level overview:

### Smart Contracts Overview
1. **UserRegistry.clar**: Manages user registration and roles (e.g., manufacturer, distributor, inspector). Users must register with their principal and role to interact with the system.
2. **BatchRegistry.clar**: Allows manufacturers to register new fortified food batches, including initial nutrient data (e.g., vitamin levels via a hash of lab reports).
3. **NutrientTracker.clar**: Tracks updates to nutrient profiles as batches move through the supply chain. Each event (e.g., transfer or testing) appends immutable data.
4. **OwnershipTransfer.clar**: Handles secure transfer of batch ownership between stakeholders, ensuring only authorized parties can update records.
5. **VerificationContract.clar**: Provides functions to verify batch integrity, comparing current nutrient data against registered standards and historical logs.
6. **AuditLog.clar**: Logs all actions across the system for auditing, with timestamped entries that can't be altered.
7. **ComplianceChecker.clar**: Checks batches against predefined nutrient standards (e.g., WHO guidelines) and flags non-compliance.
8. **IncentiveToken.clar**: Issues fungible tokens (e.g., SIP-010 compliant) to reward compliant users, such as bonuses for verified deliveries.

**For Manufacturers**  
- Register as a user via `UserRegistry` (call `register-user` with your role).  
- Create a batch in `BatchRegistry` (call `register-batch` with batch ID, nutrient hash, and description).  
- Update nutrient data during production using `NutrientTracker` (call `update-nutrient-event`).  

**For Distributors/Inspectors**  
- Transfer ownership via `OwnershipTransfer` (call `transfer-ownership` with batch ID and new owner).  
- Verify compliance with `VerificationContract` (call `verify-batch` to check against standards).  
- Log inspections in `AuditLog` for transparency.  

**For Verifiers/Consumers**  
- Query batch details using `NutrientTracker` (call `get-batch-details`).  
- Use `ComplianceChecker` to confirm if a batch meets nutrient requirements (call `check-compliance`).  

That's it! All data is stored immutably on the Stacks blockchain, ensuring no single entity can manipulate records. For external inputs (e.g., lab results), integrate with oracles via off-chain adapters.

## 🚀 Getting Started

1. Set up a Stacks development environment (e.g., Clarinet).  
2. Deploy the contracts in order: Start with `UserRegistry`, then link dependencies.  
3. Test interactions using Clarinet's console or a frontend dApp.  

This project empowers decentralized governance in food fortification, reducing waste and ensuring nutrients reach vulnerable populations. Let's build a healthier world! 🌍