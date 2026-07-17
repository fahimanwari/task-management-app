# Frontend - Task Management System

This is the frontend application for the Task Management System, built with React and Material-UI.

## Features

- **User Authentication**: JWT-based login/logout with refresh tokens
- **Project Management**: Create, edit, and manage projects with sections
- **Section Management**: Organize tasks within project sections
- **Task Management**: Create, edit, and track tasks with status updates
- **User Management**: Manage users with roles, departments, and positions
- **Real-time Chat**: Advanced project chat with Socket.IO support
  - Typing indicators
  - Presence tracking
  - File attachments (50+ file types)
  - Message editing/deletion
  - Pinned messages
  - Audit logs
- **Dashboard System**: Widget-based responsive dashboard
  - Real-time statistics
  - Activity feeds
  - Notification center
  - Customizable layouts
- **File Management**: Comprehensive file upload system
- **Comments System**: Task comments with rich text support
- **Access Control**: Role-based permissions (Super Admin, Project Admin, Section Member)

## Technology Stack

- **React 19**: Latest React with hooks and concurrent features
- **Material-UI (MUI) v7**: Modern UI component library
- **React Router v7**: Client-side routing
- **Socket.IO Client**: Real-time communication with presence tracking
- **Vite**: Fast build tool and dev server
- **React Grid Layout**: Responsive dashboard widget system

## Development Setup

### Prerequisites

- Node.js 16+ 
- npm or yarn
- Backend server running

### Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start development server**:
   ```bash
   npm start
   ```

3. **Access the application**:
   - Frontend: http://localhost:5173
   - Backend: http://localhost:3002

### Development Features

- **Hot Reload**: Automatic page refresh on code changes
- **Proxy Configuration**: All `/api` requests are automatically proxied to backend on port 3002 (proxy dev in vite.config.js).
- **Error Overlay**: Clear error messages during development
- **Source Maps**: Easy debugging with browser dev tools

### Production Build

```bash
npm run build
```

The built files will be in the `dist/` directory.

## API Integration

The frontend communicates with the backend through REST APIs and WebSocket connections:

- **REST API**: All API calls are proxied to `http://localhost:3002/api/`
- **WebSocket**: Real-time chat and notifications via Socket.IO
- **File Uploads**: Files are uploaded to `/uploads/` endpoint

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ChatBox.jsx     # Main chat interface (51KB)
│   ├── MessageItem.jsx # Message display (30KB)
│   ├── ChatSidebar.jsx # Chat members sidebar (15KB)
│   ├── TaskList.jsx    # Task management (16KB)
│   └── ...
├── context/            # React Context providers
│   ├── SocketContext.jsx # WebSocket connection (14KB)
│   ├── MembershipContext.jsx # User membership (5.8KB)
│   └── ...
├── pages/              # Page components
│   ├── Dashboard.jsx   # Main dashboard (37KB)
│   ├── ProjectsPage.jsx # Project management (28KB)
│   ├── ProjectDetailsPage.jsx # Project details (26KB)
│   └── ...
├── widgets/            # Dashboard widgets
└── App.jsx             # Main app component
```

## Environment Variables

Create a `.env` file in the frontend directory:

```env
VITE_API_URL=http://localhost:3002/api
VITE_WS_URL=http://localhost:3002
```

## Troubleshooting

### Common Issues

1. **Backend Connection Failed**:
   - Ensure backend is running on port 3002
   - Check proxy configuration in `vite.config.js`

2. **WebSocket Connection Issues**:
   - Verify Socket.IO server is running
   - Check browser console for connection errors

3. **Build Errors**:
   - Clear `node_modules` and reinstall dependencies
   - Check for syntax errors in components

## Contributing

1. Follow the existing code style
2. Test your changes thoroughly
3. Update documentation as needed
4. Ensure all tests pass

## License

This project is part of the Task Management System.
