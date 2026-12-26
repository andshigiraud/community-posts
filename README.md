# Community Posts

A community forum where signed-in users can share posts, comment, and upvote what they like. Built as a course project for a web development class at Florida Atlantic University.

**Live demo:** https://community-post.netlify.app/

![Screenshot](./src/assets/community.gif)

## Features
- Sign up, log in, and log out with Google or email/password (including password reset)
- Create, edit, and delete posts with a title, text, and an optional image URL
- Comment on posts and upvote them, with timestamps on posts and comments
- Only the creator of a post can edit or delete it, and only signed-in users can post
- Search, sort, and filter the feed by post type (Question, Opinion, Discussion, News)
- Light/dark theme and a layout that works on mobile

## Tech stack
React, React Router, Supabase (PostgreSQL + Auth), Google OAuth, Vite, deployed on Netlify

## Run it locally
1. Clone the repo: `git clone https://github.com/andshigiraud/community-posts.git`
2. Install dependencies: `npm install`
3. Create a `.env` file with your own Supabase URL and anon key:
   ```
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_KEY=your-anon-key
   ```
4. Start the dev server: `npm run dev`

## What I learned
Setting up Google login with Supabase Auth taught me how OAuth redirects and sessions work, and I learned to check the logged-in user against each post's owner so only the creator can edit or delete it.
