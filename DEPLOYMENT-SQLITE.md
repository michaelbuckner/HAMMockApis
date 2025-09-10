# DOE Mock APIs - SQLite Edition Deployment Guide

This guide covers deploying the SQLite-powered version of the DOE Mock APIs that includes the full 350K device dataset.

## 🚀 Quick Start

### Option 1: Docker Compose (Recommended)
```bash
# Start SQLite-powered APIs
docker-compose -f docker-compose.sqlite.yml up -d

# Check logs
docker-compose -f docker-compose.sqlite.yml logs -f

# Stop services
docker-compose -f docker-compose.sqlite.yml down
```

### Option 2: Direct Docker Build
```bash
# Build with multi-stage Dockerfile (recommended)
docker build -f Dockerfile.multistage -t doe-mock-apis-sqlite .

# Or build with single-stage Dockerfile
docker build -f Dockerfile.sqlite -t doe-mock-apis-sqlite .

# Run container
docker run -d -p 3200:3200 --name doe-apis doe-mock-apis-sqlite
```

### Option 3: Local Development
```bash
# Install dependencies
npm install

# Create database (if not exists)
npm run create-db

# Start SQLite server
npm run start:sqlite

# Or development mode with auto-reload
npm run dev:sqlite
```

## 📁 File Structure

```
doe_mock_apis/
├── src/
│   ├── server-sqlite.js           # SQLite-powered server
│   ├── routes/
│   │   ├── intune-sqlite.js       # Intune API routes
│   │   └── devicehub-sqlite.js    # DeviceHub API routes
│   └── services/
│       └── database.js            # Database service layer
├── create_database.py             # Database creation script
├── doe_devices.db                 # SQLite database (created)
├── Dockerfile.sqlite              # Single-stage Docker build
├── Dockerfile.multistage          # Multi-stage Docker build (recommended)
├── docker-compose.sqlite.yml      # Docker Compose configuration
└── NYC_Chromebook_ASN_Import_350K.csv  # Source CSV data
```

## 🐳 Docker Deployment Options

### Multi-Stage Build (Recommended)
- **File**: `Dockerfile.multistage`
- **Benefits**: Smaller image, faster deployment, database pre-built
- **Use Case**: Production deployments

### Single-Stage Build
- **File**: `Dockerfile.sqlite`
- **Benefits**: Simpler build process, good for development
- **Use Case**: Development and testing

### Docker Compose
- **File**: `docker-compose.sqlite.yml`
- **Benefits**: Easy service management, volumes, health checks
- **Use Case**: All environments

## 🌐 API Endpoints

Once deployed, the following endpoints are available:

```
http://localhost:3200/                                          # API Documentation
http://localhost:3200/health                                    # Health Check
http://localhost:3200/api/intune/deviceManagement/managedDevices # Intune Devices
http://localhost:3200/api/devicehub/assets                     # DeviceHub Assets
http://localhost:3200/api/devicehub/assets/serial/{serial}     # Asset by Serial
```

## ⚙️ Environment Variables

```bash
# Server Configuration
PORT=3200                  # Server port (default: 3200)
NODE_ENV=production        # Environment mode

# Database Configuration (optional)
DB_PATH=./doe_devices.db   # SQLite database path
```

## 🔍 Health Checks

All deployment methods include health checks:

- **Endpoint**: `GET /health`
- **Interval**: 30 seconds
- **Timeout**: 5-10 seconds
- **Expected Response**: `200 OK` with database statistics

## 📊 Database Information

- **File**: `doe_devices.db`
- **Size**: ~50MB (350K records)
- **Tables**: 
  - `devices` (350K records from CSV)
  - `intune_devices` (350K mock Intune records)
  - `devicehub_assets` (350K mock DeviceHub records)

## 🚀 Cloud Deployment

### Docker Hub Deployment
```bash
# Build and tag
docker build -f Dockerfile.multistage -t your-registry/doe-mock-apis-sqlite:latest .

# Push to registry
docker push your-registry/doe-mock-apis-sqlite:latest

# Deploy on server
docker run -d -p 3200:3200 your-registry/doe-mock-apis-sqlite:latest
```

### Cloud Platform Deployment

#### Railway
1. Create new project from GitHub repo
2. Set build command: `docker build -f Dockerfile.multistage .`
3. Set port: `3200`

#### Fly.io
```bash
# Create fly.toml (see fly.toml.sqlite template)
fly launch --dockerfile Dockerfile.multistage
fly deploy
```

#### Google Cloud Run
```bash
# Build and push to GCR
gcloud builds submit --tag gcr.io/PROJECT_ID/doe-mock-apis-sqlite --file Dockerfile.multistage

# Deploy
gcloud run deploy --image gcr.io/PROJECT_ID/doe-mock-apis-sqlite --port 3200
```

## 🔧 Troubleshooting

### Database Issues
```bash
# Recreate database if corrupted
python3 create_database.py

# Check database integrity
sqlite3 doe_devices.db "PRAGMA integrity_check;"

# Check record counts
sqlite3 doe_devices.db "SELECT COUNT(*) FROM devices;"
```

### Container Issues
```bash
# Check container logs
docker logs doe-apis

# Access container shell
docker exec -it doe-apis sh

# Check health status
curl http://localhost:3200/health
```

### Performance Optimization
```bash
# For high-traffic deployments, consider:
# 1. Enable SQLite WAL mode
# 2. Use connection pooling
# 3. Add Redis caching layer
# 4. Load balance multiple instances
```

## 🔄 ServiceNow Integration Updates

The ServiceNow integration scripts have been updated to use the local SQLite APIs:

```javascript
// Updated endpoints in DOE_HardwareAssetIntegration.js
this.LOCAL_API_BASE_URL = 'http://localhost:3200';
this.INTUNE_ENDPOINT = this.LOCAL_API_BASE_URL + '/api/intune/deviceManagement/managedDevices';
this.DEVICEHUB_ENDPOINT = this.LOCAL_API_BASE_URL + '/api/devicehub/assets';
```

### Testing with ServiceNow
1. Start SQLite API server: `npm run start:sqlite`
2. Update test serial to any from CSV (e.g., `NYC-SN65467`)
3. Run ServiceNow background script
4. All 350K devices are now available for testing

## 🎯 Production Checklist

- [ ] SQLite database created successfully
- [ ] Health check endpoint responding
- [ ] All API endpoints tested
- [ ] ServiceNow integration updated
- [ ] Container resource limits set
- [ ] Monitoring and logging configured
- [ ] Backup strategy for database file
- [ ] SSL/TLS termination configured (if needed)

## 📈 Monitoring

Key metrics to monitor:
- Response time (`/health` endpoint)
- Database query performance
- Memory usage (SQLite operations)
- API request rate and errors
- Container health status

## 🔒 Security Considerations

- Database is read-only in production
- No sensitive data in mock records
- CORS configured for specific origins
- Health check doesn't expose sensitive info
- Non-root user in container
- No external database connections required