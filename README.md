# RIZE Job & Networking Portal

A full-stack Web3 job portal inspired by LinkedIn, Upwork, and AngelList with AI-powered features and blockchain payment integration.

## 🚀 Features

### Core Features
- **User Authentication & Profiles**: JWT-based auth with editable profiles
- **Job Posting & Feed**: Create, view, and filter job listings
- **Blockchain Payments**: MetaMask integration for platform fees
- **AI-Powered Matching**: Job-applicant matching and skill extraction
- **Social Feed**: User posts and career updates

### Web3 Integration
- MetaMask wallet connection
- Ethereum blockchain payments (0.001 ETH platform fee)
- On-chain transaction verification
- Admin wallet for fee collection

### AI Features
- **Skill Extraction**: Parse resumes/bios to auto-fill skills
- **Job Matching**: NLP-based match scoring
- **Smart Suggestions**: Recommended jobs and connections

## 🛠 Tech Stack

**Frontend**: React.js, Tailwind CSS, Vite  
**Backend**: Node.js, Express.js, MongoDB  
**Blockchain**: Ethereum, MetaMask, ethers.js  
**AI/ML**: OpenAI API for NLP features  
**Database**: MongoDB Atlas  
**Deployment**: Vercel (Frontend), Render (Backend)

## 📦 Installation

### Prerequisites
- Node.js 18+
- MongoDB Atlas account
- MetaMask wallet
- OpenAI API key

### Quick Setup

1. **Clone and install dependencies**
```bash
git clone <repository-url>
cd rize-job-portal
chmod +x install.sh
./install.sh
```

2. **Configure Environment Variables**

**Server (.env)**
```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret
OPENAI_API_KEY=your_openai_api_key
ADMIN_WALLET_ADDRESS=your_admin_wallet_address
INFURA_PROJECT_ID=your_infura_project_id
ETHEREUM_NETWORK=sepolia
```

**Client (.env)**
```env
VITE_API_URL=http://localhost:5000/api
VITE_ADMIN_WALLET=your_admin_wallet_address
```

3. **Start Development Servers**
```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## 🏗 Project Structure

```
rize-job-portal/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── contexts/      # React contexts
│   │   ├── services/      # API and Web3 services
│   │   └── utils/         # Utility functions
│   └── public/
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── models/        # MongoDB models
│   │   ├── routes/        # API routes
│   │   ├── middleware/    # Custom middleware
│   │   └── utils/         # Utility functions
│   └── config/
├── install.sh             # Installation script
├── DEMO_VIDEO_SCRIPT.md  # Demo video guide
└── README.md
```

## 🎯 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Profiles
- `GET /api/profiles/:id` - Get profile by ID
- `PUT /api/profiles/:id` - Update profile
- `POST /api/profiles/skills` - Extract skills from bio

### Jobs
- `GET /api/jobs` - Get all jobs (with filters)
- `POST /api/jobs` - Create job (requires payment)
- `GET /api/jobs/:id` - Get job by ID
- `PUT /api/jobs/:id` - Update job
- `GET /api/jobs/my-jobs` - Get user's posted jobs
- `POST /api/jobs/:id/apply` - Apply for job
- `POST /api/jobs/:id/bookmark` - Bookmark job

### Blockchain
- `POST /api/blockchain/connect` - Connect wallet
- `POST /api/blockchain/pay` - Process payment
- `GET /api/blockchain/balance` - Get wallet balance

### AI Features
- `POST /api/ai/extract-skills` - Extract skills from text
- `POST /api/ai/match-jobs` - Get job matches for user
- `POST /api/ai/suggestions` - Get smart suggestions

## 🚀 Deployment

### Frontend (Vercel)
```bash
cd client
npm run build
# Deploy to Vercel
```

### Backend (Render)
```bash
cd server
npm run build
# Deploy to Render
```

## 💰 Monetization Strategy

### Revenue Streams
1. **Platform Fees**: 0.001 ETH per job post
2. **Premium Subscriptions**: ₹150/month for advanced features
3. **Featured Listings**: ₹500 for promoted job posts
4. **Recruitment Commission**: 5% of successful placements

### GTM Strategy
- **Target**: Freelancers, startups, remote workers
- **3-Month Goal**: 10,000 users
- **Marketing Budget**: ₹5,000
- **Channels**: LinkedIn, Twitter, Product Hunt, Reddit

## 🎥 Demo Video Outline

1. **Introduction** (2 min)
   - Personal background and motivation
   - Problem statement and solution

2. **Tech Walkthrough** (5 min)
   - Frontend architecture and components
   - Backend API structure
   - Database schema and relationships
   - Web3 integration and payment flow

3. **AI Features Demo** (3 min)
   - Skill extraction from bio
   - Job matching algorithm
   - Smart suggestions

4. **UI/UX Explanation** (2 min)
   - Design decisions and user experience
   - Responsive design and accessibility

5. **GTM & Revenue Plan** (3 min)
   - Target audience and personas
   - Marketing strategy and budget allocation
   - Revenue model and scalability

6. **Roadmap & Future Vision** (2 min)
   - Feature roadmap
   - Fundraising strategy
   - Long-term vision

## 🔧 Development

### Available Scripts

```bash
# Install all dependencies
npm run install:all

