# DOE Mock APIs - Architecture Diagram

This Mermaid diagram shows the comprehensive architecture of the DOE Mock APIs project, including all components and their relationships.

```mermaid
graph TB
    %% Client Applications
    Client[Client Applications]
    PostmanTesting[Postman/Testing Tools]
    ServiceNow[ServiceNow System]
    
    %% Main Application Layer
    subgraph "DOE Mock APIs Application"
        %% Server Variants
        MainServer[Main Server<br/>server.js<br/>Port 3200]
        SQLiteServer[SQLite Server<br/>server-sqlite.js<br/>Port 3200]
        
        %% Route Layer
        subgraph "API Routes"
            IntuneRoutes[Intune Routes<br/>intune.js]
            DeviceHubRoutes[DeviceHub Routes<br/>devicehub.js]
            IntuneSQLiteRoutes[Intune SQLite Routes<br/>intune-sqlite.js]
            DeviceHubSQLiteRoutes[DeviceHub SQLite Routes<br/>devicehub-sqlite.js]
        end
        
        %% Middleware
        subgraph "Middleware"
            CORS[CORS]
            Morgan[Morgan Logging]
            ExpressJSON[Express JSON Parser]
            ErrorHandler[Error Handler]
        end
    end
    
    %% Data Layer
    subgraph "Data Management"
        DatabaseService[Database Service<br/>database.js]
        SQLiteDB[(SQLite Database<br/>doe_devices.db)]
        CSVData[(CSV Data Source<br/>NYC_Chromebook_ASN_Import_350K.csv)]
        PythonCreator[Database Creator<br/>create_database.py]
    end
    
    %% ServiceNow Integration Scripts
    subgraph "ServiceNow Integration"
        AssetIntegration[DOE Hardware Asset Integration<br/>DOE_HardwareAssetIntegration.js]
        BusinessRule[Asset Sync Business Rule<br/>DOE_AssetSync_BusinessRule.js]
        ScheduledJob[Asset Sync Scheduled Job<br/>DOE_AssetSync_ScheduledJob.js]
        TestScripts[Test Scripts<br/>Various Testing Scripts]
    end
    
    %% Container Infrastructure
    subgraph "Container Infrastructure"
        DockerImage[Docker Image<br/>doe-mock-apis-sqlite]
        DockerCompose[Docker Compose<br/>docker-compose.sqlite.yml]
        DockerComposeOriginal[Docker Compose Original<br/>docker-compose.yml]
    end
    
    %% API Endpoints
    subgraph "API Endpoints"
        subgraph "Microsoft Intune Compatible"
            IntuneDevices["/api/intune/deviceManagement/managedDevices"]
            IntuneDevice["/api/intune/deviceManagement/managedDevices/{id}"]
            IntuneActions["/api/intune/deviceManagement/managedDevices/{id}/actions"]
        end
        
        subgraph "DeviceHub Asset Management"
            DeviceHubAssets["/api/devicehub/assets"]
            DeviceHubAsset["/api/devicehub/assets/{id}"]
            DeviceHubSerial["/api/devicehub/assets/serial/{serial}"]
            DeviceHubReports["/api/devicehub/reports/summary"]
        end
    end
    
    %% Development Tools
    subgraph "Development & Configuration"
        PackageJSON[package.json<br/>Dependencies & Scripts]
        NodeModules[node_modules<br/>External Dependencies]
        ClaudeConfig[Claude Code Configuration<br/>.claude/settings.json]
        MCPConfig[MCP Configuration<br/>.mcp.json]
        DocumentationFiles[Documentation<br/>README.md, CLAUDE.md, etc.]
    end
    
    %% Connections
    Client --> MainServer
    Client --> SQLiteServer
    PostmanTesting --> MainServer
    PostmanTesting --> SQLiteServer
    ServiceNow --> AssetIntegration
    
    %% Server to Routes
    MainServer --> IntuneRoutes
    MainServer --> DeviceHubRoutes
    SQLiteServer --> IntuneSQLiteRoutes
    SQLiteServer --> DeviceHubSQLiteRoutes
    
    %% Middleware connections
    MainServer --> CORS
    MainServer --> Morgan
    MainServer --> ExpressJSON
    MainServer --> ErrorHandler
    SQLiteServer --> CORS
    SQLiteServer --> Morgan
    SQLiteServer --> ExpressJSON
    SQLiteServer --> ErrorHandler
    
    %% Data connections
    SQLiteServer --> DatabaseService
    IntuneSQLiteRoutes --> DatabaseService
    DeviceHubSQLiteRoutes --> DatabaseService
    DatabaseService --> SQLiteDB
    PythonCreator --> CSVData
    PythonCreator --> SQLiteDB
    
    %% ServiceNow integration
    AssetIntegration --> IntuneDevices
    AssetIntegration --> DeviceHubAssets
    BusinessRule --> AssetIntegration
    ScheduledJob --> AssetIntegration
    
    %% API endpoint mapping
    IntuneRoutes --> IntuneDevices
    IntuneRoutes --> IntuneDevice
    IntuneRoutes --> IntuneActions
    DeviceHubRoutes --> DeviceHubAssets
    DeviceHubRoutes --> DeviceHubAsset
    DeviceHubRoutes --> DeviceHubSerial
    DeviceHubRoutes --> DeviceHubReports
    
    %% Container deployment
    DockerImage --> SQLiteServer
    DockerCompose --> DockerImage
    DockerComposeOriginal --> MainServer
    
    %% Development dependencies
    PackageJSON --> NodeModules
    ClaudeConfig --> MainServer
    ClaudeConfig --> SQLiteServer
    MCPConfig --> MainServer
    MCPConfig --> SQLiteServer
    
    %% Styling
    classDef server fill:#e1f5fe,stroke:#0277bd,stroke-width:2px
    classDef routes fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
    classDef data fill:#e8f5e8,stroke:#2e7d32,stroke-width:2px
    classDef servicenow fill:#fff3e0,stroke:#ef6c00,stroke-width:2px
    classDef container fill:#fce4ec,stroke:#c2185b,stroke-width:2px
    classDef endpoints fill:#e0f2f1,stroke:#00695c,stroke-width:2px
    
    class MainServer,SQLiteServer server
    class IntuneRoutes,DeviceHubRoutes,IntuneSQLiteRoutes,DeviceHubSQLiteRoutes routes
    class DatabaseService,SQLiteDB,CSVData,PythonCreator data
    class AssetIntegration,BusinessRule,ScheduledJob,TestScripts servicenow
    class DockerImage,DockerCompose,DockerComposeOriginal container
    class IntuneDevices,IntuneDevice,IntuneActions,DeviceHubAssets,DeviceHubAsset,DeviceHubSerial,DeviceHubReports endpoints
```

