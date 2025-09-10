const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const intuneRoutes = require('./routes/intune-sqlite');
const devicehubRoutes = require('./routes/devicehub-sqlite');
const { getDatabase } = require('./services/database');

const app = express();
const PORT = process.env.PORT || 3200;

// Initialize database connection
const db = getDatabase();

app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root endpoint with database statistics
app.get('/', (req, res) => {
    try {
        const stats = db.getHealthStats();
        
        res.json({
            message: 'DOE Hardware Asset Management POC - Mock APIs (SQLite Edition)',
            version: '2.0.0-sqlite',
            description: 'Mock APIs for Intune device management and DeviceHub asset information powered by SQLite database',
            database: {
                status: stats.status,
                totalRecords: stats.records
            },
            endpoints: {
                intune: '/api/intune',
                devicehub: '/api/devicehub',
                health: '/health'
            },
            documentation: {
                intune: 'Microsoft Graph API compatible endpoints for device management',
                devicehub: 'Custom DeviceHub API with extended asset specifications and management',
                dataSource: 'SQLite database created from NYC_Chromebook_ASN_Import_350K.csv'
            },
            features: [
                'Full 350K device dataset from CSV',
                'Realistic device correlation between Intune and DeviceHub',
                'Advanced search and filtering capabilities',
                'Microsoft Graph API compatibility',
                'High-performance SQLite backend'
            ],
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            error: 'Database connection error',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    try {
        const stats = db.getHealthStats();
        res.json({
            ...stats,
            server: 'DOE Mock APIs SQLite Edition',
            uptime: process.uptime(),
            timestamp: new Date().toISOString(),
            endpoints: {
                intune: `/api/intune/health`,
                devicehub: `/api/devicehub/health`
            }
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// API routes
app.use('/api/intune', intuneRoutes);
app.use('/api/devicehub', devicehubRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('❌ Unhandled error:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: err.message,
        timestamp: new Date().toISOString()
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Endpoint not found',
        message: `${req.method} ${req.originalUrl} is not a valid endpoint`,
        availableEndpoints: [
            'GET /',
            'GET /health',
            'GET /api/intune',
            'GET /api/intune/deviceManagement/managedDevices',
            'GET /api/devicehub',
            'GET /api/devicehub/assets',
            'GET /api/devicehub/assets/serial/{serialNumber}'
        ],
        timestamp: new Date().toISOString()
    });
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('🛑 Shutting down server...');
    db.close();
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('🛑 Shutting down server...');
    db.close();
    process.exit(0);
});

app.listen(PORT, () => {
    console.log('🚀 DOE Mock API Server (SQLite Edition) started successfully!');
    console.log(`📊 Server running on port ${PORT}`);
    console.log(`🌐 Available endpoints:`);
    console.log(`   - API Documentation: http://localhost:${PORT}/`);
    console.log(`   - Health Check: http://localhost:${PORT}/health`);
    console.log(`   - Microsoft Intune: http://localhost:${PORT}/api/intune`);
    console.log(`   - DeviceHub Assets: http://localhost:${PORT}/api/devicehub`);
    console.log(`📁 Database: ${path.join(__dirname, '../doe_devices.db')}`);
    console.log('✅ Ready to serve requests!');
    console.log('');
});