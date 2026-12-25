# Ashkan Academy

### AI-Powered Learning Management System | SaaS | Adaptive Learning | EdTech

Ashkan Academy is a modern, AI-powered Learning Management System (LMS) designed to make digital education more personalized, engaging, and accessible.

The platform brings together course management, interactive learning, AI-assisted tutoring, adaptive learning paths, learner analytics, multilingual experiences, and offline learning capabilities in one integrated application.

Built as a full-stack SaaS application, Ashkan Academy demonstrates practical software engineering across frontend development, backend API design, database management, authentication, payment integration, background processing, and AI-powered learning workflows.

---

## Product Highlights

- **AI-Assisted Learning:** AI-powered tutoring, lesson explanations, summaries, and learning assistance.
- **Adaptive Learning Paths:** Personalized study plans informed by learner activity and assessment results.
- **Course Management:** Structured courses, lessons, video content, and learning progress tracking.
- **Language Learning:** Multilingual practice, language assessments, and indicative CEFR-oriented learning paths.
- **Learning Analytics:** Progress insights, engagement indicators, and personalized learning recommendations.
- **Offline Learning:** Service-worker-based offline capabilities, media downloads, and synchronization workflows.
- **SaaS Architecture:** Tenant-aware application design and role-based access patterns.
- **Payments:** Payment integration workflows for supported providers.
- **Bilingual Experience:** Persian and English interface support, including RTL and LTR layouts.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | JavaScript, Vite, HTML, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | SQLite, better-sqlite3 |
| AI | OpenAI API integration |
| Offline capabilities | Service Workers, Cache Storage, IndexedDB |
| Authentication | JWT-based authentication |
| Payments | Stripe and Mollie integration |
| Development | npm, Node.js |

## Engineering Focus

The project emphasizes:

- Modular and maintainable application code
- Secure server-side handling of secrets and integrations
- Authentication and authorization
- Tenant-aware data access
- Database migrations and data integrity
- API health checks and structured logging
- Offline-first user experiences
- Automated tests and runtime validation
- Responsive and accessible user interfaces

## Architecture Overview

Ashkan Academy follows a full-stack architecture:

1. **Frontend:** A Vite-powered web application providing the learner and administration experiences.
2. **Backend API:** An Express.js application responsible for authentication, business logic, integrations, and data access.
3. **Database:** SQLite for persistent application data.
4. **AI Services:** Server-side integration with AI capabilities for learning assistance.
5. **Offline Layer:** Browser storage and service-worker functionality for selected learning experiences.

## Getting Started

### Prerequisites

- Node.js **26.15.0** (project development target)
- npm
- Windows, macOS, or Linux

### Installation

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/ashkan-academy.git
cd ashkan-academy
```

Install dependencies:

```bash
npm install
```

Configure environment variables using the project's environment configuration template. At minimum, configure a persistent `JWT_SECRET` of at least 32 characters. Add optional AI and payment credentials only when enabling those integrations.

Run the runtime checks:

```bash
npm run doctor
```

Start the development environment:

```bash
npm run dev
```

The development frontend is normally available at:

```text
http://localhost:5173
```

The API is normally available at:

```text
http://127.0.0.1:3001
```

> Use the environment template and project scripts as the source of truth for configuration. Never commit `.env` files, API keys, payment credentials, or production secrets.

## Testing

Run the automated test suite:

```bash
npm test
```

Run the project's static and runtime checks:

```bash
npm run check
npm run doctor
```

Build the frontend:

```bash
npm run build
```

## Security Notes

- Keep all secrets in environment variables.
- Never expose private API keys in frontend code.
- Use a strong, persistent JWT secret.
- Protect authenticated routes and tenant-specific resources.
- Back up the database before applying schema changes.
- Review payment and authentication settings before production deployment.

## Project Status

Ashkan Academy is under active development. Features are delivered incrementally, with ongoing work focused on reliability, maintainability, security, testing, and user experience.

Some integrations and deployment configurations may require environment-specific credentials and setup.

## Roadmap

- Further improve production observability and operational tooling.
- Expand automated integration and end-to-end testing.
- Improve offline synchronization and cross-device learning continuity.
- Enhance accessibility and multilingual user experience.
- Continue strengthening security and deployment workflows.

## Why This Project?

Ashkan Academy is a hands-on demonstration of building a feature-rich SaaS product, combining modern web development, backend engineering, AI integration, data management, and user-centered product design.

It reflects an engineering approach focused on solving practical problems, building maintainable systems, and continuously improving software quality.

---

**Built with a focus on practical software engineering and better digital learning.**

**Project:** Ashkan Academy  
**Category:** EdTech · SaaS · AI · LMS
