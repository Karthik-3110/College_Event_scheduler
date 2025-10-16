// Event management functions

// Event structure:
// {
//   id: string,
//   title: string,
//   description: string,
//   date: string (YYYY-MM-DD),
//   time: string (HH:MM),
//   location: string (optional),
//   type: 'team' | 'personal',
//   teamId: string (for team events),
//   creator: string (user email),
//   createdAt: timestamp
// }

// Initialize events from localStorage
function initializeEvents() {
    const storedEvents = localStorage.getItem('collegeEvents');
    if (storedEvents) {
        try {
            const events = JSON.parse(storedEvents);
            events.forEach(event => {
                // Use date + time as key for sorting in B+ Tree
                const key = new Date(`${event.date}T${event.time}`).getTime();
                eventTree.insert(key, event);
            });
        } catch (error) {
            console.error('Error loading events from localStorage:', error);
            localStorage.removeItem('collegeEvents');
        }
    }
}

// Save events to localStorage
function saveEvents() {
    const allEvents = eventTree.getAllEvents();
    const events = allEvents.map(item => item.value);
    localStorage.setItem('collegeEvents', JSON.stringify(events));
}

// Create a new event
function createEvent(eventData) {
    const event = {
        id: generateId(),
        ...eventData,
        createdAt: new Date().toISOString()
    };
    
    // Use date + time as key for sorting in B+ Tree
    const key = new Date(`${event.date}T${event.time}`).getTime();
    eventTree.insert(key, event);
    
    saveEvents();
    return event;
}

// Get events for a specific user
function getUserEvents(userEmail, userType) {
    const allEvents = eventTree.getAllEvents();
    
    if (userType === 'student') {
        // Students see all team events and their personal events
        return allEvents
            .map(item => item.value)
            .filter(event => 
                event.type === 'team' || 
                (event.type === 'personal' && event.creator === userEmail)
            );
    } else if (userType === 'team') {
        // Teams see only their own events
        return allEvents
            .map(item => item.value)
            .filter(event => 
                event.type === 'team' && event.creator === userEmail
            );
    } else {
        // Admin sees only team events (hide personal events)
        return allEvents
            .map(item => item.value)
            .filter(event => event.type === 'team');
    }
}

