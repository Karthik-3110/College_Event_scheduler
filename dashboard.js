// Dashboard functionality

// Load data for the current user's dashboard
function loadDashboardData() {
    const user = getCurrentUser();
    if (!user) {
        console.log('No user found, redirecting to login');
        showPage('login-page');
        return;
    }
    
    console.log('Loading dashboard data for user:', user);
    
    // Load announcements for all users
    loadAnnouncements();
    
    if (user.type === 'student') {
        loadStudentDashboard(user);
    } else if (user.type === 'team') {
        loadTeamDashboard(user);
    } else if (user.type === 'admin') {
        loadAdminDashboard(user);
    }
}

// Load announcements for all dashboards
function loadAnnouncements() {
    const announcements = getAnnouncements();
    
    // Render announcements in student dashboard
    const studentAnnouncements = document.getElementById('student-announcements');
    if (studentAnnouncements) {
        renderAnnouncements(announcements, 'student-announcements');
    }
    
    // Render announcements in team dashboard
    const teamAnnouncements = document.getElementById('team-announcements');
    if (teamAnnouncements) {
        renderAnnouncements(announcements, 'team-announcements');
    }
    
    // Render announcements in admin dashboard
    const adminAnnouncements = document.getElementById('admin-announcements');
    if (adminAnnouncements) {
        renderAnnouncements(announcements, 'admin-announcements', true);
    }
    
    // Also render in admin announcements tab
    const adminAnnouncementsList = document.getElementById('admin-announcements-list');
    if (adminAnnouncementsList) {
        renderAnnouncements(announcements, 'admin-announcements-list', true);
    }
}

// Load student dashboard
function loadStudentDashboard(user) {
    console.log('Loading student dashboard for:', user.email);
    
    // Update profile information in sidebar
    document.getElementById('student-profile-name').textContent = user.name;
    document.getElementById('student-profile-email').textContent = user.email;
    
    // Load events
    const allEvents = getUserEvents(user.email, user.type);
    const personalEvents = allEvents.filter(event => event.type === 'personal');
    const teamEvents = allEvents.filter(event => event.type === 'team');
    
    renderEvents(teamEvents, 'all-events-list', false);
    renderEvents(personalEvents, 'personal-events-list', true, user.email);
    
    // Load profile data if available
    if (user.profile) {
        loadStudentProfile(user);
    }
    
    // Calculate event statistics
    const now = new Date();
    const totalEvents = personalEvents.length;
    const upcomingEvents = personalEvents.filter(event => {
        const eventDate = new Date(`${event.date}T${event.time}`);
        return eventDate > now;
    }).length;
    const pastEvents = totalEvents - upcomingEvents;
    
    document.getElementById('student-total-events').textContent = totalEvents;
    document.getElementById('student-upcoming-events').textContent = upcomingEvents;
    document.getElementById('student-past-events').textContent = pastEvents;
}

// Load team dashboard
function loadTeamDashboard(user) {
    console.log('Loading team dashboard for:', user.email);
    
    // Update profile information in sidebar
    document.getElementById('team-profile-name').textContent = user.name;
    document.getElementById('team-profile-email').textContent = user.email;
    
    // Load events
    const teamEvents = getUserEvents(user.email, user.type);
    renderEvents(teamEvents, 'team-events-list', true, user.email);
    
    // Load profile data if available
    if (user.profile) {
        loadTeamProfile(user);
    }
    
    // Load team messages
    const teamMessages = getTeamMessages(user.email);
    renderTeamMessages(teamMessages, 'team-messages-list');
    
    // Calculate event statistics
    const now = new Date();
    const totalEvents = teamEvents.length;
    const upcomingEvents = teamEvents.filter(event => {
        const eventDate = new Date(`${event.date}T${event.time}`);
        return eventDate > now;
    }).length;
    const pastEvents = totalEvents - upcomingEvents;
    
    document.getElementById('team-total-events').textContent = totalEvents;
    document.getElementById('team-upcoming-events').textContent = upcomingEvents;
    document.getElementById('team-past-events').textContent = pastEvents;
}

