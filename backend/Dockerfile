FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY src ./src
EXPOSE 4000
# Create tables, then start the API.
CMD ["sh", "-c", "node src/db/migrate.js && node src/server.js"]
