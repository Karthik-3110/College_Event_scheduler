// Authentication and user management

// User structure:
// {
//   email: string,
//   password: string,
//   name: string,
//   type: 'student' | 'team' | 'admin',
//   teamCode: string (for teams, optional),
//   profile: object (for user profiles)
// }

// Feedback structure:
// {
//   id: string,
//   email: string,
//   name: string,
//   subject: string,
//   type: string,
//   message: string,
//   createdAt: timestamp
// }

// Announcement structure:
// {
//   id: string,
//   title: string,
//   message: string,
//   createdBy: string,
//   createdAt: timestamp
// }

// Initialize users from localStorage
function initializeUsers() {
    const storedUsers = localStorage.getItem('collegeUsers');
    if (!storedUsers) {
        // Create only admin account initially
        const defaultUsers = [
            {
                email: 'admin@college.edu',
                password: 'admin123',
                name: 'System Administrator',
                type: 'admin',
                profile: {
                    phone: '',
                    department: 'Administration',
                    bio: 'System administrator account'
                },
                createdAt: new Date().toISOString()
            }
        ];
        localStorage.setItem('collegeUsers', JSON.stringify(defaultUsers));
        console.log('Default admin account created:', defaultUsers[0]);
        
        // Initialize empty events
        initializeEvents();
        
        // Initialize empty feedback
        localStorage.setItem('collegeFeedback', JSON.stringify([]));
        
        // Initialize empty announcements
        localStorage.setItem('collegeAnnouncements', JSON.stringify([]));
        
        // Initialize empty messages
        localStorage.setItem('collegeMessages', JSON.stringify([]));
    } else {
        console.log('Found existing users:', JSON.parse(storedUsers));
    }
}

// Get all users
function getUsers() {
    const storedUsers = localStorage.getItem('collegeUsers');
    return storedUsers ? JSON.parse(storedUsers) : [];
}

// Save users to localStorage
function saveUsers(users) {
    localStorage.setItem('collegeUsers', JSON.stringify(users));
}

// Get all feedback
function getFeedbacks() {
    const storedFeedback = localStorage.getItem('collegeFeedback');
    return storedFeedback ? JSON.parse(storedFeedback) : [];
}

// Save feedback to localStorage
function saveFeedbacks(feedbacks) {
    localStorage.setItem('collegeFeedback', JSON.stringify(feedbacks));
}

// Get all announcements
function getAnnouncements() {
    const storedAnnouncements = localStorage.getItem('collegeAnnouncements');
    return storedAnnouncements ? JSON.parse(storedAnnouncements) : [];
}

// Save announcements to localStorage
function saveAnnouncements(announcements) {
    localStorage.setItem('collegeAnnouncements', JSON.stringify(announcements));
}

// Submit feedback
function submitFeedback(feedbackData) {
    const feedbacks = getFeedbacks();
    feedbacks.push(feedbackData);
    saveFeedbacks(feedbacks);
    return { success: true, message: 'Feedback submitted successfully' };
}

// Delete feedback
function deleteFeedback(feedbackId) {
    const feedbacks = getFeedbacks();
    const updatedFeedbacks = feedbacks.filter(feedback => feedback.id !== feedbackId);
    saveFeedbacks(updatedFeedbacks);
    return { success: true, message: 'Feedback deleted successfully' };
}

// Create announcement
function createAnnouncement(announcementData) {
    const announcements = getAnnouncements();
    announcements.push(announcementData);
    saveAnnouncements(announcements);
    return { success: true, message: 'Announcement created successfully' };
}

// Delete announcement
function deleteAnnouncement(announcementId) {
    const announcements = getAnnouncements();
    const updatedAnnouncements = announcements.filter(announcement => announcement.id !== announcementId);
    saveAnnouncements(updatedAnnouncements);
    return { success: true, message: 'Announcement deleted successfully' };
}

// Validate college email
function isValidCollegeEmail(email) {
    const collegeEmailRegex = /^[a-zA-Z0-9._%+-]+@gst\.sies\.edu\.in$/;
    return collegeEmailRegex.test(email);
}

// Register a new user
function registerUser(userData) {
    const users = getUsers();
    
    // Check if user already exists
    if (users.find(user => user.email === userData.email)) {
        return { success: false, message: 'User with this email already exists' };
    }
    
    // Validate college email for students
    if (userData.type === 'student' && !isValidCollegeEmail(userData.email)) {
        return { success: false, message: 'Please use a valid college email address (xyz@gst.sies.edu.in)' };
    }
    
    // Only allow student registration - teams must be created by admin
    if (userData.type !== 'student') {
        return { success: false, message: 'Only student accounts can be created through registration. Team accounts must be created by administrators.' };
    }
    
    // Initialize profile
    userData.profile = {
        phone: '',
        department: '',
        year: '',
        bio: ''
    };
    
    // Add creation timestamp
    userData.createdAt = new Date().toISOString();
    
    // Add new user
    users.push(userData);
    saveUsers(users);
    
    return { success: true, message: 'Student account registered successfully' };
}

