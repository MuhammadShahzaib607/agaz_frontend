# AGAZ (Apna Ghar Apni Zameen) - Mobile App

A high-performance, cross-platform mobile application built with Expo for a seamless property buying and selling experience.

## Description

This is the frontend of a comprehensive real estate solution. It provides a smooth and native feel on both Android and iOS, allowing users to browse listings, filter through thousands of properties, and manage their personal profiles. The app focuses on speed, modern UI transitions, and an intuitive user journey.

## Tech Stack

* **Framework:** Expo (React Native)
* **Navigation:** Expo Router (File-based routing)
* **Animations:** React Native Reanimated & Expo Haptics
* **Storage:** Async Storage (for local session persistence)
* **Icons & UI:** Expo Vector Icons & Linear Gradient
* **Data Fetching:** Axios

## Core Features

* **Advanced Property Browsing:** A clean, image-heavy interface for exploring properties with fast loading powered by `expo-image`.
* **Personalized Dashboard:** A customized area for users to track their own listings and view their "Saved" or favorite properties.
* **Smart Filtering:** A multi-step search and filter system using `react-native-picker` and custom input components.
* **Interactive UI:** Smooth transitions and gesture-based interactions using `react-native-gesture-handler` and `reanimated`.
* **Media Integration:** Built-in support for users to pick and upload property photos directly from their gallery.
* **Native Feedback:** Haptic feedback on interactions to provide a premium, tactile mobile experience.

> [!WARNING]  
> **Proprietary Code:** This repository contains a private project developed for a specific company. Copying, distributing, or using this code for personal or commercial purposes is strictly prohibited. Access is provided for portfolio review and evaluation only.

## Architecture and Data Flow

* **Routing:** Uses `expo-router` for clean, file-based navigation, making the app structure easy to maintain and scale.
* **Global State & Persistence:** User sessions and tokens are managed via `AsyncStorage` to ensure the user stays logged in across app restarts.
* **API Integration:** Centralized Axios configuration to handle requests to the backend, including automatic injection of JWT tokens for protected routes.
* **Optimized Rendering:** Uses `react-native-screens` and `safe-area-context` to ensure the UI looks perfect and performs natively on all screen sizes and notch designs.
