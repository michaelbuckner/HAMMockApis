const Database = require('better-sqlite3');
const path = require('path');

class DatabaseService {
    constructor() {
        const dbPath = path.join(__dirname, '../../doe_devices.db');
        this.db = new Database(dbPath, { verbose: console.log });
        
        // Enable foreign key constraints
        this.db.pragma('foreign_keys = ON');
        
        console.log(`📊 Connected to SQLite database: ${dbPath}`);
        this.logStats();
    }

    logStats() {
        try {
            const deviceCount = this.db.prepare("SELECT COUNT(*) as count FROM devices").get();
            const intuneCount = this.db.prepare("SELECT COUNT(*) as count FROM intune_devices").get();
            const devicehubCount = this.db.prepare("SELECT COUNT(*) as count FROM devicehub_assets").get();
            
            console.log(`📈 Database Statistics:`);
            console.log(`   - Total devices: ${deviceCount.count}`);
            console.log(`   - Intune records: ${intuneCount.count}`);
            console.log(`   - DeviceHub records: ${devicehubCount.count}`);
        } catch (error) {
            console.error('❌ Error reading database stats:', error.message);
        }
    }

    // Intune device queries
    getIntuneDeviceBySerial(serialNumber) {
        const stmt = this.db.prepare(`
            SELECT * FROM intune_devices 
            WHERE serial_number = ?
        `);
        return stmt.get(serialNumber);
    }

    getIntuneDevices(limit = 100, offset = 0) {
        const stmt = this.db.prepare(`
            SELECT * FROM intune_devices 
            ORDER BY serial_number
            LIMIT ? OFFSET ?
        `);
        return stmt.all(limit, offset);
    }

    searchIntuneDevices(filter, limit = 100, offset = 0) {
        // Simple filter parsing - look for serial number
        if (filter) {
            return this.getIntuneDeviceBySerial(filter);
        }
        return this.getIntuneDevices(limit, offset);
    }

    // DeviceHub asset queries
    getDeviceHubAssetBySerial(serialNumber) {
        const stmt = this.db.prepare(`
            SELECT * FROM devicehub_assets 
            WHERE serial_number = ?
        `);
        return stmt.get(serialNumber);
    }

    getDeviceHubAssets(limit = 100, offset = 0) {
        const stmt = this.db.prepare(`
            SELECT * FROM devicehub_assets 
            ORDER BY serial_number
            LIMIT ? OFFSET ?
        `);
        return stmt.all(limit, offset);
    }

    // Combined device information
    getDeviceBySerial(serialNumber) {
        const deviceStmt = this.db.prepare(`
            SELECT * FROM devices WHERE serial = ?
        `);
        const intuneStmt = this.db.prepare(`
            SELECT * FROM intune_devices WHERE serial_number = ?
        `);
        const devicehubStmt = this.db.prepare(`
            SELECT * FROM devicehub_assets WHERE serial_number = ?
        `);

        return {
            device: deviceStmt.get(serialNumber),
            intune: intuneStmt.get(serialNumber),
            devicehub: devicehubStmt.get(serialNumber)
        };
    }

    // Health check
    getHealthStats() {
        try {
            const deviceCount = this.db.prepare("SELECT COUNT(*) as count FROM devices").get();
            const intuneCount = this.db.prepare("SELECT COUNT(*) as count FROM intune_devices").get();
            const devicehubCount = this.db.prepare("SELECT COUNT(*) as count FROM devicehub_assets").get();
            
            return {
                status: 'healthy',
                database: 'doe_devices.db',
                records: {
                    devices: deviceCount.count,
                    intune: intuneCount.count,
                    devicehub: devicehubCount.count
                }
            };
        } catch (error) {
            return {
                status: 'error',
                error: error.message
            };
        }
    }

    close() {
        this.db.close();
    }
}

// Singleton instance
let dbInstance = null;

function getDatabase() {
    if (!dbInstance) {
        dbInstance = new DatabaseService();
    }
    return dbInstance;
}

module.exports = {
    DatabaseService,
    getDatabase
};