// Get upcoming events (next 30 days)
function getUpcomingEvents(userEmail, userType) {
    const userEvents = getUserEvents(userEmail, userType);
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    return userEvents.filter(event => {
        const eventDate = new Date(`${event.date}T${event.time}`);
        return eventDate >= now && eventDate <= thirtyDaysFromNow;
    }).sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`);
        const dateB = new Date(`${b.date}T${b.time}`);
        return dateA - dateB;
    });
}

// Delete an event
function deleteEvent(eventId, userEmail) {
    // Find the event first
    const allEvents = eventTree.getAllEvents();
    const eventItem = allEvents.find(item => item.value.id === eventId);
    
    if (eventItem) {
        // Allow admin to delete any event, or users to delete their own events
        if (userEmail === 'admin' || eventItem.value.creator === userEmail) {
            // Remove from B+ Tree
            eventTree.delete(eventItem.key);
            saveEvents();
            return true;
        }
    }
    
    return false;
}

// Search events by date range
function searchEventsByDateRange(startDate, endDate) {
    const startKey = new Date(startDate).getTime();
    const endKey = new Date(endDate).getTime();
    
    return eventTree.searchRange(startKey, endKey)
        .map(item => item.value)
        .sort((a, b) => {
            const dateA = new Date(`${a.date}T${a.time}`);
            const dateB = new Date(`${b.date}T${b.time}`);
            return dateA - dateB;
        });
}

// Search events by specific date and time range
function searchEventsByDateTime(date, timeRange = 'all') {
    const allEvents = eventTree.getAllEvents().map(item => item.value);
    
    if (!date) {
        return allEvents; // Return all events if no date specified
    }
    
    let filteredEvents = allEvents.filter(event => event.date === date);
    
    // Filter by time range if specified
    if (timeRange !== 'all') {
        filteredEvents = filteredEvents.filter(event => {
            const eventTime = event.time;
            
            switch (timeRange) {
                case 'morning':
                    return eventTime >= '06:00' && eventTime < '12:00';
                case 'afternoon':
                    return eventTime >= '12:00' && eventTime < '17:00';
                case 'evening':
                    return eventTime >= '17:00' && eventTime < '22:00';
                case 'night':
                    return eventTime >= '22:00' || eventTime < '06:00';
                default:
                    return true;
            }
        });
    }
    
    return filteredEvents.sort((a, b) => {
        const timeA = a.time;
        const timeB = b.time;
        return timeA.localeCompare(timeB);
    });
}

// Get all events (for search functionality)
function getAllEvents() {
    return eventTree.getAllEvents().map(item => item.value);
}

// Render events to the DOM
function renderEvents(events, containerId, showDeleteButton = false, currentUser = null) {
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
                        </div>
                    </div>
                    ${isTeamEvent ? '<span class="event-badge team-badge">Team Event</span>' : '<span class="event-badge personal-badge">Personal</span>'}
                </div>
                ${event.description ? `<p class="event-description">${event.description}</p>` : ''}
                <div class="event-footer">
                    <small>By: ${event.creator}</small>
                    <div class="event-actions">
                        ${isTeamEvent ? `<button class="btn-info contact-team" data-team-email="${event.creator}" data-event-title="${event.title}">Contact Team</button>` : ''}
                        ${showDeleteButton && currentUser === event.creator ? `
                            <button class="btn-danger delete-event" data-event-id="${event.id}">Delete</button>
                        ` : ''}
                    </div>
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
    if (showDeleteButton) {
        container.querySelectorAll('.delete-event').forEach(button => {
            button.addEventListener('click', function(e) {
                e.stopPropagation(); // Prevent triggering the card click event
                const eventId = this.getAttribute('data-event-id');
                if (confirm('Are you sure you want to delete this event?')) {
                    if (deleteEvent(eventId, currentUser)) {
                        showNotification('Event deleted successfully', 'success');
                        // Refresh the events display
                        loadDashboardData();
                    } else {
                        showNotification('Failed to delete event', 'error');
                    }
                }
            });
        });
    }
    
    // Add event listeners for contact team buttons
    container.querySelectorAll('.contact-team').forEach(button => {
        button.addEventListener('click', function(e) {
            e.stopPropagation(); // Prevent triggering the card click event
            const teamEmail = this.getAttribute('data-team-email');
            const eventTitle = this.getAttribute('data-event-title');
            showContactForm(teamEmail, eventTitle);
        });
    });
}

// Render announcements
function renderAnnouncements(announcements, containerId, showDeleteButton = false) {
    const container = document.getElementById(containerId);
    
    if (!container) return;
    
    if (announcements.length === 0) {
        container.innerHTML = '<p class="no-events">No announcements found.</p>';
        return;
    }
    
    // Sort announcements by creation date (newest first)
    const sortedAnnouncements = announcements.sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
    );
    
    container.innerHTML = sortedAnnouncements.map(announcement => {
        return `
            <div class="announcement-card">
                <div class="announcement-header">
                    <h3 class="announcement-title">${announcement.title}</h3>
                    <span class="announcement-badge">Announcement</span>
                </div>
                <p class="announcement-message">${announcement.message}</p>
                <div class="announcement-footer">
                    <small>By: ${announcement.createdBy} • ${formatDate(announcement.createdAt)}</small>
                    ${showDeleteButton ? `
                        <button class="btn-danger delete-announcement" data-announcement-id="${announcement.id}">Delete</button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
    
    // Add event listeners for delete buttons
    if (showDeleteButton) {
        container.querySelectorAll('.delete-announcement').forEach(button => {
            button.addEventListener('click', function() {
                const announcementId = this.getAttribute('data-announcement-id');
                if (confirm('Are you sure you want to delete this announcement?')) {
                    const result = deleteAnnouncement(announcementId);
                    if (result.success) {
                        showNotification('Announcement deleted successfully', 'success');
                        loadDashboardData();
                    } else {
                        showNotification('Failed to delete announcement', 'error');
                    }
                }
            });
        });
    }
}

// Render team messages with event context
function renderTeamMessages(messages, containerId) {
    const container = document.getElementById(containerId);
    
    if (!container) return;
    
    if (messages.length === 0) {
        container.innerHTML = '<p class="no-messages">No messages from students yet.</p>';
        return;
    }
    
    container.innerHTML = messages.map(message => {
        const eventContext = message.eventTitle ? 
            `<div class="message-event-context" style="background: #e3f2fd; padding: 8px; border-radius: 4px; margin-bottom: 8px; font-size: 12px;">
                <strong>Regarding Event:</strong> ${message.eventTitle}
            </div>` : '';
            
        return `
            <div class="message-card">
                <div class="message-header">
                    <div class="message-sender">${message.senderName} (${message.senderEmail})</div>
                    <div class="message-time">${formatDate(message.createdAt)} at ${formatTime(new Date(message.createdAt).toTimeString().split(' ')[0])}</div>
                </div>
                ${eventContext}
                <div class="message-content">${message.message}</div>
            </div>
        `;
    }).join('');
}