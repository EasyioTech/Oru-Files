<<<<<<< HEAD
# Oru-Files
=======
# Oru Files

A secure, multi-tenant file management microservice for the Oru ERP suite. Built with Next.js, PostgreSQL, and Cloudflare R2 storage.

## Features

- 🔐 **Secure Authentication**: OAuth 2.0 integration with JWT-based sessions
- 📁 **Workspace-Based Organization**: Multi-workspace support with strict data isolation
- 👥 **Role-Based Access Control**: Three-tier permission system (Viewer, Editor, Admin)
- ☁️ **Cloudflare R2 Storage**: Scalable object storage with S3-compatible API
- 📊 **Storage Quotas**: Soft limit enforcement (500GB per user by default)
- 🎨 **Modern UI**: Responsive interface built with React and Tailwind CSS

## Tech Stack

- **Frontend**: React 18, Next.js 14 (App Router), Tailwind CSS
- **Backend**: Next.js API Routes, Prisma ORM
- **Database**: PostgreSQL
- **Storage**: Cloudflare R2 (S3-compatible)
- **Authentication**: OAuth 2.0 + JWT sessions
- **Language**: TypeScript

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Cloudflare R2 account (or S3-compatible storage)
- OAuth provider (or use mock for development)

### Installation

1. **Clone the repository** (or navigate to the project directory)

```bash
cd "f:\Devlopment Projects\Oru Files"
```

2. **Install dependencies**

```bash
npm install
```

3. **Configure environment variables**

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required environment variables:

- `DATABASE_URL`: PostgreSQL connection string
- `R2_ACCOUNT_ID`: Cloudflare R2 account ID
- `R2_ACCESS_KEY_ID`: R2 access key
- `R2_SECRET_ACCESS_KEY`: R2 secret access key
- `R2_BUCKET_NAME`: R2 bucket name
- `R2_PUBLIC_URL`: R2 public URL
- `OAUTH_CLIENT_ID`: OAuth client ID
- `OAUTH_CLIENT_SECRET`: OAuth client secret
- `OAUTH_REDIRECT_URI`: OAuth callback URL
- `JWT_SECRET`: Secret for JWT signing (32+ characters)
- `NEXT_PUBLIC_APP_URL`: Application base URL
- `STORAGE_QUOTA_GB`: Per-user storage limit (default: 500)

4. **Set up the database**

```bash
npx prisma generate
npx prisma migrate dev --name init
```

5. **Run the development server**

```bash
npm run dev
```

6. **Open the application**

Navigate to [http://localhost:3000](http://localhost:3000)

## Mock OAuth Setup (Development)

Since the central OAuth server is not yet live, the application uses mock OAuth endpoints:

1. The login page redirects to `OAUTH_AUTHORIZE_URL` (default: `http://localhost:auth-mock/authorize`)
2. For testing, manually navigate to the callback URL with a mock code:
   ```
   http://localhost:3000/auth/callback?code=test123
   ```
3. This will create a test user and redirect to the dashboard

**Important**: Replace the mock OAuth flow with your actual OAuth provider before deploying to production.

## Architecture

### Database Schema

- **Workspaces**: Container for files and users
- **Users**: OAuth-authenticated users
- **FileMetadata**: File information and R2 keys
- **UserWorkspaceRole**: Many-to-many relationship with roles

### Permission System

- **VIEWER**: Can view and download files
- **EDITOR**: Can upload, edit, and delete files
- **ADMIN**: Full access including user/workspace management

### File Upload Flow

1. Client requests presigned upload URL from `/api/files/upload`
2. Server validates permissions and storage quota
3. Server generates unique R2 key and presigned URL
4. Server creates file metadata record
5. Client uploads directly to R2 using presigned URL
6. File appears in workspace file list

### Security Features

- All credentials loaded from environment variables (no hardcoding)
- JWT-based session management with httpOnly cookies
- Route protection via Next.js middleware
- Workspace-level data isolation
- Role-based access control (RBAC)

## API Endpoints

### Authentication

- `POST /api/auth/logout`: Clear session cookie

### Files

- `POST /api/files/upload`: Get presigned upload URL
- `GET /api/files/download?fileId={id}`: Get presigned download URL
- `DELETE /api/files/delete?fileId={id}`: Delete file
- `GET /api/files/list?workspaceId={id}`: List workspace files

## Development Workflow

### Database Changes

After modifying `prisma/schema.prisma`:

```bash
npx prisma migrate dev --name <migration_name>
npx prisma generate
```

### Viewing Database

```bash
npx prisma studio
```

### Building for Production

```bash
npm run build
npm run start
```

## Environment Variable Validation

The application validates all required environment variables at startup using Zod schemas (`lib/env.ts`). If any required variables are missing, the application will fail to start with a clear error message.

## Deployment Considerations

1. **Replace Mock OAuth**: Implement real OAuth flow with your identity provider
2. **Database Migration**: Set up production PostgreSQL database
3. **R2 Configuration**: Create production R2 bucket with appropriate CORS settings
4. **Environment Variables**: Configure all production environment variables
5. **Storage Quotas**: Consider implementing hard limits at the R2 bucket level
6. **Monitoring**: Add logging and error tracking (e.g., Sentry)

## Project Structure

```
.
├── app/
│   ├── api/              # API routes
│   │   ├── auth/         # Authentication endpoints
│   │   └── files/        # File management endpoints
│   ├── auth/             # Auth callback handlers
│   ├── dashboard/        # Dashboard pages
│   ├── login/            # Login page
│   ├── globals.css       # Global styles
│   ├── layout.tsx        # Root layout
│   └── page.tsx          # Home page (redirects)
├── components/           # React components
│   ├── FileList.tsx      # File list table
│   ├── UploadModal.tsx   # File upload modal
│   └── WorkspaceSelector.tsx
├── lib/                  # Utility libraries
│   ├── auth.ts           # Session management
│   ├── env.ts            # Environment validation
│   ├── prisma.ts         # Prisma client
│   ├── r2.ts             # R2 storage utilities
│   ├── rbac.ts           # Role-based access control
│   └── workspace-context.ts
├── prisma/
│   └── schema.prisma     # Database schema
├── .env.example          # Environment template
├── middleware.ts         # Route protection
├── next.config.mjs       # Next.js configuration
└── package.json          # Dependencies
```

## License

Part of the Oru ERP Suite - All Rights Reserved

## Support

For questions or issues, please contact the Oru development team.
>>>>>>> 3f400b8 (setup skeleton structure for oru Files)
