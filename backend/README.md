# AGAZ (Apna Ghar Apni Zameen) - Backend

A robust and secure REST API designed to power a real-time real estate mobile application.

## Description

This is the backend service for a full-featured real estate application. It manages everything from user authentication to complex property filtering and admin controls. The system is built with security in mind, ensuring that only verified users can interact with property data, save their favorites, and manage their listings.

## Tech Stack

* **Runtime:** Node.js
* **Framework:** Express.js
* **Database:** MongoDB with Mongoose
* **Security:** JSON Web Tokens (JWT), CORS, Bcrypt

## Core Features

* **Secure Authentication:** Complete Signup and Login flow with JWT-based session management.
* **Smart Property Views:** Features a specialized tracking system that counts unique views. Even if a user visits a property multiple times, it only records a single unique view.
* **Advanced Property Management:** Users can list, edit, and delete their own properties, while Admins have special routes to verify and feature listings.
* **Favorites System:** Users can save and unsave properties to their "My Favorites" list for quick access later.
* **Complex Filtering:** A powerful search and filter API that allows users to find properties based on specific criteria.
* **Protected Routes:** Every sensitive API endpoint is protected by a token verification middleware to ensure data privacy.

> [!WARNING]  
> **Proprietary Code:** This repository contains a private project developed for a specific company. Copying, distributing, or using this code for personal or commercial purposes is strictly prohibited. Access is provided for portfolio review and evaluation only.

## Architecture and Data Flow

* **Middleware Layer:** A central `verifyToken` middleware intercepts every request to validate the user's identity before touching the database.
* **Data Flow:** 
    1. The Mobile App sends a request with a Bearer token.
    2. The Backend validates the token and extracts the User ID.
    3. The Controller processes the business logic (e.g., unique view counting or property filtering).
    4. Mongoose models interact with MongoDB to fetch or update records.
* **Admin vs. User Logic:** The API separates standard user actions from administrative tasks (like verifying properties) to maintain a clean and secure ecosystem.
