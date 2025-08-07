# NestJS Backend Boilerplate

A production-ready NestJS backend template with authentication, database management, comprehensive API documentation, and Docker-based deployment.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Docker Desktop

### Get Started in 3 Steps

1. **Clone and install**
   ```bash
   git clone <repository-url>
   cd nestjs-backend-boilerplate
   npm install
   ```

2. **Start development**
   ```bash
   npm run docker:start:dev
   ```

3. **Access your app**
   - **API**: http://localhost:3000
   - **API Docs**: http://localhost:3000/docs
   - **Redis Commander**: http://localhost:8081

That's it! Your development environment is ready with hot reloading.

## 📚 Documentation

### Essential Guides
- **[Development Guide](docs/DEVELOPMENT.md)** - Complete development workflow, adding features, database operations
- **[Deployment Guide](docs/DEPLOYMENT.md)** - Production deployment and Docker setup

### Reference Guides
- **[Coding Conventions](docs/CONVENTION.md)** - Code standards and file structure
- **[Module Structure](docs/MODULE_STRUCTURE_GUIDE.md)** - Architecture patterns and module organization

### Documentation Index
- **[Documentation Index](docs/README.md)** - Quick navigation and reading guide

## 🛠️ Available Commands

```bash
# Development
npm run docker:start:dev    # Start development environment
npm run docker:stop:dev     # Stop development environment
npm run docker:logs:dev     # View logs
npm run start:dev          # Start without Docker

# Database
npm run db:run             # Run migrations
npm run db:generate        # Generate new migration
npm run db:revert          # Revert last migration

# Testing
npm run test               # Run unit tests
npm run test:e2e           # Run E2E tests

# Code Quality
npm run lint               # Lint and fix code
npm run format             # Format code
```

## 🏗️ Project Structure

```
src/
├── modules/               # Feature modules
│   ├── auth/             # Authentication
│   ├── users/            # User management
│   ├── queue/            # Background jobs
│   └── repositories/     # Database repositories
├── shared/               # Shared utilities
│   ├── base/             # Base classes
│   ├── configs/          # Configuration
│   ├── dto/              # Shared DTOs
│   └── errors/           # Error handling
└── database/             # Migrations and seeds
```

## 🛡️ Features

- ✅ **Authentication** - JWT-based auth with role-based access
- ✅ **Database** - PostgreSQL with TypeORM and migrations
- ✅ **Queue System** - Redis-based background job processing
- ✅ **API Documentation** - Swagger/OpenAPI with examples
- ✅ **Docker Support** - Development and production containers
- ✅ **Testing** - Unit and E2E test setup
- ✅ **Code Quality** - ESLint, Prettier, and Git hooks
- ✅ **Error Handling** - Centralized error management
- ✅ **Logging** - Structured logging with context

## 🔧 Tech Stack

- **Framework**: NestJS with TypeScript
- **Database**: PostgreSQL with TypeORM
- **Cache/Queue**: Redis with BullMQ
- **Authentication**: JWT with Passport
- **Documentation**: Swagger/OpenAPI
- **Testing**: Jest with Supertest
- **Containerization**: Docker with Docker Compose

## 📖 Next Steps

1. **Read the [Development Guide](docs/DEVELOPMENT.md)** for detailed workflows
2. **Check [Coding Conventions](docs/CONVENTION.md)** for code standards
3. **Explore [Module Structure](docs/MODULE_STRUCTURE_GUIDE.md)** for architecture patterns
4. **Review [Deployment Guide](docs/DEPLOYMENT.md)** for production setup
5. **Use [Documentation Index](docs/README.md)** for quick navigation

## 🤝 Contributing

1. Follow the coding conventions in `docs/CONVENTION.md`
2. Write tests for new features
3. Update documentation as needed
4. Use conventional commit messages

## 📄 License

This project is licensed under the MIT License.