## Architecture Overview

**Core Architecture:**
- **Two Server Variants**: Main server (in-memory data) and SQLite server (database-backed)
- **Route Layer**: Separate route handlers for Intune and DeviceHub APIs, with both standard and SQLite variants
- **Middleware Stack**: CORS, Morgan logging, Express JSON parsing, and error handling

**Data Management:**
- **SQLite Database**: Centralized database with device, Intune, and DeviceHub tables
- **Database Service**: Singleton service managing database connections and queries
- **CSV Data Source**: Real NYC Chromebook ASN data (350K records)
- **Python Database Creator**: Script to populate the database from CSV data

**API Endpoints:**
- **Microsoft Intune Compatible**: Full Graph API compatibility with device management endpoints
- **DeviceHub Asset Management**: Comprehensive asset tracking with advanced filtering and reporting

**ServiceNow Integration:**
- **Asset Integration Scripts**: Hardware asset integration logic
- **Business Rules & Scheduled Jobs**: Automated sync processes
- **Test Scripts**: Various testing utilities for ServiceNow integration

**Infrastructure:**
- **Docker Support**: Both standard and SQLite container configurations
- **Development Tools**: Package management, Claude Code configuration, MCP server setup
- **Documentation**: Comprehensive README files and configuration guides

The diagram uses color coding to distinguish between different component types and shows the data flow from external clients through the application layers to the underlying data sources.