// Load admin dashboard
function loadAdminDashboard(user) {
    console.log('Loading admin dashboard for:', user.email);
    
    // Update profile information in sidebar
    document.getElementById('admin-profile-name').textContent = user.name;
    document.getElementById('admin-profile-email').textContent = user.email;
    
    // Set admin avatar
    document.getElementById('admin-avatar').textContent = 'A';
    
    // Load profile data if available
    if (user.profile) {
        loadAdminProfile(user);
    }
    
    // Load users list
    loadUsersList();
    
    // Load all events (only team events, hide personal)
    const allEvents = getAllEvents().filter(event => event.type === 'team');
    renderAdminEvents(allEvents, 'admin-events-list');
    
    // Load analytics
    loadAdminAnalytics();
    
    // Load feedback
    loadAdminFeedback();
    
    // Load announcements management
    loadAdminAnnouncementsManagement();
}

// Load admin announcements management
function loadAdminAnnouncementsManagement() {
    const announcements = getAnnouncements();
    const adminAnnouncementsList = document.getElementById('admin-announcements-list');
    
    if (announcements.length === 0) {
        adminAnnouncementsList.innerHTML = '<p class="no-events">No announcements created yet.</p>';
        return;
    }
    
    adminAnnouncementsList.innerHTML = announcements.map(announcement => {
        return `
            <div class="event-card">
                <div class="event-header">
                    <div>
                        <h3 class="event-title">${announcement.title}</h3>
                        <div class="event-meta">
                            Created by: ${announcement.createdBy} • ${formatDate(announcement.createdAt)}
                        </div>
                    </div>
                    <span class="event-badge admin-badge">Announcement</span>
                </div>
                <p class="event-description">${announcement.message}</p>
                <div class="event-footer">
                    <small>Posted: ${formatDate(announcement.createdAt)}</small>
                    <button class="btn-danger delete-announcement" data-announcement-id="${announcement.id}">Delete</button>
                </div>
            </div>
        `;
    }).join('');
    
    // Add event listeners for delete buttons
    adminAnnouncementsList.querySelectorAll('.delete-announcement').forEach(button => {
        button.addEventListener('click', function() {
            const announcementId = this.getAttribute('data-announcement-id');
            const announcementToDelete = announcements.find(a => a.id === announcementId);
            
            if (announcementToDelete && confirm(`Are you sure you want to delete the announcement "${announcementToDelete.title}"?`)) {
                const result = deleteAnnouncement(announcementId);
                if (result.success) {
                    showNotification('Announcement deleted successfully', 'success');
                    loadAdminAnnouncementsManagement();
                    loadAnnouncements(); // Refresh announcements in all dashboards
                } else {
                    showNotification('Failed to delete announcement', 'error');
                }
            }
        });
    });
}

// Load student profile data
function loadStudentProfile(user) {
    document.getElementById('student-profile-fullname').textContent = user.name;
    document.getElementById('student-profile-email-full').textContent = user.email;
    
    // Fill profile form
    document.getElementById('student-profile-name-input').value = user.name;
    document.getElementById('student-profile-phone').value = user.profile.phone || '';
    document.getElementById('student-profile-department').value = user.profile.department || '';
    document.getElementById('student-profile-year').value = user.profile.year || '';
    document.getElementById('student-profile-bio').value = user.profile.bio || '';
    
    // Set avatar based on name
    const avatar = user.name.charAt(0).toUpperCase();
    document.getElementById('student-profile-avatar').textContent = avatar;
    document.getElementById('student-avatar').textContent = avatar;
}

