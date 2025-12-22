# Silent Grant Tracker: Powering Financial Transparency with FHE

Silent Grant Tracker is a cutting-edge solution designed to meticulously track the financial expenditures of grant recipients. By leveraging **Zama's Fully Homomorphic Encryption technology**, it ensures that fiscal data remains confidential and compliant while providing necessary transparency and accountability within decentralized organizations and governance structures.

## Identifying the Challenge

In today's rapidly evolving digital landscape, organizations face significant hurdles in managing grant allocations and ensuring that funds are utilized according to the proposed budgets. The challenge lies in tracking financial expenditures without compromising sensitive data, thwarting audits, and maintaining compliance with privacy regulations. These issues can lead to mismanagement of funds, lack of trust among stakeholders, and inefficient resource allocation.

## Zama's FHE Solution

Silent Grant Tracker tackles the above challenges using **Zama's open-source libraries**, specifically by utilizing the power of **Concrete** and the **zama-fhe SDK**. Through Fully Homomorphic Encryption, this project enables secure computations on encrypted data while preserving privacy. This means financial data can be analyzed and validated without ever exposing the underlying information, ensuring both confidentiality and compliance with rigorous privacy standards.

Here’s how it works:

- **Cryptographic Flow Classification**: Expenditures can be categorized and analyzed in encrypted form.
- **Budget Homomorphic Comparison**: It ensures that spending aligns with pre-approved budgets while maintaining data privacy.
- **Privacy-Compliant Reporting**: Generate reports that comply with privacy regulations without revealing sensitive details.
- **Anonymous Funding Execution**: Grants can be disbursed securely without revealing the identities of recipients.

## Core Functionalities

Silent Grant Tracker comes with several key features that enhance its functionality:

- **Encrypted Expenditure Classification**: Automatically categorize financial transactions using advanced cryptographic techniques.
- **Real-time Budget Comparisons**: Continuously validate grant spending against allocated budgets while preserving confidentiality.
- **Compliance Reporting**: Generate detailed reports that adhere to regulatory standards while keeping sensitive information secure.
- **Anonymous Grant Distribution**: Maintain recipient anonymity during the grant execution process.

## Technology Stack

Silent Grant Tracker employs a robust technology stack, including:

- **Zama FHE SDK**: The core component for implementing secure and private computations.
- **Solidity**: For developing smart contracts within the Ethereum ecosystem.
- **Node.js**: For managing server-side logic and dependencies.
- **Hardhat**: For development and testing of Ethereum applications.

## Directory Structure

Here’s a glimpse into the structure of the Silent Grant Tracker project:
SilentGrantTracker/
│
├── contract/
│   └── GrantFlow_Audit.sol
│
├── src/
│   ├── index.js
│   ├── budgetComparison.js
│   └── expenditureClassification.js
│
├── tests/
│   └── GrantFlow_Audit.test.js
│
├── package.json
└── README.md

## Installation Instructions

To get started with Silent Grant Tracker, ensure that you have the following prerequisites installed on your machine:

- **Node.js** (version 14 or above)
- **Hardhat** (for compiling and testing smart contracts)

### Setup

1. **Download the project files** and navigate to the project directory.
2. Run the following command to install the necessary dependencies:bash
   npm install

This will fetch all required libraries, including the Zama FHE libraries necessary for the functionalities of Sensitive Grant Tracker.

## Building and Running the Project

Once you have set up the project, you can compile and run it using the following commands:

### Compile Smart Contractsbash
npx hardhat compile

### Run Tests

Ensure your smart contracts are working as intended by running:bash
npx hardhat test

### Start the Server

To start the application and run it locally:bash
node src/index.js

## Example Code Snippet

Here’s a brief code snippet demonstrating the core functionality of expenditure classification:javascript
const { classifyExpenditure } = require('./expenditureClassification');

const expenditures = [
    { id: 1, amount: 5000, type: 'Research' },
    { id: 2, amount: 3000, type: 'Development' },
];

expenditures.forEach(exp => {
    const classified = classifyExpenditure(exp);
    console.log(`Expenditure ID: ${classified.id}, Classified Type: ${classified.type}`);
});

This snippet shows how expenditures can be processed, classified, and displayed. The underlying computations happen on encrypted data due to Zama's FHE integration.

## Acknowledgements

### Powered by Zama

We would like to extend our heartfelt gratitude to the Zama team for their pioneering work in Fully Homomorphic Encryption and the innovative open-source tools that have made it possible to create confidential blockchain applications like Silent Grant Tracker. Your contributions to the field are invaluable, and we hope to continue building upon your legacy of privacy-preserving technology.

---
Silent Grant Tracker aims to promote financial transparency and accountability within grant management while safeguarding privacy. Join us in the journey towards more secure and transparent governance processes.