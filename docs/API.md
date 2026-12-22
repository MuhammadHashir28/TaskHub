# TaskHub Server API

Backend API for TaskHub application built with Express.js and MongoDB.

## 🚀 Features

- **JWT Authentication**: Secure login/registration with JWT tokens
- **User Management**: Admin can manage users and roles
- **Task Management**: Full CRUD operations for tasks
- **Status Management**: Customizable task statuses
- **Notifications**: Real-time notification system
- **Data Seeding**: Pre-populated demo data

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- npm or yarn

## 🔧 Installation

1. From the repo root, install dependencies:
```bash
npm install
```

2. Create `.env` file:
```bash
cp .env.example .env
```

3. Update `.env` with your configuration:
```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/taskhub
JWT_SECRET=your_jwt_secret_key_here_change_in_production
NODE_ENV=development
```

## 🎯 Usage

### Start the server:
```bash
npm start
```

### Start with auto-reload (development):
```bash
npm run server:dev
```

### Seed the database with dummy data:
```bash
npm run server:seed
```

The server will start on `http://localhost:5001` (or the `PORT` in `.env`).

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Users
- `GET /api/users` - Get all users (admin)
- `GET /api/users/me` - Get current user
- `PUT /api/users/:id` - Update user (admin)

### Tasks
- `GET /api/tasks` - Get all tasks (with filters)
- `GET /api/tasks/:id` - Get single task
- `POST /api/tasks` - Create new task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

### Statuses
- `GET /api/statuses` - Get all statuses
- `POST /api/statuses` - Create status (admin)
- `PUT /api/statuses/:id` - Update status (admin)
- `DELETE /api/statuses/:id` - Delete status (admin)

### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark notification as read
- `PUT /api/notifications/read-all` - Mark all as read
- `DELETE /api/notifications/:id` - Delete notification

### Health Check
- `GET /api/health` - API health status

## 🔐 Authentication

All endpoints except `/api/auth/*` require authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your-token>
```

## 📊 Database Schema

**⚠️ Important:** Database name is **taskHub** (case-sensitive)

### User
- name: String
- email: String (unique)
- password: String (hashed)
- role: String (admin/user)
- timestamps: createdAt, updatedAt

### Task
- title: String
- description: String
- status: ObjectId (ref: Status)
- priority: String (high/medium/low)
- dueDate: Date
- color: String
- assignedTo: ObjectId (ref: User)
- createdBy: ObjectId (ref: User)
- order: Number
- timestamps: createdAt, updatedAt

### Status
- name: String (unique)
- color: String
- icon: String
- order: Number
- isDefault: Boolean
- timestamps: createdAt, updatedAt

### Notification
- user: ObjectId (ref: User)
- type: String
- title: String
- message: String
- taskId: ObjectId (ref: Task)
- read: Boolean
- timestamps: createdAt

## 🧪 Demo Credentials

After seeding the database, you can use these credentials:

**Admin Account:**
- Email: admin@taskhub.com
- Password: admin123

**User Accounts:**
- Email: john@example.com / Password: john123
- Email: jane@example.com / Password: jane123
- Email: bob@example.com / Password: bob123

## 🛠️ Technologies Used

- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **Bcrypt** - Password hashing
- **CORS** - Cross-origin resource sharing
- **Dotenv** - Environment variables

## 📝 Notes

- This is a demo API for the TaskHub frontend application
- In production, use environment variables for sensitive data
- Implement rate limiting for production use
- Add input validation middleware
- Use HTTPS in production
- Implement proper error handling and logging

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Serving the React app from the API server

When `client/build` exists, the Express server also serves the built frontend (SPA),
so the whole app runs on a single origin/port:

```bash
npm run client:build
npm start
```

Open http://localhost:5001 (or the `PORT` configured in `.env`).
API routes stay under `/api`; every other GET falls back to `index.html`.
Without a build the server runs API-only.
