# Use official Node.js runtime as base image
FROM node:18-alpine

# Install Python for database creation script
RUN apk add --no-cache python3 py3-pip sqlite curl

# Set working directory in container
WORKDIR /app

# Copy package.json and package-lock.json (if available)
COPY package*.json ./

# Install dependencies (including SQLite packages)
RUN npm ci --omit=dev && npm cache clean --force

# Copy database creation script
COPY create_database.py ./

# Copy ASN CSV file for database creation
COPY NYC_Chromebook_ASN_Import_350K.csv ./

# Copy application source code
COPY src/ ./src/

# Create SQLite database from CSV
RUN python3 create_database.py

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodeuser -u 1001 -G nodejs

# Change ownership of app directory to nodeuser
RUN chown -R nodeuser:nodejs /app

# Switch to non-root user
USER nodeuser

# Expose port 3200
EXPOSE 3200

# Health check for SQLite version
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -f http://localhost:3200/health || exit 1

# Start the SQLite-powered application
CMD ["node", "src/server-sqlite.js"]