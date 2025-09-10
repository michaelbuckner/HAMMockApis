const express = require('express');
const { getDatabase } = require('../services/database');

const router = express.Router();
const db = getDatabase();

// Helper function to format DeviceHub asset response
function formatDeviceHubAsset(dbRow) {
    if (!dbRow) return null;

    return {
        assetId: dbRow.asset_id,
        assetTag: dbRow.asset_tag,
        manufacturer: dbRow.manufacturer,
        model: dbRow.model,
        category: dbRow.category,
        status: dbRow.status,
        location: dbRow.location_building ? {
            building: dbRow.location_building,
            address: "52 Chambers St, New York, NY 10007" // Default NYC DOE address
        } : null,
        assignedTo: dbRow.assigned_to_name ? {
            name: dbRow.assigned_to_name,
            department: dbRow.assigned_to_department,
            email: `${dbRow.assigned_to_name.toLowerCase().replace(' ', '.')}@nycdoe.edu`
        } : null,
        purchaseInfo: {
            purchasePrice: dbRow.purchase_price,
            purchaseDate: dbRow.purchase_date || "",
            warrantyExpiration: dbRow.warranty_expiration,
            vendor: "Insight", // Default vendor from CSV
            poNumber: "ENT-PO-10068" // Default PO from CSV
        },
        specifications: {
            serialNumber: dbRow.serial_number,
            operatingSystem: "ChromeOS",
            osVersion: "11.0.22000.1455",
            processorType: "x64",
            ramGB: 4,
            storageGB: 64
        },
        managementInfo: {
            discoverySource: "SG-Intune",
            lastInventoryDate: new Date().toISOString(),
            complianceStatus: "Compliant"
        }
    };
}

// Root endpoint - DeviceHub asset info
router.get('/', (req, res) => {
    res.json({
        message: 'DeviceHub Asset Management API (Mock)',
        version: '2.0',
        endpoints: {
            assets: '/assets',
            assetBySerial: '/assets/serial/{serialNumber}',
            assetById: '/assets/{assetId}',
            search: '/assets/search'
        },
        dataSource: 'SQLite Database (NYC DOE CSV Import)',
        totalAssets: db.getHealthStats().records.devicehub
    });
});

