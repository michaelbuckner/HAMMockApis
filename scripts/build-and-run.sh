#!/bin/bash

# Build and run the DOE Mock APIs Docker container

echo "🔨 Building DOE Mock APIs Docker image..."
docker build -t doe-mock-apis .

if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    
    echo "🚀 Starting container on port 3200..."
    docker run -p 3200:3200 --name doe-mock-apis-container doe-mock-apis
    
    echo "🌐 API should be available at:"
    echo "   - Documentation: http://localhost:3200"
    echo "   - Intune API: http://localhost:3200/api/intune"
    echo "   - DeviceHub API: http://localhost:3200/api/devicehub"
else
    echo "❌ Build failed!"
    exit 1
fi