// Login user
function loginUser(email, password, userType) {
    const users = getUsers();
    console.log('Attempting login:', { email, password, userType });
    console.log('Available users:', users);
    
    const user = users.find(u => 
        u.email === email && 
        u.password === password && 
        u.type === userType
    );
    
    if (user) {
        console.log('Login successful:', user);
        // Store current user in session
        sessionStorage.setItem('currentUser', JSON.stringify(user));
        return { success: true, user };
    } else {
        console.log('Login failed - no matching user found');
        return { success: false, message: 'Invalid email, password, or user type' };
    }
}

// Get current user
function getCurrentUser() {
    const userStr = sessionStorage.getItem('currentUser');
    return userStr ? JSON.parse(userStr) : null;
}

// Logout user
function logoutUser() {
    sessionStorage.removeItem('currentUser');
    showPage('login-page');
}

// Check if user is logged in
function isLoggedIn() {
    return getCurrentUser() !== null;
}

// Redirect to appropriate dashboard
function redirectToDashboard() {
    const user = getCurrentUser();
    if (!user) {
        showPage('login-page');
        return;
    }
    
    console.log('Redirecting to dashboard for user:', user);
    
    if (user.type === 'student') {
        showPage('student-dashboard');
        document.getElementById('student-name').textContent = user.name;
    } else if (user.type === 'team') {
        showPage('team-dashboard');
        document.getElementById('team-name').textContent = user.name;
    } else if (user.type === 'admin') {
        showPage('admin-dashboard');
        document.getElementById('admin-name').textContent = user.name;
    }
    
    // Load data for the dashboard
    loadDashboardData();
}

// Update user profile
function updateUserProfile(email, profileData) {
    const users = getUsers();
    const userIndex = users.findIndex(user => user.email === email);
    
    if (userIndex !== -1) {
        users[userIndex].profile = { ...users[userIndex].profile, ...profileData };
        saveUsers(users);
        
        // Update current user in session
        const currentUser = getCurrentUser();
        if (currentUser && currentUser.email === email) {
            currentUser.profile = users[userIndex].profile;
            sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
        }
        
        return { success: true, message: 'Profile updated successfully' };
    }
    
    return { success: false, message: 'User not found' };
}

// Admin function to create team account
function createTeamAccount(teamData) {
    const users = getUsers();
    
    // Check if team already exists
    if (users.find(user => user.email === teamData.email)) {
        return { success: false, message: 'Team with this email already exists' };
    }
    
    // Check if team code is already used
    if (users.find(user => user.teamCode === teamData.teamCode)) {
        return { success: false, message: 'Team code already in use' };
    }
    
    const newTeam = {
        email: teamData.email,
        password: teamData.password,
        name: teamData.name,
        type: 'team',
        teamCode: teamData.teamCode,
        profile: {
            phone: '',
            contactPerson: '',
            teamDescription: ''
        },
        createdAt: new Date().toISOString()
    };
    
    users.push(newTeam);
    saveUsers(users);
    
    return { success: true, message: 'Team account created successfully' };
}

// Admin function to delete user account
function deleteUserAccount(email) {
    const users = getUsers();
    const userIndex = users.findIndex(user => user.email === email);
    
    if (userIndex === -1) {
        return { success: false, message: 'User not found' };
    }
    
    const userToDelete = users[userIndex];
    
    // Prevent admin from deleting themselves
    if (userToDelete.type === 'admin') {
        return { success: false, message: 'Cannot delete administrator account' };
    }
    
    // Remove user
    users.splice(userIndex, 1);
    saveUsers(users);
    
    // If the deleted user is currently logged in, log them out
    const currentUser = getCurrentUser();
    if (currentUser && currentUser.email === email) {
        logoutUser();
    }
    
    return { success: true, message: 'User account deleted successfully' };
}

// Function to reset all data
function resetAllData() {
    if (confirm('Are you sure you want to reset ALL data? This will delete all users (except admin) and events.')) {
        const adminUser = {
            email: 'admin@college.edu',
            password: 'admin123',
            name: 'System Administrator',
            type: 'admin',
            profile: {
                phone: '',
                department: 'Administration',
                bio: 'System administrator account'
            },
            createdAt: new Date().toISOString()
        };
        
        localStorage.setItem('collegeUsers', JSON.stringify([adminUser]));
        localStorage.removeItem('collegeEvents');
        localStorage.setItem('collegeFeedback', JSON.stringify([]));
        localStorage.setItem('collegeAnnouncements', JSON.stringify([]));
        localStorage.setItem('collegeMessages', JSON.stringify([]));
        sessionStorage.removeItem('currentUser');
        
        // Clear the B+ Tree
        eventTree.root = new BPlusTreeNode(true);
        
        showNotification('All data has been reset', 'info');
        setTimeout(() => {
            location.reload();
        }, 1000);
    }
}