// GET /assets - Get all assets with pagination
router.get('/assets', (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;
        const category = req.query.category;
        const status = req.query.status;

        let assets = [];

        if (category || status) {
            // Filter by category or status
            let whereClause = [];
            let params = [];
            
            if (category) {
                whereClause.push('category = ?');
                params.push(category);
            }
            
            if (status) {
                whereClause.push('status = ?');
                params.push(status);
            }
            
            const stmt = db.db.prepare(`
                SELECT * FROM devicehub_assets 
                WHERE ${whereClause.join(' AND ')}
                ORDER BY serial_number
                LIMIT ? OFFSET ?
            `);
            params.push(limit, offset);
            assets = stmt.all(...params);
        } else {
            assets = db.getDeviceHubAssets(limit, offset);
        }

        const response = {
            assets: assets.map(asset => formatDeviceHubAsset(asset)),
            pagination: {
                limit,
                offset,
                count: assets.length,
                hasMore: assets.length === limit
            },
            filters: { category, status },
            timestamp: new Date().toISOString()
        };

        console.log(`🏢 DeviceHub API: Returning ${assets.length} assets (limit: ${limit}, offset: ${offset})`);
        res.json(response);

    } catch (error) {
        console.error('❌ Error in DeviceHub assets endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// GET /assets/serial/{serialNumber} - Get asset by serial number
router.get('/assets/serial/:serialNumber', (req, res) => {
    try {
        const serialNumber = req.params.serialNumber;
        const asset = db.getDeviceHubAssetBySerial(serialNumber);

        if (!asset) {
            return res.status(404).json({
                error: 'Asset not found',
                message: `No asset found with serial number: ${serialNumber}`,
                timestamp: new Date().toISOString()
            });
        }

        const formattedAsset = formatDeviceHubAsset(asset);
        console.log(`🏢 DeviceHub API: Returning asset for serial ${serialNumber}`);
        res.json(formattedAsset);

    } catch (error) {
        console.error('❌ Error in DeviceHub asset by serial endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// GET /assets/{assetId} - Get asset by asset ID
router.get('/assets/:assetId', (req, res) => {
    try {
        const assetId = req.params.assetId;
        
        const stmt = db.db.prepare('SELECT * FROM devicehub_assets WHERE asset_id = ?');
        const asset = stmt.get(assetId);

        if (!asset) {
            return res.status(404).json({
                error: 'Asset not found',
                message: `No asset found with ID: ${assetId}`,
                timestamp: new Date().toISOString()
            });
        }

        const formattedAsset = formatDeviceHubAsset(asset);
        console.log(`🏢 DeviceHub API: Returning asset ${assetId}`);
        res.json(formattedAsset);

    } catch (error) {
        console.error('❌ Error in DeviceHub asset by ID endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// GET /assets/search - Search assets
router.get('/assets/search', (req, res) => {
    try {
        const { q, serialNumber, assetTag, manufacturer, model, status, assignedTo } = req.query;
        const limit = parseInt(req.query.limit) || 50;
        const offset = parseInt(req.query.offset) || 0;

        let assets = [];

        if (serialNumber) {
            const asset = db.getDeviceHubAssetBySerial(serialNumber);
            if (asset) assets = [asset];
        } else if (assetTag) {
            const stmt = db.db.prepare('SELECT * FROM devicehub_assets WHERE asset_tag = ?');
            const asset = stmt.get(assetTag);
            if (asset) assets = [asset];
        } else if (q) {
            // General search across multiple fields
            const stmt = db.db.prepare(`
                SELECT * FROM devicehub_assets 
                WHERE serial_number LIKE ? 
                   OR asset_tag LIKE ?
                   OR manufacturer LIKE ?
                   OR model LIKE ?
                   OR assigned_to_name LIKE ?
                ORDER BY serial_number
                LIMIT ? OFFSET ?
            `);
            const searchPattern = `%${q}%`;
            assets = stmt.all(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, limit, offset);
        } else {
            // Apply specific filters
            let whereClause = [];
            let params = [];
            
            if (manufacturer) {
                whereClause.push('manufacturer LIKE ?');
                params.push(`%${manufacturer}%`);
            }
            
            if (model) {
                whereClause.push('model LIKE ?');
                params.push(`%${model}%`);
            }
            
            if (status) {
                whereClause.push('status = ?');
                params.push(status);
            }
            
            if (assignedTo) {
                whereClause.push('assigned_to_name LIKE ?');
                params.push(`%${assignedTo}%`);
            }
            
            if (whereClause.length > 0) {
                const stmt = db.db.prepare(`
                    SELECT * FROM devicehub_assets 
                    WHERE ${whereClause.join(' AND ')}
                    ORDER BY serial_number
                    LIMIT ? OFFSET ?
                `);
                params.push(limit, offset);
                assets = stmt.all(...params);
            } else {
                assets = db.getDeviceHubAssets(limit, offset);
            }
        }

        const response = {
            assets: assets.map(asset => formatDeviceHubAsset(asset)),
            pagination: {
                limit,
                offset,
                count: assets.length,
                hasMore: assets.length === limit
            },
            searchQuery: { q, serialNumber, assetTag, manufacturer, model, status, assignedTo },
            timestamp: new Date().toISOString()
        };

        console.log(`🔍 DeviceHub Search: Found ${assets.length} assets (query: ${q || serialNumber || assetTag || 'filtered'})`);
        res.json(response);

    } catch (error) {
        console.error('❌ Error in DeviceHub search endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// GET /categories - Get available asset categories
router.get('/categories', (req, res) => {
    try {
        const stmt = db.db.prepare('SELECT DISTINCT category FROM devicehub_assets ORDER BY category');
        const categories = stmt.all();

        res.json({
            categories: categories.map(row => row.category),
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Error in DeviceHub categories endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// GET /statuses - Get available asset statuses
router.get('/statuses', (req, res) => {
    try {
        const stmt = db.db.prepare('SELECT DISTINCT status FROM devicehub_assets ORDER BY status');
        const statuses = stmt.all();

        res.json({
            statuses: statuses.map(row => row.status),
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Error in DeviceHub statuses endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Health check endpoint
router.get('/health', (req, res) => {
    try {
        const health = db.getHealthStats();
        res.json({
            ...health,
            endpoint: 'DeviceHub Asset Management API',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

module.exports = router;