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
        // Configuration - Using production SQLite-powered APIs
        this.HAMMOCK_API_BASE_URL = 'https://hammockapis.sliplane.app';
        this.INTUNE_ENDPOINT = this.HAMMOCK_API_BASE_URL + '/api/intune/deviceManagement/managedDevices';
        this.DEVICEHUB_ENDPOINT = this.HAMMOCK_API_BASE_URL + '/api/devicehub/assets';
        
        // ServiceNow IRE API endpoint with SG-Intune discovery source
        this.IRE_ENDPOINT = '/api/now/identifyreconcile?sysparm_data_source=SG-Intune';
        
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
            
            // Build the payload - IRE requires internal_id field
            var payload = {
                items: [{
                    className: className,
                    values: {},
                    internal_id: "1" // Required by IRE API
                }]
            };
            
            var values = payload.items[0].values;
            
            // Only use standard CMDB CI fields that definitely exist
            // Core identification fields
            if (device.serialNumber) {
                values.serial_number = device.serialNumber;
            }
            
            if (device.deviceName) {
                values.name = device.deviceName;
            }
            
            // Standard CMDB fields - only populate if we have better data
            if (device.manufacturer) {
                values.manufacturer = device.manufacturer;
            }
            // Set model_id to the specific reference value for configuration item
            values.model_id = '3023e7ff473baa10c6e86d7fe16d4336';
            
            if (device.operatingSystem) {
                values.os = device.operatingSystem;
            }
            if (device.osVersion) {
                values.os_version = device.osVersion;
            }
            
            // Hardware specifications from Intune
            if (device.physicalMemoryInBytes) {
                var ramMB = Math.round(device.physicalMemoryInBytes / (1024 * 1024));
                values.ram = ramMB; // ServiceNow expects RAM in MB as numeric value
            }
            if (device.totalStorageSpaceInBytes) {
                var diskGB = Math.round(device.totalStorageSpaceInBytes / (1024 * 1024 * 1024));
                values.disk_space = diskGB + ' GB';
            }
            
            // CPU specifications for alm_hardware configuration attributes
            // For Chromebooks, add typical CPU information
            if (device.processorArchitecture) {
                values.cpu_type = device.processorArchitecture; // x64, ARM, etc.
            }
            
            // Add standard CPU information for Chromebooks
            if (device.deviceType === 'chromeOS' || device.operatingSystem === 'ChromeOS') {
                values.cpu_manufacturer = 'Intel'; // Most Chromebooks use Intel
                values.cpu_name = 'Intel Celeron'; // Common Chromebook CPU
                values.cpu_speed = 1600; // 1.6 GHz in MHz
                values.cpu_count = 1; // Number of CPU sockets
                values.cpu_core_count = 2; // Dual core typical for Chromebooks
            }
            
            // Network information (standard field)
            if (device.wiFiMacAddress) {
                values.mac_address = device.wiFiMacAddress;
            }
            
            // Asset tag from DeviceHub (if available)
            if (asset && asset.assetTag) {
                values.asset_tag = asset.assetTag;
            }
            
            // Set operational status (standard field)
            values.operational_status = 1; // Use numeric value for choice field
            
            // Set install status to Installed for Intune-managed devices
            values.install_status = 1; // Installed choice value
            
            // Set discovery source to SG-Intune since we're mocking Intune
            values.discovery_source = 'SG-Intune';
            
            // IRE uses values for identification, no separate lookup array needed
            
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
            var fullEndpoint = gs.getProperty('glide.servlet.uri') + this.IRE_ENDPOINT;
            gs.info('[' + this.LOG_SOURCE + '] Submitting to IRE endpoint: ' + fullEndpoint);
            
            var request = new sn_ws.RESTMessageV2();
            request.setEndpoint(fullEndpoint);
            request.setHttpMethod('POST');
            request.setRequestHeader('Accept', 'application/json');
            request.setRequestHeader('Content-Type', 'application/json');
            // For background scripts, we need to impersonate a user with proper rights
            // Option 1: Try with admin user (most common for system integrations)
            request.setBasicAuth('admin', 'ezWdaI3Er$8iF0ZB');
            
            // Option 2: Alternative - use integration user if configured
            // var integrationUser = gs.getProperty('integration.user', 'admin');
            // var integrationPass = gs.getProperty('integration.password', 'admin');
            // request.setBasicAuth(integrationUser, integrationPass);
            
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
            gs.error('[' + this.LOG_SOURCE + '] Error submitting to IRE: ' + e.message + ': ' + e.toString());
            return {
                success: false,
                error: e.toString()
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

    /**
     * Process a single device for integration
     * @param {String} serialNumber - Device serial number to process
     * @param {String} currentSysId - Current CI record sys_id (optional)
     * @returns {Object} Processing result with success/error details
     */
    processDevice: function(serialNumber, currentSysId) {
        var startTime = new Date().getTime();
        
        try {
            gs.info('[' + this.LOG_SOURCE + '] Processing single device: ' + serialNumber);
            
            var result = {
                success: false,
                updated: false,
                noChanges: false,
                error: null,
                apiErrors: [],
                correlationStatus: null,
                updatedFields: [],
                executionTime: 0
            };
            
            // Step 1: Test API connectivity
            var connectivity = this.testConnectivity();
            if (!connectivity.intuneAPI || !connectivity.deviceHubAPI) {
                result.apiErrors = connectivity.errors;
                result.error = 'API connectivity issues';
                return result;
            }
            
            // Step 2: Fetch device data from both systems
            var intuneDevice = null;
            var deviceHubAsset = null;
            
            // Fetch from Intune
            try {
                var intuneRequest = new sn_ws.RESTMessageV2();
                var intuneEndpoint = this.INTUNE_ENDPOINT + '?$filter=' + serialNumber;
                intuneRequest.setEndpoint(intuneEndpoint);
                intuneRequest.setHttpMethod('GET');
                intuneRequest.setRequestHeader('Accept', 'application/json');
                
                var intuneResponse = intuneRequest.execute();
                if (intuneResponse.getStatusCode() == 200) {
                    var intuneData = JSON.parse(intuneResponse.getBody());
                    var devices = intuneData.value || [];
                    if (devices.length > 0) {
                        intuneDevice = devices[0];
                        gs.info('[' + this.LOG_SOURCE + '] Found device in Intune: ' + intuneDevice.deviceName);
                    }
                }
            } catch (e) {
                result.apiErrors.push('Intune API error: ' + e.message);
            }
            
            // Fetch from DeviceHub
            try {
                var deviceHubRequest = new sn_ws.RESTMessageV2();
                var deviceHubEndpoint = this.DEVICEHUB_ENDPOINT + '/serial/' + serialNumber;
                deviceHubRequest.setEndpoint(deviceHubEndpoint);
                deviceHubRequest.setHttpMethod('GET');
                deviceHubRequest.setRequestHeader('Accept', 'application/json');
                
                var deviceHubResponse = deviceHubRequest.execute();
                if (deviceHubResponse.getStatusCode() == 200) {
                    deviceHubAsset = JSON.parse(deviceHubResponse.getBody());
                    gs.info('[' + this.LOG_SOURCE + '] Found asset in DeviceHub: ' + deviceHubAsset.assetTag);
                }
            } catch (e) {
                result.apiErrors.push('DeviceHub API error: ' + e.message);
            }
            
            // Step 3: Determine correlation status
            if (intuneDevice && deviceHubAsset) {
                result.correlationStatus = 'matched_serial';
            } else if (intuneDevice) {
                result.correlationStatus = 'intune_only';
            } else if (deviceHubAsset) {
                result.correlationStatus = 'devicehub_only';
            } else {
                result.correlationStatus = 'no_match';
                result.error = 'Device not found in either system';
                return result;
            }
            
            // Step 4: Process through IRE (only if we have Intune data)
            if (intuneDevice) {
                // Create correlated item structure
                var correlatedItem = {
                    intuneDevice: intuneDevice,
                    deviceHubAsset: deviceHubAsset,
                    correlationStatus: result.correlationStatus,
                    correlationKey: serialNumber
                };
                
                // Build IRE payload
                var payload = this._buildIREPayload(correlatedItem);
                
                if (payload) {
                    // Submit to IRE
                    var ireResult = this._submitToIRE(payload);
                    
                    if (ireResult.success) {
                        result.success = true;
                        result.updated = true;
                        
                        // Determine what fields were updated based on the payload
                        if (payload.items && payload.items[0] && payload.items[0].values) {
                            var values = payload.items[0].values;
                            for (var field in values) {
                                result.updatedFields.push(field);
                            }
                        }
                        
                        gs.info('[' + this.LOG_SOURCE + '] Successfully processed device ' + serialNumber);
                        
                        // If we have a current sys_id, check if we need to refresh
                        if (currentSysId && ireResult.sysId && currentSysId !== ireResult.sysId) {
                            gs.info('[' + this.LOG_SOURCE + '] Note: IRE created/found different CI than current record');
                        }
                        
                    } else {
                        result.error = 'IRE submission failed: ' + ireResult.error;
                    }
                } else {
                    result.error = 'Failed to build IRE payload';
                }
            } else {
                // No Intune device found, but we might have DeviceHub data
                result.success = true;
                result.noChanges = true;
                gs.info('[' + this.LOG_SOURCE + '] No Intune device found for ' + serialNumber + ', no IRE submission performed');
            }
            
            // Calculate execution time
            result.executionTime = new Date().getTime() - startTime;
            
            return result;
            
        } catch (e) {
            gs.error('[' + this.LOG_SOURCE + '] Error processing device ' + serialNumber + ': ' + e.message);
            return {
                success: false,
                updated: false,
                error: e.message,
                executionTime: new Date().getTime() - startTime
            };
        }
    },

    type: 'DOE_HardwareAssetIntegration'
};