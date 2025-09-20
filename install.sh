#!/bin/bash

# RIZE Job Portal - Installation Script
# This script sets up the complete development environment

set -e

echo "🚀 RIZE Job Portal - Installation Script"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
check_node() {
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ first."
        echo "Download from: https://nodejs.org/"
        exit 1
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        print_error "Node.js version 18+ is required. Current version: $(node -v)"
        exit 1
    fi
    
    print_success "Node.js $(node -v) is installed"
}

# Check if npm is installed
check_npm() {
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm first."
        exit 1
    fi
    
    print_success "npm $(npm -v) is installed"
}

# Check if Git is installed
check_git() {
    if ! command -v git &> /dev/null; then
        print_warning "Git is not installed. Some features may not work properly."
    else
        print_success "Git $(git --version) is installed"
    fi
}

# Install dependencies for client
install_client_deps() {
    print_status "Installing client dependencies..."
    cd client
    
    if [ -f "package-lock.json" ]; then
        npm ci
    else
        npm install
    fi
    
    print_success "Client dependencies installed"
    cd ..
}

# Install dependencies for server
install_server_deps() {
    print_status "Installing server dependencies..."
    cd server
    
    if [ -f "package-lock.json" ]; then
        npm ci
    else
        npm install
    fi
    
    print_success "Server dependencies installed"
    cd ..
}

# Create environment files
setup_env_files() {
    print_status "Setting up environment files..."
    
    # Server environment
    if [ ! -f "server/.env" ]; then
        cp server/env.example server/.env
        print_success "Created server/.env from template"
    else
        print_warning "server/.env already exists, skipping..."
    fi
    
    # Client environment
    if [ ! -f "client/.env" ]; then
        cat > client/.env << EOF
VITE_API_URL=http://localhost:5000/api
VITE_ADMIN_WALLET=0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6
EOF
        print_success "Created client/.env"
    else
        print_warning "client/.env already exists, skipping..."
    fi
}

# Setup database
setup_database() {
    print_status "Setting up database..."
    print_warning "Please ensure you have MongoDB installed and running"
    print_warning "Or use MongoDB Atlas (cloud service)"
    echo ""
    echo "To set up MongoDB locally:"
    echo "1. Install MongoDB: https://docs.mongodb.com/manual/installation/"
    echo "2. Start MongoDB service"
    echo "3. Update server/.env with your MongoDB connection string"
    echo ""
    echo "To use MongoDB Atlas:"
    echo "1. Create account at: https://www.mongodb.com/atlas"
    echo "2. Create a cluster"
    echo "3. Get connection string and update server/.env"
    echo ""
}

# Setup blockchain
setup_blockchain() {
    print_status "Setting up blockchain configuration..."
    print_warning "Please ensure you have the following blockchain setup:"
    echo ""
    echo "1. MetaMask wallet installed in your browser"
    echo "2. Testnet ETH (Sepolia) for testing"
    echo "3. Update server/.env with your blockchain configuration:"
    echo "   - INFURA_PROJECT_ID (get from https://infura.io/)"
    echo "   - ADMIN_WALLET_ADDRESS (your admin wallet)"
    echo "   - ETHEREUM_NETWORK=sepolia (for testing)"
    echo ""
}

# Setup AI/ML
setup_ai() {
    print_status "Setting up AI/ML configuration..."
    print_warning "Please ensure you have OpenAI API key:"
    echo ""
    echo "1. Create account at: https://platform.openai.com/"
    echo "2. Get your API key"
    echo "3. Update server/.env with OPENAI_API_KEY"
    echo ""
}

# Create scripts
create_scripts() {
    print_status "Creating convenience scripts..."
    
    # Root package.json
    cat > package.json << EOF
{
  "name": "rize-job-portal",
  "version": "1.0.0",
  "description": "RIZE Job & Networking Portal - Full Stack Web3 Application",
  "scripts": {
    "install:all": "npm install && cd client && npm install && cd ../server && npm install",
    "dev": "concurrently \"npm run dev:server\" \"npm run dev:client\"",
    "dev:client": "cd client && npm run dev",
    "dev:server": "cd server && npm run dev",
    "build": "cd client && npm run build",
    "start": "cd server && npm start",
    "test": "echo \"No tests specified\" && exit 0",
    "lint": "cd client && npm run lint",
    "format": "prettier --write \"**/*.{js,jsx,ts,tsx,json,md}\""
  },
  "devDependencies": {
    "concurrently": "^8.2.2",
    "prettier": "^3.0.3"
  },
  "keywords": [
    "job-portal",
    "web3",
    "blockchain",
    "ai",
    "react",
    "nodejs",
    "mongodb"
  ],
  "author": "RIZE Team",
  "license": "MIT"
}
EOF

    # Install concurrently for running both servers
    npm install --save-dev concurrently prettier
    
    print_success "Created root package.json with scripts"
}

# Setup Git hooks
setup_git_hooks() {
    if command -v git &> /dev/null; then
        print_status "Setting up Git hooks..."
        
        # Create .gitignore if it doesn't exist
        if [ ! -f ".gitignore" ]; then
            cat > .gitignore << EOF
# Dependencies
node_modules/
*/node_modules/

# Environment files
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Build outputs
dist/
build/
*/dist/
*/build/

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/
*.lcov

# nyc test coverage
.nyc_output

# Dependency directories
jspm_packages/

# Optional npm cache directory
.npm

# Optional eslint cache
.eslintcache

# Microbundle cache
.rpt2_cache/
.rts2_cache_cjs/
.rts2_cache_es/
.rts2_cache_umd/

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# dotenv environment variables file
.env
.env.test

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# Next.js build output
.next

# Nuxt.js build / generate output
.nuxt
dist

# Gatsby files
.cache/
public

# Storybook build outputs
.out
.storybook-out

# Temporary folders
tmp/
temp/

# Editor directories and files
.vscode/
.idea/
*.swp
*.swo
*~

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# Blockchain
.chaindata/
*.wallet

# AI/ML
models/
*.model
*.pkl
*.h5
EOF
            print_success "Created .gitignore"
        fi
    fi
}

# Display next steps
show_next_steps() {
    echo ""
    echo "🎉 Installation Complete!"
    echo "========================"
    echo ""
    echo "Next Steps:"
    echo "1. Configure environment variables:"
    echo "   - Edit server/.env with your MongoDB URI, JWT secret, etc."
    echo "   - Edit client/.env if needed"
    echo ""
    echo "2. Start the development servers:"
    echo "   npm run dev"
    echo ""
    echo "3. Open your browser to:"
    echo "   - Frontend: http://localhost:5173"
    echo "   - Backend: http://localhost:5000"
    echo ""
    echo "4. Required Setup:"
    echo "   - MongoDB database (local or Atlas)"
    echo "   - OpenAI API key for AI features"
    echo "   - MetaMask wallet for Web3 features"
    echo "   - Testnet ETH for blockchain payments"
    echo ""
    echo "5. Documentation:"
    echo "   - README.md for detailed setup instructions"
    echo "   - GTM_STRATEGY.md for business strategy"
    echo ""
    echo "Happy coding! 🚀"
}

# Main installation process
main() {
    print_status "Starting installation..."
    
    # Check prerequisites
    check_node
    check_npm
    check_git
    
    # Install dependencies
    install_client_deps
    install_server_deps
    
    # Setup files
    setup_env_files
    create_scripts
    setup_git_hooks
    
    # Setup requirements
    setup_database
    setup_blockchain
    setup_ai
    
    # Show next steps
    show_next_steps
}

# Run main function
main "$@" 