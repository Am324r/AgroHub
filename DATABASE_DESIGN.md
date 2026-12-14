# AgroHub — MongoDB Database Design

NETW708 submission requirement 3: collections, fields and relationships. This document describes the submitted Mongoose schemas. It contains no customer records or credentials.

## Relationships

- Orders reference Users through `customer` and Products through `items.product`. Each order embeds accepted item details so later catalogue edits do not change old orders.
- Greenhouses and Hangars embed rental requests. Each request references its customer in Users.
- Previous Contracts reference their customer and sheep product, with saved name/price details.
- Product reservation entries connect an order to its reserved stock.
- MongoDB stores references as ObjectIds. Mongoose `populate()` retrieves related names for protected screens.

## users

Mongoose model: `User`

| Field | Type | Rules / meaning |
| --- | --- | --- |
| `name` | String | Required; Trimmed |
| `email` | String | Required; Unique; Lowercase; Trimmed; Format validated |
| `password` | String | Required; bcrypt hash, never plaintext |
| `role` | String | Allowed: customer, admin |
| `_id` | ObjectId | MongoDB document identifier |
| `createdAt` | Date | Automatic timestamp |
| `updatedAt` | Date | Automatic timestamp |
| `__v` | Number | Version number |

Indexes: `{"email":1}` (unique).

## products

Mongoose model: `Product`

| Field | Type | Rules / meaning |
| --- | --- | --- |
| `name` | String | Required; Trimmed |
| `category` | String | Required; Allowed: sheep, grass, seedling, other |
| `description` | String | Trimmed |
| `price` | Number | Required; Minimum 0 |
| `quantity` | Number | Required; Minimum 0 |
| `unit` | String | Allowed: kg, piece, bag, litre |
| `minWeightKg` | Number | Minimum 0.01 |
| `maxWeightKg` | Number | Minimum 0.01 |
| `reservations` | Array | Optional or validated by request handler |
| `reservations[].orderId` | ObjectId | Optional or validated by request handler |
| `reservations[].quantity` | Number | Optional or validated by request handler |
| `_id` | ObjectId | MongoDB document identifier |
| `createdAt` | Date | Automatic timestamp |
| `updatedAt` | Date | Automatic timestamp |
| `__v` | Number | Version number |

## orders

Mongoose model: `Order`

| Field | Type | Rules / meaning |
| --- | --- | --- |
| `customer` | ObjectId | Required; References User |
| `requestKey` | String | Required |
| `phone` | String | Required |
| `address` | String | Required |
| `items` | Array | Optional or validated by request handler |
| `items[].product` | ObjectId | Optional or validated by request handler |
| `items[].name` | String | Optional or validated by request handler |
| `items[].category` | String | Optional or validated by request handler |
| `items[].quantity` | Number | Optional or validated by request handler |
| `items[].unitPrice` | Number | Optional or validated by request handler |
| `items[].unit` | String | Allowed: kg, piece, bag, litre |
| `items[].lineTotal` | Number | Optional or validated by request handler |
| `items[].minWeightKg` | Number | Optional or validated by request handler |
| `items[].maxWeightKg` | Number | Optional or validated by request handler |
| `total` | Number | Required |
| `estimated` | Boolean | Optional or validated by request handler |
| `status` | String | Allowed: processing, pending, confirmed, delivered, cancelling, cancelled, failed |
| `failure` | String | Optional or validated by request handler |
| `_id` | ObjectId | MongoDB document identifier |
| `createdAt` | Date | Automatic timestamp |
| `updatedAt` | Date | Automatic timestamp |
| `__v` | Number | Version number |

Indexes: `{"customer":1,"requestKey":1}` (unique).

## greenhouses

Mongoose model: `Greenhouse`

| Field | Type | Rules / meaning |
| --- | --- | --- |
| `name` | String | Required; Max length 100; Trimmed |
| `size` | Number | Required; Minimum 0.01 |
| `monthlyPrice` | Number | Required; Minimum 0 |
| `status` | String | Allowed: available, busy, maintenance |
| `rentals` | Array | Optional or validated by request handler |
| `rentals[].customer` | ObjectId | Required; References User |
| `rentals[].seedling` | String | Required; Max length 100; Trimmed |
| `rentals[].phone` | String | Required |
| `rentals[].notes` | String | Max length 1000 |
| `rentals[].startDate` | Date | Required |
| `rentals[].endDate` | Date | Required |
| `rentals[].durationMonths` | Number | Required; Minimum 1; Maximum 24 |
| `rentals[].proposedShare` | Number | Required; Minimum 0; Maximum 100 |
| `rentals[].expectedMonthlyPrice` | Number | Optional or validated by request handler |
| `rentals[].agreedShare` | Number | Optional or validated by request handler |
| `rentals[].agreedMonthlyPrice` | Number | Optional or validated by request handler |
| `rentals[].status` | String | Allowed: pending, approved, rejected, cancelled |
| `rentals[]._id` | ObjectId | MongoDB document identifier |
| `rentals[].createdAt` | Date | Automatic timestamp |
| `rentals[].updatedAt` | Date | Automatic timestamp |
| `_id` | ObjectId | MongoDB document identifier |
| `createdAt` | Date | Automatic timestamp |
| `updatedAt` | Date | Automatic timestamp |
| `__v` | Number | Version number |

