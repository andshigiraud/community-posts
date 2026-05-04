# Web Development Final Project - *Community Posts*

Netlify Link: https://community-post.netlify.app/


Submitted by: **Andshi Giraud**
ZNum: Z23674475

This web app: **It is a community website where users have to login in order to access the post area, they can create a post, delete, and comment on a post, and they are also allowed to vote on a post that they like.**

Time spent: **64** hours spent in total

## Required Features

The following **required** functionality is completed:


- [x] **Web app includes a create form that allows the user to create posts**
  - Form requires users to add a post title
  - Forms should have the option for users to add:
     - additional textual content
     - an image added as an external image URL
- [x] **Web app includes a home feed displaying previously created posts**
  -  TWeb app must include home feed displaying previously created posts
  - By default, each post on the posts feed should show only the post's:
    - creation time
    - title
    - upvotes count
  - Clicking on a post should direct the user to a new page for the selected post
- [x] **Users can view posts in different ways**
  - Each crewmate has an edit button that will take users to an update form for the relevant crewmate
  - Users can see the current attributes of their crewmate on the update form
  - After editing the crewmate's attribute values using the form, the user can immediately see those changes reflected in the update form and on the summary page 
- [x] **AUsers can interact with each post in different ways**
  - The app includes a separate post page for each created post when clicked, where any additional information is shown, including:
       - content
       - image
       - comments
  - Users can leave comments underneath a post on the post page
  - Each post includes an upvote button on the post page.
   - Each click increases the post's upvotes count by one
   - Users can upvote any post any number of times
  - [x] **A post that a user previously created can be edited or deleted from its post pages**
    - After a user creates a new post, they can go back and edit the post
    - A previously created post can be deleted from its post page

The following **optional** features are implemented:

- [x] Google sign up, login, logout
- [x] Responsive to mobile app design
- [x] Added an option where only user that are logged in can post
- [x] No one except the creator of the post can edit or delete a post
- [x] Added the time the post was created, same for comments



The following **additional** features are implemented:

* [ ] List anything else that you added to improve the site's functionality!

## Video Walkthrough

Here's a walkthrough of implemented user stories:
- Main Post
 <img src='./src/assets/community.gif' title='Video Walkthrough' width='' alt='Video Walkthrough' /> 

<!-- - Deployment
 <img src='./src/assets/deployment-u.gif' title='Video Walkthrough' width='' alt='Video Walkthrough' />  -->

GIF created with ...  
[LiceCap] (https://www.cockos.com/licecap/) <!--For windows -->

## Notes

Describe any challenges encountered while building the app.
While building this app, i had a bunch issues with the database, the google login was a nightmare as everytime i fix something, something else broke. It was grind for sure. Used AI as guidance for the CSS part of the code as to making everything looks good and making sure everything is working as they suppose to. The netlify was not that difficult to process and deploy the app. The main issues was the google login, as for the apple one its not working since i need to pay to enroll to their developper part. 

## License

    Copyright [2026] [Andshi Giraud]

    Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License.
    You may obtain a copy of the License at

        http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    See the License for the specific language governing permissions and
    limitations under the License.