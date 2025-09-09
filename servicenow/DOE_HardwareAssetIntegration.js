/**
 * DOE Hardware Asset Integration Script Include
 * Integrates with DOE Mock APIs and ServiceNow IRE for Hardware Asset Management
 * 
 * @class DOE_HardwareAssetIntegration
 * @extends AbstractAjaxProcessor
 */
var DOE_HardwareAssetIntegration = Class.create();

DOE_HardwareAssetIntegration.prototype = {
    
    /**
     * Initialize the integration class
     */
    initialize: function() {
        // Configuration
        this.HAMMOCK_API_BASE_URL = 'https://hammockapis.sliplane.app';
        this.INTUNE_ENDPOINT = this.HAMMOCK_API_BASE_URL + '/api/intune/deviceManagement/managedDevices';
        this.DEVICEHUB_ENDPOINT = this.HAMMOCK_API_BASE_URL + '/api/devicehub/assets';
        
        // ServiceNow IRE API endpoint
        this.IRE_ENDPOINT = '/api/now/cmdb/instance';
        
        // Default timeout for REST calls
        this.TIMEOUT = 30000; // 30 seconds
        
        // Logging
        this.LOG_SOURCE = 'DOE_HardwareAssetIntegration';
    },

    /**
     * Main integration method - orchestrates the full hardware asset sync process
     * @param {Object} options - Integration options
     * @returns {Object} Integration results summary
     */
    syncHardwareAssets: function(options) {
        options = options || {};
        var startTime = new Date();
        
        try {
            gs.info('[' + this.LOG_SOURCE + '] Starting hardware asset sync process');
            
            // Step 1: Fetch data from both APIs
            var intuneDevices = this._fetchIntuneDevices(options);
            var deviceHubAssets = this._fetchDeviceHubAssets(options);
            
            // Step 2: Correlate data between systems
            var correlatedData = this._correlateDeviceData(intuneDevices, deviceHubAssets);
            
            // Step 3: Process through IRE for CMDB integration
            var ireResults = this._processWithIRE(correlatedData, options);
            
            // Step 4: Generate summary report
            var summary = this._generateSummary(intuneDevices, deviceHubAssets, correlatedData, ireResults, startTime);
            
            gs.info('[' + this.LOG_SOURCE + '] Hardware asset sync completed successfully');
            return summary;
            
        } catch (e) {
            gs.error('[' + this.LOG_SOURCE + '] Error in syncHardwareAssets: ' + e.message);
            return {
                success: false,
                error: e.message,
                duration: new Date().getTime() - startTime.getTime()
            };
        }
    },

    /**
     * Fetch managed devices from Intune API
     * @param {Object} options - API call options
     * @returns {Array} Array of Intune device objects
     */
    _fetchIntuneDevices: function(options) {
        try {
            gs.info('[' + this.LOG_SOURCE + '] Fetching devices from Intune API');
            
            var request = new sn_ws.RESTMessageV2();
            request.setEndpoint(this.INTUNE_ENDPOINT);
            request.setHttpMethod('GET');
            request.setRequestHeader('Accept', 'application/json');
            request.setRequestHeader('Content-Type', 'application/json');
            
            // Add query parameters for filtering
            var queryParams = [];
            if (options.deviceFilter) {
                queryParams.push('$filter=' + encodeURIComponent(options.deviceFilter));
            }
            if (options.selectFields) {
                queryParams.push('$select=' + encodeURIComponent(options.selectFields));
            }
            if (options.maxDevices) {
                queryParams.push('$top=' + options.maxDevices);
            }
            
            if (queryParams.length > 0) {
                request.setEndpoint(this.INTUNE_ENDPOINT + '?' + queryParams.join('&'));
            }
            
            var response = request.execute();
            var httpStatus = response.getStatusCode();
            
            if (httpStatus != 200) {
                throw new Error('Intune API returned status ' + httpStatus + ': ' + response.getBody());
            }
            
            var responseBody = response.getBody();
            var data = JSON.parse(responseBody);
            
            if (!data.value) {
                throw new Error('Invalid response format from Intune API');
            }
            
            gs.info('[' + this.LOG_SOURCE + '] Successfully fetched ' + data.value.length + ' devices from Intune');
            return data.value;
            
        } catch (e) {
            gs.error('[' + this.LOG_SOURCE + '] Error fetching Intune devices: ' + e.message);
            throw e;
        }
    },

    /**
     * Fetch assets from DeviceHub API
     * @param {Object} options - API call options
     * @returns {Array} Array of DeviceHub asset objects
     */
    _fetchDeviceHubAssets: function(options) {
        try {
            gs.info('[' + this.LOG_SOURCE + '] Fetching assets from DeviceHub API');
            
            var request = new sn_ws.RESTMessageV2();
            request.setEndpoint(this.DEVICEHUB_ENDPOINT);
            request.setHttpMethod('GET');
            request.setRequestHeader('Accept', 'application/json');
            request.setRequestHeader('Content-Type', 'application/json');
            
            // Add query parameters for filtering
            var queryParams = [];
            if (options.assetCategory) {
                queryParams.push('category=' + encodeURIComponent(options.assetCategory));
            }
            if (options.assetStatus) {
                queryParams.push('status=' + encodeURIComponent(options.assetStatus));
            }
            if (options.maxAssets) {
                queryParams.push('limit=' + options.maxAssets);
            }
            if (options.building) {
                queryParams.push('building=' + encodeURIComponent(options.building));
            }
            
            if (queryParams.length > 0) {
                request.setEndpoint(this.DEVICEHUB_ENDPOINT + '?' + queryParams.join('&'));
            }
            
            var response = request.execute();
            var httpStatus = response.getStatusCode();
            
            if (httpStatus != 200) {
                throw new Error('DeviceHub API returned status ' + httpStatus + ': ' + response.getBody());
            }
            
            var responseBody = response.getBody();
            var data = JSON.parse(responseBody);
            
            if (!data.data) {
                throw new Error('Invalid response format from DeviceHub API');
            }
            
            gs.info('[' + this.LOG_SOURCE + '] Successfully fetched ' + data.data.length + ' assets from DeviceHub');
            return data.data;
            
        } catch (e) {
            gs.error('[' + this.LOG_SOURCE + '] Error fetching DeviceHub assets: ' + e.message);
            throw e;
        }
    },

    /**
     * Correlate data between Intune devices and DeviceHub assets
     * @param {Array} intuneDevices - Devices from Intune
     * @param {Array} deviceHubAssets - Assets from DeviceHub
     * @returns {Array} Array of correlated device/asset objects
     */
    _correlateDeviceData: function(intuneDevices, deviceHubAssets) {
        try {
            gs.info('[' + this.LOG_SOURCE + '] Correlating data between Intune and DeviceHub');
            
            var correlatedData = [];
            var assetMap = {};
            
            // Create lookup map by serial number for DeviceHub assets
            for (var i = 0; i < deviceHubAssets.length; i++) {
                var asset = deviceHubAssets[i];
                if (asset.serialNumber) {
                    assetMap[asset.serialNumber] = asset;
                }
            }
            
            // Correlate Intune devices with DeviceHub assets
            for (var j = 0; j < intuneDevices.length; j++) {
                var device = intuneDevices[j];
                var correlatedItem = {
                    intuneDevice: device,
                    deviceHubAsset: null,
                    correlationStatus: 'no_match',
                    correlationKey: null
                };
                
                // Try to match by serial number
                if (device.serialNumber && assetMap[device.serialNumber]) {
                    correlatedItem.deviceHubAsset = assetMap[device.serialNumber];
                    correlatedItem.correlationStatus = 'matched_serial';
                    correlatedItem.correlationKey = device.serialNumber;
                } else if (device.deviceName) {
                    // Try to match by device name patterns (e.g., NYC-AT61131)
                    for (var serialNum in assetMap) {
                        var asset = assetMap[serialNum];
                        if (asset.assetTag && device.deviceName.indexOf(asset.assetTag) >= 0) {
                            correlatedItem.deviceHubAsset = asset;
                            correlatedItem.correlationStatus = 'matched_asset_tag';
                            correlatedItem.correlationKey = asset.assetTag;
                            break;
                        }
                    }
                }
                
                correlatedData.push(correlatedItem);
            }
            
            var matchedCount = 0;
            for (var k = 0; k < correlatedData.length; k++) {
                if (correlatedData[k].correlationStatus !== 'no_match') {
                    matchedCount++;
                }
            }
            
            gs.info('[' + this.LOG_SOURCE + '] Correlated ' + matchedCount + ' of ' + intuneDevices.length + ' devices with DeviceHub assets');
            return correlatedData;
            
        } catch (e) {
            gs.error('[' + this.LOG_SOURCE + '] Error correlating device data: ' + e.message);
            throw e;
        }
    },

    /**
     * Process correlated data through ServiceNow IRE
     * @param {Array} correlatedData - Correlated device/asset data
     * @param {Object} options - Processing options
     * @returns {Object} IRE processing results
     */
    _processWithIRE: function(correlatedData, options) {
        try {
            gs.info('[' + this.LOG_SOURCE + '] Processing ' + correlatedData.length + ' items through IRE');
            
            var ireResults = {
                processed: 0,
                created: 0,
                updated: 0,
                errors: 0,
                details: []
            };
            
            for (var i = 0; i < correlatedData.length; i++) {
                try {
                    var item = correlatedData[i];
                    var payload = this._buildIREPayload(item);
                    
                    if (payload) {
                        var result = this._submitToIRE(payload);
                        ireResults.processed++;
                        
                        if (result.success) {
                            if (result.created) {
                                ireResults.created++;
                            } else {
                                ireResults.updated++;
                            }
                        } else {
                            ireResults.errors++;
                        }
                        
                        ireResults.details.push({
                            deviceName: item.intuneDevice.deviceName,
                            serialNumber: item.intuneDevice.serialNumber,
                            correlationStatus: item.correlationStatus,
                            ireResult: result
                        });
                    }
                    
                } catch (e) {
                    gs.error('[' + this.LOG_SOURCE + '] Error processing item through IRE: ' + e.message);
                    ireResults.errors++;
                }
            }
            
            gs.info('[' + this.LOG_SOURCE + '] IRE processing completed: ' + ireResults.processed + ' processed, ' + 
                   ireResults.created + ' created, ' + ireResults.updated + ' updated, ' + ireResults.errors + ' errors');
            
            return ireResults;
            
        } catch (e) {
            gs.error('[' + this.LOG_SOURCE + '] Error in IRE processing: ' + e.message);
            throw e;
        }
    },

    /**
     * Build IRE payload for a correlated device/asset item
     * @param {Object} item - Correlated device/asset data
     * @returns {Object} IRE API payload
     */
    _buildIREPayload: function(item) {
        try {
            var device = item.intuneDevice;
            var asset = item.deviceHubAsset;
            
            // Determine CI class based on device type
            var className = this._getCIClass(device, asset);
            
            // Build the payload
            var payload = {
                items: [{
                    className: className,
                    values: {},
                    lookup: []
                }],
                relations: []
            };
            
            var values = payload.items[0].values;
            
            // Core identification fields
            if (device.serialNumber) {
                values.serial_number = device.serialNumber;
            }
            
            if (device.deviceName) {
                values.name = device.deviceName;
            }
            
            // Device information from Intune
            if (device.manufacturer) {
                values.manufacturer = device.manufacturer;
            }
            if (device.model) {
                values.model_id = device.model;
            }
            if (device.operatingSystem) {
                values.os = device.operatingSystem;
            }
            if (device.osVersion) {
                values.os_version = device.osVersion;
            }
            
            // Hardware specifications
            if (device.physicalMemoryInBytes) {
                values.ram = Math.round(device.physicalMemoryInBytes / (1024 * 1024 * 1024)) + ' GB';
            }
            if (device.totalStorageSpaceInBytes) {
                values.disk_space = Math.round(device.totalStorageSpaceInBytes / (1024 * 1024 * 1024)) + ' GB';
            }
            
            // Network information
            if (device.wiFiMacAddress) {
                values.mac_address = device.wiFiMacAddress;
            }
            
            // Management information
            if (device.complianceState) {
                values.compliance_state = device.complianceState;
            }
            if (device.managementState) {
                values.install_status = this._mapManagementState(device.managementState);
            }
            
            // Asset information from DeviceHub (if correlated)
            if (asset) {
                if (asset.assetTag) {
                    values.asset_tag = asset.assetTag;
                }
                if (asset.purchaseInfo && asset.purchaseInfo.purchasePrice) {
                    values.cost = asset.purchaseInfo.purchasePrice;
                }
                if (asset.purchaseInfo && asset.purchaseInfo.purchaseDate) {
                    values.purchase_date = asset.purchaseInfo.purchaseDate;
                }
                if (asset.purchaseInfo && asset.purchaseInfo.warrantyExpiration) {
                    values.warranty_expiration = asset.purchaseInfo.warrantyExpiration;
                }
                if (asset.location && asset.location.building) {
                    values.location = asset.location.building;
                }
                if (asset.assignedTo && asset.assignedTo.name) {
                    values.assigned_to = asset.assignedTo.name;
                }
                if (asset.assignedTo && asset.assignedTo.department) {
                    values.department = asset.assignedTo.department;
                }
            }
            
            // Enrollment and sync information
            if (device.enrolledDateTime) {
                values.first_discovered = device.enrolledDateTime;
            }
            if (device.lastSyncDateTime) {
                values.last_discovered = device.lastSyncDateTime;
            }
            
            // Set operational status
            values.operational_status = 'Operational';
            
            // Add lookup criteria for identification
            if (device.serialNumber) {
                payload.items[0].lookup.push({
                    serial_number: device.serialNumber
                });
            }
            
            return payload;
            
        } catch (e) {
            gs.error('[' + this.LOG_SOURCE + '] Error building IRE payload: ' + e.message);
            return null;
        }
    },

    /**
     * Submit payload to ServiceNow IRE API
     * @param {Object} payload - IRE API payload
     * @returns {Object} IRE API response
     */
    _submitToIRE: function(payload) {
        try {
            var request = new sn_ws.RESTMessageV2();
            request.setEndpoint(gs.getProperty('glide.servlet.uri') + this.IRE_ENDPOINT);
            request.setHttpMethod('POST');
            request.setRequestHeader('Accept', 'application/json');
            request.setRequestHeader('Content-Type', 'application/json');
            
            // Use current user's credentials for internal API call
            request.setBasicAuth(gs.getUserName(), gs.getSession().getToken());
            
            request.setRequestBody(JSON.stringify(payload));
            
            var response = request.execute();
            var httpStatus = response.getStatusCode();
            var responseBody = response.getBody();
            
            if (httpStatus == 200 || httpStatus == 201) {
                var result = JSON.parse(responseBody);
                return {
                    success: true,
                    created: httpStatus == 201,
                    sysId: result.result ? result.result.sys_id : null,
                    response: result
                };
            } else {
                gs.error('[' + this.LOG_SOURCE + '] IRE API error: Status ' + httpStatus + ', Body: ' + responseBody);
                return {
                    success: false,
                    error: 'HTTP ' + httpStatus + ': ' + responseBody
                };
            }
            
        } catch (e) {
            gs.error('[' + this.LOG_SOURCE + '] Error submitting to IRE: ' + e.message);
            return {
                success: false,
                error: e.message
            };
        }
    },

    /**
     * Determine appropriate CI class based on device information
     * @param {Object} device - Intune device object
     * @param {Object} asset - DeviceHub asset object (optional)
     * @returns {String} CI class name
     */
    _getCIClass: function(device, asset) {
        // Check DeviceHub asset category first
        if (asset && asset.category) {
            switch (asset.category.toLowerCase()) {
                case 'chromebook':
                    return 'cmdb_ci_computer';
                case 'laptop':
                    return 'cmdb_ci_computer';
                case 'desktop':
                    return 'cmdb_ci_computer';
                case 'tablet':
                    return 'cmdb_ci_computer';
                case 'interactive display':
                    return 'cmdb_ci_peripheral';
                default:
                    return 'cmdb_ci_computer';
            }
        }
        
        // Fall back to Intune device type
        if (device.deviceType) {
            switch (device.deviceType.toLowerCase()) {
                case 'chromeos':
                case 'windowsrt':
                case 'desktop':
                case 'macmdm':
                    return 'cmdb_ci_computer';
                case 'iphone':
                case 'android':
                    return 'cmdb_ci_mobile_device';
                default:
                    return 'cmdb_ci_computer';
            }
        }
        
        // Default to computer
        return 'cmdb_ci_computer';
    },

    /**
     * Map Intune management state to ServiceNow install status
     * @param {String} managementState - Intune management state
     * @returns {String} ServiceNow install status
     */
    _mapManagementState: function(managementState) {
        switch (managementState.toLowerCase()) {
            case 'managed':
                return 'Installed';
            case 'retirepending':
                return 'Retiring';
            case 'wiPending':
                return 'Retiring';
            case 'unhealthy':
                return 'Maintenance';
            default:
                return 'Installed';
        }
    },

    /**
     * Generate summary report of the integration process
     * @param {Array} intuneDevices - Intune devices
     * @param {Array} deviceHubAssets - DeviceHub assets
     * @param {Array} correlatedData - Correlated data
     * @param {Object} ireResults - IRE processing results
     * @param {Date} startTime - Process start time
     * @returns {Object} Summary report
     */
    _generateSummary: function(intuneDevices, deviceHubAssets, correlatedData, ireResults, startTime) {
        var endTime = new Date();
        var duration = endTime.getTime() - startTime.getTime();
        
        var matchedItems = 0;
        for (var i = 0; i < correlatedData.length; i++) {
            if (correlatedData[i].correlationStatus !== 'no_match') {
                matchedItems++;
            }
        }
        
        return {
            success: true,
            startTime: startTime.toString(),
            endTime: endTime.toString(),
            duration: duration + ' ms',
            sources: {
                intune: {
                    endpoint: this.INTUNE_ENDPOINT,
                    devicesFound: intuneDevices.length
                },
                deviceHub: {
                    endpoint: this.DEVICEHUB_ENDPOINT,
                    assetsFound: deviceHubAssets.length
                }
            },
            correlation: {
                totalDevices: intuneDevices.length,
                matchedDevices: matchedItems,
                unmatchedDevices: intuneDevices.length - matchedItems,
                matchRate: ((matchedItems / intuneDevices.length) * 100).toFixed(2) + '%'
            },
            ire: ireResults,
            recommendations: this._generateRecommendations(correlatedData, ireResults)
        };
    },

    /**
     * Generate recommendations based on integration results
     * @param {Array} correlatedData - Correlated data
     * @param {Object} ireResults - IRE processing results
     * @returns {Array} Array of recommendation strings
     */
    _generateRecommendations: function(correlatedData, ireResults) {
        var recommendations = [];
        
        var unmatchedCount = 0;
        for (var i = 0; i < correlatedData.length; i++) {
            if (correlatedData[i].correlationStatus === 'no_match') {
                unmatchedCount++;
            }
        }
        
        if (unmatchedCount > 0) {
            recommendations.push('Consider improving serial number data quality - ' + unmatchedCount + ' devices could not be correlated with DeviceHub assets');
        }
        
        if (ireResults.errors > 0) {
            recommendations.push('Review IRE processing errors - ' + ireResults.errors + ' items failed to process');
        }
        
        if (ireResults.created > ireResults.updated) {
            recommendations.push('Many new CIs were created (' + ireResults.created + ') - verify identification rules are working correctly');
        }
        
        return recommendations;
    },

    /**
     * Utility method to test API connectivity
     * @returns {Object} Connectivity test results
     */
    testConnectivity: function() {
        try {
            var results = {
                intuneAPI: false,
                deviceHubAPI: false,
                errors: []
            };
            
            // Test Intune API
            try {
                var intuneRequest = new sn_ws.RESTMessageV2();
                intuneRequest.setEndpoint(this.INTUNE_ENDPOINT + '?$top=1');
                intuneRequest.setHttpMethod('GET');
                intuneRequest.setRequestHeader('Accept', 'application/json');
                
                var intuneResponse = intuneRequest.execute();
                if (intuneResponse.getStatusCode() == 200) {
                    results.intuneAPI = true;
                } else {
                    results.errors.push('Intune API returned status ' + intuneResponse.getStatusCode());
                }
            } catch (e) {
                results.errors.push('Intune API error: ' + e.message);
            }
            
            // Test DeviceHub API
            try {
                var deviceHubRequest = new sn_ws.RESTMessageV2();
                deviceHubRequest.setEndpoint(this.DEVICEHUB_ENDPOINT + '?limit=1');
                deviceHubRequest.setHttpMethod('GET');
                deviceHubRequest.setRequestHeader('Accept', 'application/json');
                
                var deviceHubResponse = deviceHubRequest.execute();
                if (deviceHubResponse.getStatusCode() == 200) {
                    results.deviceHubAPI = true;
                } else {
                    results.errors.push('DeviceHub API returned status ' + deviceHubResponse.getStatusCode());
                }
            } catch (e) {
                results.errors.push('DeviceHub API error: ' + e.message);
            }
            
            return results;
            
        } catch (e) {
            return {
                intuneAPI: false,
                deviceHubAPI: false,
                errors: ['Test connectivity error: ' + e.message]
            };
        }
    },

    type: 'DOE_HardwareAssetIntegration'
};