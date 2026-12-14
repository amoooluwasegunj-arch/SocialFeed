
# SocialFeed

A social media web application for sharing posts, discovering content, and engaging with a community.

## About the Project

SocialFeed is a web-based social feed application developed by John Amoo. It provides a simple interface where community members can create posts, share image links, interact with posts, and participate in conversations.

The project demonstrates front-end development and back-end development using HTML5, CSS3, JavaScript, and Node.js.


## Screenshots

### SocialFeed Homepage

![SocialFeed Homepage](screenshots/socialfeed-home.png)


## Features

- Create and publish text posts.
- Share posts with image URLs.
- Browse and search community posts.
- Like and unlike posts.
- Add comments to posts.
- Share posts using available device-sharing features.
- Store posts, likes, and comments in an SQLite database.
- Refresh the news feed.

## Technologies Used

### Core Technologies
- HTML5
- CSS3
- JavaScript
- Node.js

### Backend and Database
- Express.js
- SQLite
- better-sqlite3

## Installation and Setup

### Prerequisites

Make sure you have installed:
- Node.js
- npm

### 1. Clone the repository

```bash
git clone https://github.com/amoooluwasegunj-arch/SocialFeed.git
```

### 2. Enter the project directory

```bash
cd SocialFeed
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the application

```bash
npm start
```

### 5. Open in your browser

Visit:

http://localhost:3000

## Project Structure

```text
SocialFeed/
├── index.html
├── style.css
├── script.js
├── server.js
├── database.js
├── package.json
└── package-lock.json
```

## Database

SocialFeed uses SQLite to store application data, including posts, likes, and comments.

The database is initialized automatically when the application starts.

## Current Scope

This is a demonstration social feed application. Image sharing currently uses image URLs rather than direct image-file uploads. User registration and login are not included in the current version.

## Author

**John Amoo**

GitHub: https://github.com/amoooluwasegunj-arch

## Project Repository

https://github.com/amoooluwasegunj-arch/SocialFeed
