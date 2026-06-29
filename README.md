# TaskHub - Modern Task Management Application

A professional, feature-rich task management application with a React frontend and Express/MongoDB backend, featuring a modern UI inspired by Microsoft Teams design language.

![TaskHub Dashboard Preview](./client/public/web-preview.png)



## ✨ Features

- **Kanban Board View** — Visual board with drag-and-drop between status columns
- **Task CRUD** — Create, edit, delete, and organize tasks with priorities and due dates
- **Status Tracking** — Customizable task statuses (To Do, In Progress, In Review, Completed, Cancelled)
- **Priority Levels** — High, Medium, Low priority with color coding
- **Due Dates** — Smart date labels (Overdue, Today, Soon)
- **Task Assignment** — Assign tasks to team members
- **Planner View** — Calendar view (month/week) for tasks
- **Notifications** — Real-time notifications with unread badges
- **User Roles** — Admin (full access) and Member (personal + team tasks)
- **Search & Filter** — Powerful search and filtering capabilities
- **Responsive UI** — Works on desktop, tablet, and mobile

## 🚀 Quick Start


## 🎨 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, CSS3 (custom properties), React Icons |
| Backend | Express.js 4, Mongoose 7, MongoDB |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Build | Create React App (react-scripts 5) |


### 💡 Demo Credentials

After seeding the database, you can log in with:

```
Admin: admin@taskhub.com / admin123
User:  john@example.com / john123
```

### Prerequisites

- **Node.js** v14+ and npm
- **MongoDB** (local install or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))

### 1. Clone & Install

```bash
git clone <repository-url>
cd TaskManagment-main
npm run install:all
```

> This runs `npm install` in both `client/` and `server/` directories.

### 2. Configure Server

```bash
cp server/.env.example server/.env
# Edit server/.env with your MongoDB URI and JWT secret
```

### 3. Seed the Database (optional)

```bash
cd server
npm run seed
```

Demo credentials after seeding:
| Role  | Email              | Password |
|-------|--------------------|----------|
| Admin | admin@taskhub.com  | admin123 |
| User  | john@example.com   | john123  |

### 4. Start Development Servers

Run these in **two separate terminals**:

```bash
# Terminal 1 — Backend
npm run server:dev

# Terminal 2 — Frontend
npm run client
```


