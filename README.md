# Chronicle - RPG Companion Application

> The ultimate RPG companion application combining AI-powered content generation, social features, character management, and intelligent game optimization.

![Chronicle Logo](https://img.shields.io/badge/Chronicle-RPG%20Companion-purple?style=for-the-badge&logo=gamepad)

## 🚀 Features

### Core MVP Features
- **Cross-Game Character Portfolio Manager** - Track and analyze characters across multiple RPGs
- **RPG Social Discovery Platform** - Connect with fellow RPG enthusiasts and share builds
- **Interactive RPG Journal** - Capture and organize your RPG narratives and decisions
- **Basic Game Recommendation System** - Discover new RPGs based on your preferences
- **Progress Tracking** - Monitor your completion progress across multiple games

### Advanced Features (Future Versions)
- **AI-Powered Dynamic Quest Generator** - Personalized quests based on your play style
- **RPG Completion Optimizer** - Intelligent game management and optimization
- **VR/AR Integration** - Immersive character viewing and interaction
- **Voice-to-Text Journal Entries** - Capture thoughts during gameplay
- **Advanced AI Recommendations** - Machine learning for personalized experiences

## 🛠️ Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT Authentication** with bcrypt
- **Express Validator** for input validation
- **Multer** for file uploads
- **Cloudinary** for image management

### Frontend
- **React 18** with Hooks
- **Material-UI (MUI)** for components
- **React Router** for navigation
- **React Hook Form** with Yup validation
- **Framer Motion** for animations
- **Axios** for API communication

### Development Tools
- **Nodemon** for server auto-reload
- **Concurrently** for running both servers
- **ESLint** and **Prettier** for code quality

## 📋 Prerequisites

- **Node.js** (v16 or higher)
- **MongoDB** (local installation or MongoDB Atlas)
- **npm** or **yarn** package manager

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd chronicle-rpg-companion
```

### 2. Install Dependencies
```bash
# Install server dependencies
npm install

# Install client dependencies
cd client
npm install
cd ..
```

### 3. Environment Setup
```bash
# Copy environment file
cp env.example .env

# Edit .env with your configuration
nano .env
```

**Required Environment Variables:**
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/chronicle-rpg
JWT_SECRET=your_super_secret_jwt_key_here
CLIENT_URL=http://localhost:3000
```

### 4. Database Setup
```bash
# Start MongoDB (if running locally)
mongod

# Or use MongoDB Atlas (cloud service)
# Update MONGODB_URI in .env
```

### 5. Start Development Servers
```bash
# Start both server and client concurrently
npm run dev

# Or run separately:
# Terminal 1: npm run server
# Terminal 2: npm run client
```

### 6. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Health Check**: http://localhost:5000/api/health

### 7. Production Startup (Optional)
```bash
# Build the client
npm run build

# Start production server
npm run start-prod

# Or use the simple startup scripts:
# Windows: start-chronicle.bat
# PowerShell: .\start-chronicle.ps1
```

## 📁 Project Structure

```
chronicle-rpg-companion/
├── server/                 # Backend server
│   ├── models/            # MongoDB models
│   ├── routes/            # API routes
│   ├── middleware/        # Custom middleware
│   └── index.js          # Server entry point
├── client/                # React frontend
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── pages/        # Page components
│   │   ├── contexts/     # React contexts
│   │   └── App.js        # Main app component
│   └── package.json
├── package.json           # Root package.json
├── .env                   # Environment variables
└── README.md
```

## 🔧 Available Scripts

### Root Directory
```bash
npm run dev          # Start both server and client
npm run server       # Start backend server only
npm run client       # Start frontend client only
npm run install-all  # Install dependencies for both
npm run start-prod   # Start production server
```

### Client Directory
```bash
cd client
npm start           # Start development server
npm run build       # Build for production
npm test            # Run tests
```

## 🎮 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/user` - Get current user
- `POST /api/auth/refresh` - Refresh JWT token

### Characters
- `GET /api/characters` - Get user's characters
- `POST /api/characters` - Create new character
- `GET /api/characters/:id` - Get character by ID
- `PUT /api/characters/:id` - Update character
- `DELETE /api/characters/:id` - Delete character
- `GET /api/characters/public` - Get public characters
- `POST /api/characters/:id/rate` - Rate a character

### Social Features
- `GET /api/users` - Get user profiles
- `POST /api/social/follow` - Follow a user
- `GET /api/social/feed` - Get social feed

### Journal
- `GET /api/journal` - Get journal entries
- `POST /api/journal` - Create journal entry
- `PUT /api/journal/:id` - Update journal entry

## 🎨 UI Components

### Material-UI Theme
- **Dark RPG Theme** with purple and amber accents
- **Responsive Design** for all device sizes
- **Custom Gradients** and animations
- **Consistent Spacing** and typography

### Key Components
- **Navbar** - Responsive navigation with mobile drawer
- **Character Cards** - Visual character representation
- **Forms** - Validated input forms with error handling
- **Modals** - Interactive dialogs for actions
- **Charts** - Progress visualization and statistics

## 🔐 Security Features

- **JWT Authentication** with secure token storage
- **Password Hashing** using bcrypt
- **Input Validation** with express-validator
- **Rate Limiting** to prevent abuse
- **CORS Configuration** for secure cross-origin requests
- **Helmet.js** for security headers

## 🚀 Deployment

### Production Build
```bash
# Build the client
cd client
npm run build

# Set NODE_ENV=production
# Update environment variables
# Start the server
npm start
```

### Environment Variables for Production
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=your_production_mongodb_uri
JWT_SECRET=your_production_jwt_secret
CLIENT_URL=your_production_client_url
```

## 🤝 Contributing

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Development Guidelines
- Follow **ESLint** rules
- Use **Prettier** for code formatting
- Write **meaningful commit messages**
- Test your changes thoroughly
- Update documentation as needed

## 📱 Mobile Support

- **Responsive Design** for all screen sizes
- **Touch-Friendly** interface elements
- **Progressive Web App** ready
- **Mobile-First** approach for key features

## 🔮 Future Roadmap

### Phase 1 (Current - MVP)
- ✅ User authentication and profiles
- ✅ Character management system
- ✅ Basic social features
- ✅ Responsive UI design

### Phase 2 (Current - Completed)
- ✅ AI quest generation
- ✅ Advanced character analytics
- ✅ Enhanced social features
- ✅ Game integration APIs

### Phase 3 (3-6 months)
- 📋 Completion optimizer
- 📋 Advanced AI features
- 📋 VR/AR integration
- 📋 Mobile app development

### Phase 4 (Ongoing)
- 🚀 Performance optimization
- 🚀 Additional game support
- 🚀 Community features
- 🚀 Monetization features

## 🐛 Troubleshooting

### Common Issues

**Server won't start:**
- Check if MongoDB is running
- Verify environment variables
- Check port availability

**Client won't start:**
- Ensure Node.js version is 16+
- Clear npm cache: `npm cache clean --force`
- Delete node_modules and reinstall

**Database connection issues:**
- Verify MongoDB URI in .env
- Check network connectivity
- Ensure MongoDB service is running

### Getting Help
- Check the [Issues](../../issues) page
- Create a new issue with detailed description
- Include error logs and environment details

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Material-UI** team for the amazing component library
- **React** team for the powerful frontend framework
- **MongoDB** team for the flexible database solution
- **Express.js** team for the robust backend framework

---

**Built with ❤️ for the RPG community**

*Chronicle - Where every adventure begins*
