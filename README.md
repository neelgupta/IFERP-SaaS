# Conference Management System

A comprehensive web application for managing academic conferences, paper submissions, peer reviews, and registration.

## Features

- **Author Portal**: Submit papers, track status, respond to reviews
- **Reviewer Portal**: Manage invitations, submit reviews
- **Admin Dashboard**: Full conference management
- **Payment Integration**: Stripe and CCAvenue support
- **Email Notifications**: Automated emails for all stages

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: PostgreSQL with Prisma ORM
- **UI**: React, Tailwind CSS, shadcn/ui
- **Auth**: Session-based with OTP verification
- **Payments**: Stripe, CCAvenue

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+

### Installation

\`\`\`bash
# Clone repository
git clone https://github.com/your-org/conference-management-system.git
cd conference-management-system

# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with your database URL

# Setup database
npm run db:generate
npm run db:push
npm run db:seed

# Start development server
npm run dev
\`\`\`

### Demo Mode

Run without a database by not setting `DATABASE_URL`:

\`\`\`bash
npm run dev
\`\`\`

Demo credentials:
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@iferp.org | admin123 |
| Reviewer | reviewer@example.com | reviewer123 |
| Author | author@example.com | author123 |

## Documentation

- [Deployment Guide](docs/DEPLOYMENT.md)
- [Database Schema](docs/DATABASE.md)
- [Author Guide](docs/USER-GUIDE-AUTHOR.md)
- [Reviewer Guide](docs/USER-GUIDE-REVIEWER.md)
- [Admin Guide](docs/USER-GUIDE-ADMIN.md)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema to database |
| `npm run db:migrate` | Run migrations |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Open Prisma Studio |

## Environment Variables

See [.env.example](.env.example) for all available variables.

Required:
- `DATABASE_URL` - PostgreSQL connection string

## License

MIT License - see [LICENSE](LICENSE) for details.

## Support

- Issues: GitHub Issues
- Email: support@conference-system.com