## hangars

Mongoose model: `Hangar`

| Field | Type | Rules / meaning |
| --- | --- | --- |
| `name` | String | Required; Max length 100; Trimmed |
| `maxSheep` | Number | Required; Minimum 1 |
| `monthlyPrice` | Number | Required; Minimum 0 |
| `caretakerPercent` | Number | Required; Minimum 0; Maximum 100 |
| `feedingPercent` | Number | Required; Minimum 0; Maximum 100 |
| `status` | String | Allowed: available, busy, maintenance |
| `rentals` | Array | Optional or validated by request handler |
| `rentals[].customer` | ObjectId | Required; References User |
| `rentals[].sheepCount` | Number | Required; Minimum 1 |
| `rentals[].phone` | String | Required |
| `rentals[].notes` | String | Max length 1000 |
| `rentals[].startDate` | Date | Required |
| `rentals[].endDate` | Date | Required |
| `rentals[].durationMonths` | Number | Required; Minimum 1; Maximum 24 |
| `rentals[].feeding` | Boolean | Required |
| `rentals[].monthlyPrice` | Number | Required; Minimum 0 |
| `rentals[].caretakerPercent` | Number | Required; Minimum 0; Maximum 100 |
| `rentals[].feedingPercent` | Number | Required; Minimum 0; Maximum 100 |
| `rentals[].status` | String | Allowed: pending, approved, rejected, cancelled, completed |
| `rentals[].totalProfit` | Number | Optional or validated by request handler |
| `rentals[].farmProfitShare` | Number | Optional or validated by request handler |
| `rentals[].customerProfitShare` | Number | Optional or validated by request handler |
| `rentals[].totalRent` | Number | Optional or validated by request handler |
| `rentals[]._id` | ObjectId | MongoDB document identifier |
| `rentals[].createdAt` | Date | Automatic timestamp |
| `rentals[].updatedAt` | Date | Automatic timestamp |
| `_id` | ObjectId | MongoDB document identifier |
| `createdAt` | Date | Automatic timestamp |
| `updatedAt` | Date | Automatic timestamp |
| `__v` | Number | Version number |

## contracts

Mongoose model: `Contract`

| Field | Type | Rules / meaning |
| --- | --- | --- |
| `customer` | ObjectId | Required; References User |
| `product` | ObjectId | Required; References Product |
| `productName` | String | Required |
| `pricePerSheep` | Number | Required; Minimum 0 |
| `sheepCount` | Number | Required; Minimum 1 |
| `durationMonths` | Number | Required; Minimum 1; Maximum 24 |
| `totalInvestment` | Number | Required; Minimum 0 |
| `notes` | String | Trimmed |
| `status` | String | Allowed: pending, active, completed, rejected, cancelled |
| `customerSharePercent` | Number | Minimum 0; Maximum 100 |
| `startDate` | Date | Optional or validated by request handler |
| `totalProfit` | Number | Minimum 0 |
| `customerShare` | Number | Optional or validated by request handler |
| `farmShare` | Number | Optional or validated by request handler |
| `completedAt` | Date | Optional or validated by request handler |
| `_id` | ObjectId | MongoDB document identifier |
| `createdAt` | Date | Automatic timestamp |
| `updatedAt` | Date | Automatic timestamp |
| `__v` | Number | Version number |

## Business validation

- Sheep are priced per kg and require a positive minimum/maximum weight range. Other product units include kg, piece, bag and litre. Piece and bag quantities are whole numbers.
- The backend calculates order totals from saved product prices and checks stock before accepting an order.
- Only admins manage inventory and approve requests. Customers query only their own records.
- Approved rental periods cannot overlap. The end date is exclusive.
- Profit percentages are between 0 and 100; caretaker plus feeding percentage cannot exceed 100.
- JWT_SECRET and the database connection address are environment settings, not collection fields.