// Load team profile data
function loadTeamProfile(user) {
    document.getElementById('team-profile-fullname').textContent = user.name;
    document.getElementById('team-profile-email-full').textContent = user.email;
    document.getElementById('team-profile-code').textContent = user.teamCode;
    
    // Fill profile form
    document.getElementById('team-profile-name-input').value = user.name;
    document.getElementById('team-profile-contact').value = user.profile.contactPerson || '';
    document.getElementById('team-profile-phone').value = user.profile.phone || '';
    document.getElementById('team-profile-description').value = user.profile.teamDescription || '';
    
    // Set avatar based on name
    const avatar = user.name.charAt(0).toUpperCase();
    document.getElementById('team-profile-avatar').textContent = avatar;
    document.getElementById('team-avatar').textContent = avatar;
}

// Load admin profile data
function loadAdminProfile(user) {
    document.getElementById('admin-profile-fullname').textContent = user.name;
    document.getElementById('admin-profile-email-full').textContent = user.email;
    
    // Fill profile form
    document.getElementById('admin-profile-name-input').value = user.name;
    document.getElementById('admin-profile-phone').value = user.profile.phone || '';
    document.getElementById('admin-profile-department').value = user.profile.department || '';
    document.getElementById('admin-profile-bio').value = user.profile.bio || '';
    
    // Set avatar based on name
    const avatar = user.name.charAt(0).toUpperCase();
    document.getElementById('admin-profile-avatar').textContent = avatar;
    document.getElementById('admin-avatar').textContent = avatar;
}