// Function to display accounts information
function showAccounts() {
    const users = getUsers();
    const students = users.filter(u => u.type === 'student');
    const teams = users.filter(u => u.type === 'team');
    const admins = users.filter(u => u.type === 'admin');
    
    let message = `Total Accounts: ${users.length}\n\n`;
    message += `ADMIN (${admins.length}):\n`;
    admins.forEach(admin => {
        message += `• ${admin.email} / ${admin.password} (${admin.name})\n`;
    });
    
    message += `\nSTUDENTS (${students.length}):\n`;
    students.forEach(student => {
        message += `• ${student.email} (${student.name})\n`;
    });
    
    message += `\nTEAMS (${teams.length}):\n`;
    teams.forEach(team => {
        message += `• ${team.email} / Team Code: ${team.teamCode} (${team.name})\n`;
    });
    
    message += `\nNote: Team accounts can only be created and managed by administrators.`;
    
    alert(message);
}

// Initialize authentication
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing authentication...');
    initializeUsers();
    initializeEvents();
    initializeDateInputs();
    
    // Add event listeners for admin buttons
    const resetDataBtn = document.getElementById('reset-data');
    const showAccountsBtn = document.getElementById('show-accounts');
    
    if (resetDataBtn) {
        resetDataBtn.addEventListener('click', resetAllData);
    }
    
    if (showAccountsBtn) {
        showAccountsBtn.addEventListener('click', showAccounts);
    }
    
    // Check if user is already logged in
    if (isLoggedIn()) {
        console.log('User already logged in, redirecting to dashboard');
        redirectToDashboard();
    } else {
        console.log('No user logged in, showing login page');
        showPage('login-page');
    }
    
    // Login form handler
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const userType = document.getElementById('user-type').value;
            
            console.log('Login form submitted:', { email, password, userType });
            
            const result = loginUser(email, password, userType);
            
            if (result.success) {
                showNotification('Login successful!', 'success');
                redirectToDashboard();
            } else {
                showNotification(result.message, 'error');
            }
        });
    }
    
    // Register form handler
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const email = document.getElementById('reg-email').value;
            const password = document.getElementById('reg-password').value;
            const name = document.getElementById('reg-name').value;
            const userType = document.getElementById('reg-user-type').value;
            
            if (!isValidEmail(email)) {
                showNotification('Please enter a valid email address', 'error');
                return;
            }
            
            const userData = {
                email,
                password,
                name,
                type: userType
            };
            
            const result = registerUser(userData);
            
            if (result.success) {
                showNotification('Student account registered successfully! Please login.', 'success');
                showPage('login-page');
            } else {
                showNotification(result.message, 'error');
            }
        });
    }
    
    // Navigation between login and register
    const showRegister = document.getElementById('show-register');
    if (showRegister) {
        showRegister.addEventListener('click', function(e) {
            e.preventDefault();
            showPage('register-page');
        });
    }
    
    const showLogin = document.getElementById('show-login');
    if (showLogin) {
        showLogin.addEventListener('click', function(e) {
            e.preventDefault();
            showPage('login-page');
        });
    }
    
    // Event popup close button
    const closeEventPopup = document.getElementById('close-event-popup');
    if (closeEventPopup) {
        closeEventPopup.addEventListener('click', hideEventPopup);
    }
    
    // Contact form handlers (UPDATED)
    const closeContactForm = document.getElementById('close-contact-form');
    const cancelContact = document.getElementById('cancel-contact');
    const sendMessage = document.getElementById('send-message');
    
    if (closeContactForm) {
        closeContactForm.addEventListener('click', hideContactForm);
    }
    
    if (cancelContact) {
        cancelContact.addEventListener('click', hideContactForm);
    }
    
    if (sendMessage) {
        sendMessage.addEventListener('click', function() {
            const teamEmail = document.getElementById('contact-team-email').value;
            const message = document.getElementById('contact-message').value;
            const contactOverlay = document.getElementById('contact-team-overlay');
            const eventTitle = contactOverlay.getAttribute('data-event-title');
            
            if (!message.trim()) {
                showNotification('Please enter a message', 'error');
                return;
            }
            
            if (sendMessageToTeam(teamEmail, message, eventTitle)) {
                showNotification('Message sent successfully!', 'success');
                hideContactForm();
                // Reload messages if on team dashboard
                const user = getCurrentUser();
                if (user && user.type === 'team') {
                    loadDashboardData();
                }
            } else {
                showNotification('Failed to send message', 'error');
            }
        });
    }
});