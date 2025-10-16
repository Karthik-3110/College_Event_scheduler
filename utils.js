// Utility functions

// Generate unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Format date for display
function formatDate(dateString) {
    try {
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        return new Date(dateString).toLocaleDateString(undefined, options);
    } catch (error) {
        console.error('Error formatting date:', error);
        return dateString;
    }
}

// Format time for display
function formatTime(timeString) {
    try {
        return new Date(`2000-01-01T${timeString}`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (error) {
        console.error('Error formatting time:', error);
        return timeString;
    }
}

// Show notification
function showNotification(message, type = 'info') {
    console.log('Showing notification:', { message, type });
    
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    });

    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 3000);
}

// Validate email format
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Switch between pages
function showPage(pageId) {
    console.log('Showing page:', pageId);
    
    // Hide all pages
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => {
        page.classList.add('hidden');
    });
    
    // Show the requested page
    const pageToShow = document.getElementById(pageId);
    if (pageToShow) {
        pageToShow.classList.remove('hidden');
    } else {
        console.error('Page not found:', pageId);
    }
}

// Initialize date inputs with today's date
function initializeDateInputs() {
    const today = new Date().toISOString().split('T')[0];
    const dateInputs = document.querySelectorAll('input[type="date"]');
    dateInputs.forEach(input => {
        input.min = today;
        if (!input.value) {
            input.value = today;
        }
    });
}

// Helper function to get future dates for sample events
function getFutureDate(daysFromNow) {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    return date.toISOString().split('T')[0];
}

// Show event popup
function showEventPopup(event) {
    const popupOverlay = document.getElementById('event-popup-overlay');
    const popupTitle = document.getElementById('popup-event-title');
    const popupDate = document.getElementById('popup-event-date');
    const popupTime = document.getElementById('popup-event-time');
    const popupLocation = document.getElementById('popup-event-location');
    const popupLocationContainer = document.getElementById('popup-event-location-container');
    const popupType = document.getElementById('popup-event-type');
    const popupCreator = document.getElementById('popup-event-creator');
    const popupDescription = document.getElementById('popup-event-description');
    const popupActions = document.getElementById('popup-event-actions');
    
    // Set event details
    popupTitle.textContent = event.title;
    popupDate.textContent = formatDate(event.date);
    popupTime.textContent = formatTime(event.time);
    popupType.textContent = event.type === 'team' ? 'Team Event' : 'Personal Event';
    popupCreator.textContent = event.creator;
    popupDescription.textContent = event.description || 'No description provided.';
    
    // Handle location
    if (event.location) {
        popupLocation.textContent = event.location;
        popupLocationContainer.style.display = 'flex';
    } else {
        popupLocationContainer.style.display = 'none';
    }
    
    // Set action buttons based on user type and event ownership
    popupActions.innerHTML = '';
    const currentUser = getCurrentUser();
    
    if (currentUser) {
        if (currentUser.type === 'student' && event.type === 'team') {
            const contactBtn = document.createElement('button');
            contactBtn.className = 'btn-primary';
            contactBtn.textContent = 'Contact Team';
            contactBtn.addEventListener('click', () => {
                showContactForm(event.creator, event.title);
                hideEventPopup();
            });
            popupActions.appendChild(contactBtn);
        }
        
        if (event.creator === currentUser.email || currentUser.type === 'admin') {
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn-danger';
            deleteBtn.textContent = 'Delete Event';
            deleteBtn.addEventListener('click', () => {
                if (confirm(`Are you sure you want to delete the event "${event.title}"?`)) {
                    if (deleteEvent(event.id, currentUser.email)) {
                        showNotification('Event deleted successfully', 'success');
                        hideEventPopup();
                        loadDashboardData();
                    } else {
                        showNotification('Failed to delete event', 'error');
                    }
                }
            });
            popupActions.appendChild(deleteBtn);
        }
    }
    
    // Show popup
    popupOverlay.classList.remove('hidden');
}

// Hide event popup
function hideEventPopup() {
    const popupOverlay = document.getElementById('event-popup-overlay');
    popupOverlay.classList.add('hidden');
}

// Show contact form with event context
function showContactForm(teamEmail, eventTitle = null) {
    const contactOverlay = document.getElementById('contact-team-overlay');
    const contactTeamEmail = document.getElementById('contact-team-email');
    const contactFormTitle = document.querySelector('.contact-form-title');
    
    contactTeamEmail.value = teamEmail;
    
    // Update form title to include event context if available
    if (eventTitle) {
        contactFormTitle.textContent = `Contact Team - ${eventTitle}`;
        // Store event title in a data attribute for later use
        contactOverlay.setAttribute('data-event-title', eventTitle);
    } else {
        contactFormTitle.textContent = 'Contact Team';
        contactOverlay.removeAttribute('data-event-title');
    }
    
    contactOverlay.classList.remove('hidden');
}

// Hide contact form
function hideContactForm() {
    const contactOverlay = document.getElementById('contact-team-overlay');
    const contactMessage = document.getElementById('contact-message');
    
    contactMessage.value = '';
    contactOverlay.classList.add('hidden');
}

// Send message to team with event context
function sendMessageToTeam(teamEmail, message, eventTitle = null) {
    const messages = getMessages();
    const currentUser = getCurrentUser();
    
    if (!currentUser) return false;
    
    const newMessage = {
        id: generateId(),
        teamEmail: teamEmail,
        senderEmail: currentUser.email,
        senderName: currentUser.name,
        message: message,
        eventTitle: eventTitle, // Add event context
        createdAt: new Date().toISOString()
    };
    
    messages.push(newMessage);
    saveMessages(messages);
    return true;
}

// Get messages for a team
function getTeamMessages(teamEmail) {
    const messages = getMessages();
    return messages.filter(msg => msg.teamEmail === teamEmail)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

// Get all messages
function getMessages() {
    const storedMessages = localStorage.getItem('collegeMessages');
    return storedMessages ? JSON.parse(storedMessages) : [];
}

// Save messages
function saveMessages(messages) {
    localStorage.setItem('collegeMessages', JSON.stringify(messages));
}