// Load users list for admin
function loadUsersList() {
    const users = getUsers();
    const students = users.filter(u => u.type === 'student');
    const teams = users.filter(u => u.type === 'team');
    
    // Load students list
    const studentsList = document.getElementById('admin-students-list');
    if (studentsList) {
        if (students.length === 0) {
            studentsList.innerHTML = '<p class="no-events">No student accounts found.</p>';
        } else {
            studentsList.innerHTML = students.map(user => {
                const isCurrentUser = getCurrentUser() && getCurrentUser().email === user.email;
                return `
                    <div class="event-card">
                        <div class="event-header">
                            <div>
                                <h3 class="event-title">${user.name} ${isCurrentUser ? '(You)' : ''}</h3>
                                <div class="event-meta">
                                    ${user.email} • Student
                                </div>
                            </div>
                            <span class="event-badge student-badge">Student</span>
                        </div>
                        <div class="event-footer">
                            <small>Registered: ${formatDate(user.createdAt || new Date().toISOString())}</small>
                            ${!isCurrentUser ? `
                                <button class="btn-danger delete-user" data-user-email="${user.email}">Delete Account</button>
                            ` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
    
    // Load teams list
    const teamsList = document.getElementById('admin-teams-list');
    if (teamsList) {
        if (teams.length === 0) {
            teamsList.innerHTML = '<p class="no-events">No team accounts found.</p>';
        } else {
            teamsList.innerHTML = teams.map(user => {
                const isCurrentUser = getCurrentUser() && getCurrentUser().email === user.email;
                return `
                    <div class="event-card">
                        <div class="event-header">
                            <div>
                                <h3 class="event-title">${user.name} ${isCurrentUser ? '(You)' : ''}</h3>
                                <div class="event-meta">
                                    ${user.email} • Team Code: ${user.teamCode}
                                </div>
                            </div>
                            <span class="event-badge team-badge">Team</span>
                        </div>
                        <div class="event-footer">
                            <small>Registered: ${formatDate(user.createdAt || new Date().toISOString())}</small>
                            ${!isCurrentUser ? `
                                <button class="btn-danger delete-user" data-user-email="${user.email}">Delete Account</button>
                            ` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
    
    // Add event listeners for delete buttons
    document.querySelectorAll('.delete-user').forEach(button => {
        button.addEventListener('click', function() {
            const userEmail = this.getAttribute('data-user-email');
            const userToDelete = users.find(u => u.email === userEmail);
            
            if (userToDelete && confirm(`Are you sure you want to delete the account for ${userToDelete.name} (${userToDelete.email})? This action cannot be undone.`)) {
                const result = deleteUserAccount(userEmail);
                
                if (result.success) {
                    showNotification('User account deleted successfully', 'success');
                    loadUsersList();
                    loadAdminAnalytics();
                } else {
                    showNotification(result.message, 'error');
                }
            }
        });
    });
}

// Load admin events with delete capability
function renderAdminEvents(events, containerId) {
    const container = document.getElementById(containerId);
    
    if (!container) return;
    
    if (events.length === 0) {
        container.innerHTML = '<p class="no-events">No events found.</p>';
        return;
    }
    
    container.innerHTML = events.map(event => {
        const eventDate = new Date(`${event.date}T${event.time}`);
        const isUpcoming = eventDate > new Date();
        const isTeamEvent = event.type === 'team';
        
        return `
            <div class="event-card ${event.type}-event ${!isUpcoming ? 'past-event' : ''}" data-event-id="${event.id}">
                <div class="event-header">
                    <div>
                        <h3 class="event-title">${event.title}</h3>
                        <div class="event-meta">
                            ${formatDate(event.date)} at ${formatTime(event.time)}
                            ${event.location ? ` • ${event.location}` : ''}
                            • Created by: ${event.creator}
                        </div>
                    </div>
                    ${isTeamEvent ? '<span class="event-badge team-badge">Team Event</span>' : '<span class="event-badge personal-badge">Personal</span>'}
                </div>
                ${event.description ? `<p class="event-description">${event.description}</p>` : ''}
                <div class="event-footer">
                    <small>Created: ${formatDate(event.createdAt)}</small>
                    <button class="btn-danger delete-event" data-event-id="${event.id}">Delete Event</button>
                </div>
            </div>
        `;
    }).join('');
    
    // Add event listeners for event cards (click to show popup)
    container.querySelectorAll('.event-card').forEach(card => {
        card.addEventListener('click', function(e) {
            // Don't trigger if clicking on buttons inside the card
            if (e.target.tagName === 'BUTTON') return;
            
            const eventId = this.getAttribute('data-event-id');
            const event = events.find(e => e.id === eventId);
            if (event) {
                showEventPopup(event);
            }
        });
    });
    
    // Add event listeners for delete buttons
    container.querySelectorAll('.delete-event').forEach(button => {
        button.addEventListener('click', function(e) {
            e.stopPropagation(); // Prevent triggering the card click event
            const eventId = this.getAttribute('data-event-id');
            const eventToDelete = events.find(e => e.id === eventId);
            
            if (eventToDelete && confirm(`Are you sure you want to delete the event "${eventToDelete.title}"? This action cannot be undone.`)) {
                if (deleteEvent(eventId, 'admin')) {
                    showNotification('Event deleted successfully', 'success');
                    // Reload events
                    const allEvents = getAllEvents().filter(event => event.type === 'team');
                    renderAdminEvents(allEvents, containerId);
                    loadAdminAnalytics();
                } else {
                    showNotification('Failed to delete event', 'error');
                }
            }
        });
    });
}

// Load admin feedback
function loadAdminFeedback() {
    const feedbackList = document.getElementById('admin-feedback-list');
    const feedbacks = getFeedbacks();
    
    if (feedbacks.length === 0) {
        feedbackList.innerHTML = '<p class="no-events">No feedback submitted yet.</p>';
        return;
    }
    
    feedbackList.innerHTML = feedbacks.map(feedback => {
        return `
            <div class="event-card">
                <div class="event-header">
                    <div>
                        <h3 class="event-title">${feedback.subject}</h3>
                        <div class="event-meta">
                            From: ${feedback.email} • Type: ${feedback.type} • ${formatDate(feedback.createdAt)}
                        </div>
                    </div>
                    <span class="event-badge ${feedback.type}-badge">${feedback.type.charAt(0).toUpperCase() + feedback.type.slice(1)}</span>
                </div>
                <p class="event-description">${feedback.message}</p>
                <div class="event-footer">
                    <small>Submitted: ${formatDate(feedback.createdAt)}</small>
                    <button class="btn-danger delete-feedback" data-feedback-id="${feedback.id}">Delete</button>
                </div>
            </div>
        `;
    }).join('');
    
    // Add event listeners for delete feedback buttons
    feedbackList.querySelectorAll('.delete-feedback').forEach(button => {
        button.addEventListener('click', function() {
            const feedbackId = this.getAttribute('data-feedback-id');
            const feedbackToDelete = feedbacks.find(f => f.id === feedbackId);
            
            if (feedbackToDelete && confirm(`Are you sure you want to delete this feedback?`)) {
                deleteFeedback(feedbackId);
                showNotification('Feedback deleted successfully', 'success');
                loadAdminFeedback();
            }
        });
    });
}

// Load admin analytics
function loadAdminAnalytics() {
    const users = getUsers();
    const events = getAllEvents();
    const feedbacks = getFeedbacks();
    const announcements = getAnnouncements();
    const messages = getMessages();
    
    const totalUsers = users.length;
    const totalEvents = events.length;
    const totalStudents = users.filter(u => u.type === 'student').length;
    const totalTeams = users.filter(u => u.type === 'team').length;
    const totalFeedback = feedbacks.length;
    const totalAnnouncements = announcements.length;
    const totalMessages = messages.length;
    
    document.getElementById('total-users').textContent = totalUsers;
    document.getElementById('total-events').textContent = totalEvents;
    document.getElementById('total-students').textContent = totalStudents;
    document.getElementById('total-teams').textContent = totalTeams;
    document.getElementById('total-feedback').textContent = totalFeedback;
    document.getElementById('total-announcements').textContent = totalAnnouncements;
    
    // Load recent activity
    const recentActivity = document.getElementById('recent-activity-list');
    const recentEvents = events
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);
    
    if (recentEvents.length === 0) {
        recentActivity.innerHTML = '<p class="no-events">No recent activity.</p>';
    } else {
        recentActivity.innerHTML = recentEvents.map(event => {
            return `
                <div class="event-card">
                    <div class="event-header">
                        <div>
                            <h3 class="event-title">${event.title}</h3>
                            <div class="event-meta">
                                Created by ${event.creator} on ${formatDate(event.createdAt)}
                            </div>
                        </div>
                        <span class="event-badge ${event.type}-badge">${event.type.charAt(0).toUpperCase() + event.type.slice(1)}</span>
                    </div>
                </div>
            `;
        }).join('');
    }
}

// Handle student search
function handleStudentSearch(user) {
    const searchDate = document.getElementById('search-date').value;
    const searchTime = document.getElementById('search-time').value;
    
    let eventsToShow;
    
    if (searchDate) {
        // Search by date and time
        eventsToShow = searchEventsByDateTime(searchDate, searchTime);
        // Filter for student view
        eventsToShow = eventsToShow.filter(event => 
            event.type === 'team' || 
            (event.type === 'personal' && event.creator === user.email)
        );
    } else {
        // Show all events for student
        eventsToShow = getUserEvents(user.email, user.type).filter(event => event.type === 'team');
    }
    
    renderEvents(eventsToShow, 'all-events-list', false);
    showNotification(`Found ${eventsToShow.length} events`, 'info');
}

// Handle team search
function handleTeamSearch(user) {
    const searchDate = document.getElementById('search-team-date').value;
    const searchTime = document.getElementById('search-team-time').value;
    
    let eventsToShow;
    
    if (searchDate) {
        // Search by date and time
        eventsToShow = searchEventsByDateTime(searchDate, searchTime);
        // Filter for team view (only their events)
        eventsToShow = eventsToShow.filter(event => 
            event.type === 'team' && event.creator === user.email
        );
    } else {
        // Show all team events
        eventsToShow = getUserEvents(user.email, user.type);
    }
    
    renderEvents(eventsToShow, 'team-events-list', true, user.email);
    showNotification(`Found ${eventsToShow.length} events`, 'info');
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing dashboard...');
    
    // Tab navigation
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remove active class from all links
            navLinks.forEach(l => l.classList.remove('active'));
            
            // Add active class to clicked link
            this.classList.add('active');
            
            // Hide all tab content
            const tabContents = document.querySelectorAll('.tab-content');
            tabContents.forEach(tab => tab.classList.remove('active'));
            
            // Show selected tab content
            const tabId = this.getAttribute('data-tab');
            const tabElement = document.getElementById(tabId);
            if (tabElement) {
                tabElement.classList.add('active');
            }
            
            // Load data when switching tabs
            if (tabId === 'admin-announcements-tab') {
                loadAdminAnnouncementsManagement();
            } else if (tabId === 'view-events' || tabId === 'personal-events' || tabId === 'team-events' || tabId === 'team-messages' || tabId === 'admin-users' || tabId === 'admin-events' || tabId === 'admin-analytics' || tabId === 'admin-feedback') {
                loadDashboardData();
            }
        });
    });
    
    // Student search form
    const studentSearchForm = document.getElementById('search-events-form');
    if (studentSearchForm) {
        studentSearchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const user = getCurrentUser();
            if (user) handleStudentSearch(user);
        });
    }
    
    // Team search form
    const teamSearchForm = document.getElementById('search-team-events-form');
    if (teamSearchForm) {
        teamSearchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const user = getCurrentUser();
            if (user) handleTeamSearch(user);
        });
    }
    
    // Clear search buttons
    const clearSearchBtn = document.getElementById('clear-search');
    if (clearSearchBtn) {
        clearSearchBtn.addEventListener('click', function() {
            document.getElementById('search-events-form').reset();
            loadDashboardData();
        });
    }
    
    const clearTeamSearchBtn = document.getElementById('clear-team-search');
    if (clearTeamSearchBtn) {
        clearTeamSearchBtn.addEventListener('click', function() {
            document.getElementById('search-team-events-form').reset();
            loadDashboardData();
        });
    }
    
    // Student dashboard event creation
    const personalEventForm = document.getElementById('create-personal-event-form');
    if (personalEventForm) {
        personalEventForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const user = getCurrentUser();
            if (!user) return;
            
            const title = document.getElementById('personal-title').value;
            const description = document.getElementById('personal-description').value;
            const date = document.getElementById('personal-date').value;
            const time = document.getElementById('personal-time').value;
            
            const eventData = {
                title,
                description,
                date,
                time,
                type: 'personal',
                creator: user.email
            };
            
            createEvent(eventData);
            showNotification('Personal event created successfully!', 'success');
            
            // Reset form
            personalEventForm.reset();
            initializeDateInputs();
            
            // Reload data
            loadDashboardData();
            
            // Switch to personal events tab
            const personalEventsTab = document.querySelector('[data-tab="personal-events"]');
            if (personalEventsTab) {
                personalEventsTab.click();
            }
        });
    }
    
    // Team dashboard event creation
    const teamEventForm = document.getElementById('create-team-event-form');
    if (teamEventForm) {
        teamEventForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const user = getCurrentUser();
            if (!user || user.type !== 'team') return;
            
            const title = document.getElementById('team-title').value;
            const description = document.getElementById('team-description').value;
            const date = document.getElementById('team-date').value;
            const time = document.getElementById('team-time').value;
            const location = document.getElementById('team-location').value;
            
            const eventData = {
                title,
                description,
                date,
                time,
                location,
                type: 'team',
                creator: user.email,
                teamId: user.teamCode || user.email
            };
            
            createEvent(eventData);
            showNotification('Team event created successfully!', 'success');
            
            // Reset form
            teamEventForm.reset();
            initializeDateInputs();
            
            // Reload data
            loadDashboardData();
            
            // Switch to team events tab
            const teamEventsTab = document.querySelector('[data-tab="team-events"]');
            if (teamEventsTab) {
                teamEventsTab.click();
            }
        });
    }
    
    // Student profile form
    const studentProfileForm = document.getElementById('student-profile-form');
    if (studentProfileForm) {
        studentProfileForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const user = getCurrentUser();
            if (!user) return;
            
            const profileData = {
                phone: document.getElementById('student-profile-phone').value,
                department: document.getElementById('student-profile-department').value,
                year: document.getElementById('student-profile-year').value,
                bio: document.getElementById('student-profile-bio').value
            };
            
            const result = updateUserProfile(user.email, profileData);
            
            if (result.success) {
                showNotification('Profile updated successfully!', 'success');
                // Update name if changed
                const newName = document.getElementById('student-profile-name-input').value;
                if (newName !== user.name) {
                    updateUserName(user.email, newName);
                }
                loadDashboardData();
            } else {
                showNotification(result.message, 'error');
            }
        });
    }
    
    // Team profile form
    const teamProfileForm = document.getElementById('team-profile-form');
    if (teamProfileForm) {
        teamProfileForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const user = getCurrentUser();
            if (!user) return;
            
            const profileData = {
                contactPerson: document.getElementById('team-profile-contact').value,
                phone: document.getElementById('team-profile-phone').value,
                teamDescription: document.getElementById('team-profile-description').value
            };
            
            const result = updateUserProfile(user.email, profileData);
            
            if (result.success) {
                showNotification('Profile updated successfully!', 'success');
                // Update name if changed
                const newName = document.getElementById('team-profile-name-input').value;
                if (newName !== user.name) {
                    updateUserName(user.email, newName);
                }
                loadDashboardData();
            } else {
                showNotification(result.message, 'error');
            }
        });
    }
    
    // Admin profile form
    const adminProfileForm = document.getElementById('admin-profile-form');
    if (adminProfileForm) {
        adminProfileForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const user = getCurrentUser();
            if (!user) return;
            
            const profileData = {
                phone: document.getElementById('admin-profile-phone').value,
                department: document.getElementById('admin-profile-department').value,
                bio: document.getElementById('admin-profile-bio').value
            };
            
            const result = updateUserProfile(user.email, profileData);
            
            if (result.success) {
                showNotification('Profile updated successfully!', 'success');
                // Update name if changed
                const newName = document.getElementById('admin-profile-name-input').value;
                if (newName !== user.name) {
                    updateUserName(user.email, newName);
                }
                loadDashboardData();
            } else {
                showNotification(result.message, 'error');
            }
        });
    }
    
    // Student feedback form
    const studentFeedbackForm = document.getElementById('student-feedback-form');
    if (studentFeedbackForm) {
        studentFeedbackForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const user = getCurrentUser();
            if (!user) return;
            
            const subject = document.getElementById('student-feedback-subject').value;
            const type = document.getElementById('student-feedback-type').value;
            const message = document.getElementById('student-feedback-message').value;
            
            const feedbackData = {
                id: generateId(),
                email: user.email,
                name: user.name,
                subject,
                type,
                message,
                createdAt: new Date().toISOString()
            };
            
            submitFeedback(feedbackData);
            showNotification('Thank you for your feedback! We will review it soon.', 'success');
            studentFeedbackForm.reset();
        });
    }
    
    // Team feedback form
    const teamFeedbackForm = document.getElementById('team-feedback-form');
    if (teamFeedbackForm) {
        teamFeedbackForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const user = getCurrentUser();
            if (!user) return;
            
            const subject = document.getElementById('team-feedback-subject').value;
            const type = document.getElementById('team-feedback-type').value;
            const message = document.getElementById('team-feedback-message').value;
            
            const feedbackData = {
                id: generateId(),
                email: user.email,
                name: user.name,
                subject,
                type,
                message,
                createdAt: new Date().toISOString()
            };
            
            submitFeedback(feedbackData);
            showNotification('Thank you for your feedback! We will review it soon.', 'success');
            teamFeedbackForm.reset();
        });
    }
    
    // Admin create team account button
    const createTeamAccountBtn = document.getElementById('create-team-account');
    if (createTeamAccountBtn) {
        createTeamAccountBtn.addEventListener('click', function() {
            const form = document.getElementById('create-team-form');
            form.style.display = form.style.display === 'none' ? 'block' : 'none';
        });
    }
    
    // Admin cancel create team
    const cancelCreateTeamBtn = document.getElementById('cancel-create-team');
    if (cancelCreateTeamBtn) {
        cancelCreateTeamBtn.addEventListener('click', function() {
            document.getElementById('create-team-form').style.display = 'none';
            document.getElementById('admin-create-team-form').reset();
        });
    }
    
    // Admin create team form
    const adminCreateTeamForm = document.getElementById('admin-create-team-form');
    if (adminCreateTeamForm) {
        adminCreateTeamForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const email = document.getElementById('admin-team-email').value;
            const password = document.getElementById('admin-team-password').value;
            const name = document.getElementById('admin-team-name').value;
            const teamCode = document.getElementById('admin-team-code').value;
            
            const teamData = {
                email,
                password,
                name,
                teamCode
            };
            
            const result = createTeamAccount(teamData);
            
            if (result.success) {
                showNotification('Team account created successfully!', 'success');
                adminCreateTeamForm.reset();
                document.getElementById('create-team-form').style.display = 'none';
                loadDashboardData();
            } else {
                showNotification(result.message, 'error');
            }
        });
    }
    
    // Admin view all users button
    const viewAllUsersBtn = document.getElementById('view-all-users');
    if (viewAllUsersBtn) {
        viewAllUsersBtn.addEventListener('click', function() {
            loadUsersList();
        });
    }
    
    // Admin create announcement form (FIXED)
    const adminCreateAnnouncementForm = document.getElementById('admin-create-announcement-form');
    if (adminCreateAnnouncementForm) {
        adminCreateAnnouncementForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const user = getCurrentUser();
            
            // Authorization check
            if (!user || user.type !== 'admin') {
                showNotification('Unauthorized: Only administrators can post announcements.', 'error');
                return;
            }
            
            const title = document.getElementById('announcement-title').value.trim();
            const message = document.getElementById('announcement-message').value.trim();
            
            // Input validation
            if (!title || !message) {
                showNotification('Please enter both a title and a message for the announcement.', 'error');
                return;
            }
            
            const announcementData = {
                id: generateId(),
                title: title,
                message: message,
                createdBy: user.name,
                createdAt: new Date().toISOString()
            };
            
            console.log('Creating announcement:', announcementData);
            
            const result = createAnnouncement(announcementData);
            
            if (result && result.success) {
                showNotification('Announcement created successfully!', 'success');
                adminCreateAnnouncementForm.reset();
                // Reload announcements
                loadAdminAnnouncementsManagement();
                loadAnnouncements();
            } else {
                showNotification(result ? result.message : 'Failed to create announcement', 'error');
            }
        });
    }
    
    // Logout functionality
    const studentLogout = document.getElementById('student-logout');
    if (studentLogout) {
        studentLogout.addEventListener('click', function() {
            logoutUser();
            showNotification('Logged out successfully', 'info');
        });
    }
    
    const teamLogout = document.getElementById('team-logout');
    if (teamLogout) {
        teamLogout.addEventListener('click', function() {
            logoutUser();
            showNotification('Logged out successfully', 'info');
        });
    }
    
    const adminLogout = document.getElementById('admin-logout');
    if (adminLogout) {
        adminLogout.addEventListener('click', function() {
            logoutUser();
            showNotification('Logged out successfully', 'info');
        });
    }
    
    // Initialize date inputs
    initializeDateInputs();
});

// Helper function to update user name
function updateUserName(email, newName) {
    const users = getUsers();
    const userIndex = users.findIndex(user => user.email === email);
    
    if (userIndex !== -1) {
        users[userIndex].name = newName;
        saveUsers(users);
        
        // Update current user in session
        const currentUser = getCurrentUser();
        if (currentUser && currentUser.email === email) {
            currentUser.name = newName;
            sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
        }
        
        return true;
    }
    
    return false;
}