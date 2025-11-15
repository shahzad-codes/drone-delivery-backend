# Drone Delivery Management Backend

A REST API backend for managing drone delivery operations. Built with Node.js, Express, Sequelize ORM, and MySQL.

## Features

The API supports three user types: admin, enduser, and drone. All endpoints require JWT authentication except the login endpoint.

**Drones can:**
- Reserve the nearest available job
- Grab orders from origin locations or broken drones
- Mark orders as delivered or failed
- Mark themselves as broken (automatically creates a handoff job)
- Update their location with latitude and longitude
- Get details on their currently assigned order

**Endusers can:**
- Submit orders with origin and destination coordinates
- Withdraw orders that haven't been picked up yet
- Get order details including current progress, location, and ETA

**Admins can:**
- Get multiple orders in bulk
- Change order origin or destination
- Get a list of all drones
- Mark drones as broken or fixed

**System features:**
- Automatic handoff job creation when a drone breaks
- Nearest drone assignment using distance calculation
- Distance-based ETA calculation
- Real-time order tracking with progress percentage

## Prerequisites

- Node.js (v14 or higher)
- MySQL running locally
- npm

## Installation

1. Clone the repository and navigate to the project directory.

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your MySQL credentials:
```
PORT=3000
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-change-in-production
DB_SERVER=localhost
DB_DATABASE=DroneDeliveryDB
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_PORT=3306
```

4. Start MySQL and create the database (if needed):
```bash
brew services start mysql
mysql -u root -p -e "CREATE DATABASE DroneDeliveryDB;"
```

The database tables will be created automatically by Sequelize when you start the server.

5. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

The server runs on `http://localhost:3000` by default.

## API Endpoints

### Authentication

**POST /auth/login**
Get a JWT token by providing name and user type.

Request body:
```json
{
  "name": "username",
  "type": "admin|enduser|drone"
}
```

### Drone Endpoints

All drone endpoints require authentication with a drone user token.

**POST /drones/jobs/reserve**
Reserve the nearest available job.

**POST /drones/orders/:orderId/grab**
Grab an assigned order.

**PUT /drones/orders/:orderId/status**
Mark an order as delivered or failed.

Request body:
```json
{
  "status": "delivered|failed"
}
```

**POST /drones/status/broken**
Mark the drone as broken. If the drone has an assigned order, a handoff job will be created automatically.

**POST /drones/location**
Update drone location (heartbeat).

Request body:
```json
{
  "latitude": 40.7128,
  "longitude": -74.0060
}
```

**GET /drones/current-order**
Get details on the currently assigned order.

### Enduser Endpoints

All enduser endpoints require authentication with an enduser token.

**POST /endusers/orders**
Submit a new order.

Request body:
```json
{
  "originLatitude": 40.7128,
  "originLongitude": -74.0060,
  "destinationLatitude": 40.7589,
  "destinationLongitude": -73.9851
}
```

**DELETE /endusers/orders/:orderId**
Withdraw a pending order.

**GET /endusers/orders/:orderId**
Get order details including progress, current location, and ETA.

### Admin Endpoints

All admin endpoints require authentication with an admin token.

**GET /admin/orders?limit=100&offset=0**
Get multiple orders in bulk. Supports pagination with limit and offset query parameters.

**PUT /admin/orders/:orderId**
Update order origin or destination.

Request body:
```json
{
  "originLatitude": 40.7000,
  "originLongitude": -74.0000,
  "destinationLatitude": 40.7500,
  "destinationLongitude": -73.9800
}
```

**GET /admin/drones**
Get a list of all drones.

**PUT /admin/drones/:droneId/status**
Update drone status.

Request body:
```json
{
  "status": "available|busy|broken|fixed"
}
```

## Authentication

All endpoints except `/auth/login` and `/health` require a Bearer token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Testing

Run the test suite:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

Generate test coverage report:
```bash
npm test
```

## Database Schema

The database schema is managed by Sequelize ORM. Tables are automatically created when the server starts.

**Users Table**
- id (INT, Primary Key)
- name (VARCHAR(255), Unique)
- type (ENUM) - 'admin', 'enduser', or 'drone'
- createdAt (DATETIME)

**Drones Table**
- id (INT, Primary Key)
- userId (INT, Foreign Key to Users)
- status (ENUM) - 'available', 'busy', or 'broken'
- currentLatitude (FLOAT)
- currentLongitude (FLOAT)
- assignedOrderId (INT, Nullable, Foreign Key to Orders)
- lastHeartbeat (DATETIME)

**Orders Table**
- id (INT, Primary Key)
- enduserId (INT, Foreign Key to Users)
- originLatitude (FLOAT)
- originLongitude (FLOAT)
- destinationLatitude (FLOAT)
- destinationLongitude (FLOAT)
- status (ENUM) - 'pending', 'assigned', 'in_transit', 'delivered', 'failed', 'withdrawn'
- assignedDroneId (INT, Nullable, Foreign Key to Drones)
- createdAt (DATETIME)
- updatedAt (DATETIME)
- eta (DATETIME, Nullable)
- isHandoffJob (BOOLEAN) - Indicates if this is a handoff job from a broken drone
- brokenDroneId (INT, Nullable, Foreign Key to Drones)

## Architecture

The codebase follows a layered architecture:

- **Controllers**: Handle HTTP requests and responses
- **Services**: Contain business logic
- **Routes**: Define API endpoints and apply middleware
- **Middleware**: Handle authentication, authorization, validation, and rate limiting
- **Models**: Sequelize ORM models for User, Drone, and Order
- **Config**: Database configuration and initialization
- **Utils**: Helper functions for JWT, location calculations, and error handling

## Technology Stack

- Node.js with Express.js
- Sequelize ORM for database operations
- MySQL database
- JWT for authentication
- Jest for testing

## Key Features

**Nearest Drone Assignment**
When a drone reserves a job, the system finds the nearest pending order to the drone's current location using the Haversine distance formula.

**ETA Calculation**
ETA is calculated based on distance using an average drone speed of 50 km/h.

**Broken Drone Handoff**
When a drone is marked as broken:
1. If it has an assigned order, a new handoff job is created at the drone's current location
2. The original order is marked as failed
3. Another drone can pick up the handoff job through the normal reservation process

## Error Handling

The API returns standard HTTP status codes:
- 200 - Success
- 201 - Created
- 400 - Bad Request
- 401 - Unauthorized
- 403 - Forbidden
- 404 - Not Found
- 500 - Internal Server Error

## License

ISC