# Start development servers
npm run dev

# Start only frontend
npm run dev:client

# Start only backend
npm run dev:server

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint

# Format code
npm run format
```

### Environment Setup

1. **MongoDB Setup**
   - Create MongoDB Atlas account
   - Create cluster and database
   - Get connection string
   - Update `server/.env`

2. **OpenAI Setup**
   - Create OpenAI account
   - Get API key
   - Update `server/.env`

3. **Blockchain Setup**
   - Install MetaMask
   - Get testnet ETH (Sepolia)
   - Create admin wallet
   - Update environment variables

4. **Infura Setup**
   - Create Infura account
   - Create project
   - Get project ID
   - Update `server/.env`

## 📊 Features Implemented

### ✅ Completed Features

#### Frontend
- [x] User authentication (login/register)
- [x] Profile management with AI skill extraction
- [x] Job posting with blockchain payment
- [x] Job search and filtering
- [x] Job detail pages with AI matching
- [x] Application tracking
- [x] My Jobs management
- [x] Network page with AI recommendations
- [x] Wallet connection and management
- [x] Responsive design

#### Backend
- [x] RESTful API with Express.js
- [x] MongoDB integration with Mongoose
- [x] JWT authentication
- [x] Rate limiting and security
- [x] AI integration with OpenAI
- [x] Blockchain payment processing
- [x] File upload handling
- [x] Error handling middleware

#### Web3 Integration
- [x] MetaMask wallet connection
- [x] Ethereum payment processing
- [x] Transaction verification
- [x] Gas estimation
- [x] Admin wallet management

#### AI Features
- [x] Skill extraction from text
- [x] Job-candidate matching
- [x] Smart recommendations
- [x] Personalized suggestions

#### Database Models
- [x] User model with Web3 integration
- [x] Job model with blockchain data
- [x] Payment model for transactions
- [x] Post model for social features

### 🔄 In Progress
- [ ] Mobile app development
- [ ] Advanced AI features
- [ ] Multi-chain support
- [ ] Enterprise features

### 📋 Planned Features
- [ ] Video interviews
- [ ] Advanced analytics
- [ ] API marketplace
- [ ] White-label solutions

## 🧪 Testing

### Manual Testing Checklist

#### Authentication
- [ ] User registration
- [ ] User login
- [ ] Password reset
- [ ] Profile update

#### Job Features
- [ ] Job posting with payment
- [ ] Job search and filtering
- [ ] Job application
- [ ] Application tracking

#### Web3 Features
- [ ] Wallet connection
- [ ] Payment processing
- [ ] Transaction verification
- [ ] Gas estimation

#### AI Features
- [ ] Skill extraction
- [ ] Job matching
- [ ] Smart suggestions
- [ ] Personalized recommendations

## 🚀 Performance

### Optimization Features
- Lazy loading for components
- Image optimization
- Code splitting
- Caching strategies
- Database indexing

### Monitoring
- Error tracking
- Performance monitoring
- User analytics
- Blockchain transaction monitoring

## 🔒 Security

### Security Features
- JWT authentication
- Rate limiting
- Input validation
- XSS protection
- CORS configuration
- Helmet security headers

### Best Practices
- Environment variable management
- Secure payment processing
- Data encryption
- Regular security audits

## 📈 Analytics

### Metrics Tracked
- User registrations
- Job postings
- Applications
- Payment transactions
- AI feature usage
- User engagement

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For support, email support@rizejobportal.com or create an issue in this repository.

## 📚 Documentation

- [API Documentation](docs/api.md)
- [Deployment Guide](docs/deployment.md)
- [Contributing Guidelines](docs/contributing.md)
- [Demo Video Script](DEMO_VIDEO_SCRIPT.md)

## 🎯 Success Metrics

### Technical Metrics
- Platform uptime: 99.9%
- Page load speed: <3 seconds
- API response time: <200ms
- Mobile responsiveness: 100%

### Business Metrics
- User growth: 50% month-over-month
- Job posting success rate: 85%
- User retention: 70% monthly
- Revenue growth: 100% quarter-over-quarter

---

**Built with ❤️ by the RIZE Team** 